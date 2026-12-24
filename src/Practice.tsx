import { useText } from './locale'
import { arrow } from './rhythm'
import type { Studio } from './audio'
import { memo, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import {
  Activity,
  Headphones,
  Guitar,
  Music2,
  ArrowUpRight,
  BookOpen,
  Check,
  ChevronDown,
  CircleGauge,
  Flame,
  Hand,
  Maximize,
  Minimize,
  Pause,
  Play,
  Repeat2,
  RotateCcw,
  Target,
  Trophy,
  Volume1,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react'
import { Landscape } from './Landscape'
import {
  actionLabel,
  chords,
  colors,
  fingers,
  strings,
  noteAt,
  noteLabel,
  noteName,
  type Chord,
  type Section,
  type Lesson,
  type Note,
} from './music'
import { noteWindow, targetIndex, stats, type Marks } from './analysis'

import { TrackOverview } from './TrackOverview'
export const number = (n: number) => String(n).padStart(2, '0')
const styleColor = (c: string) => ({ '--color': c }) as CSSProperties
type StageProps = {
  clock: Studio
  guideOn: boolean
  toggleGuide: () => void
  hearTarget: () => void
  source: Lesson
  selfPaced: boolean
  changeMode: (enabled: boolean) => void
  feedback: string
  retries: number
  lesson: Lesson
  index: number
  beat: number
  tolerance: number
  marks: Marks
  playing: boolean
  mic: boolean
  volume: number
  speed: number
  range: Section | null
  passes: { done: number; last: number; best: number }
  clearLoop: () => void
  metronome: boolean
  focus: boolean
  count: number
  play: () => void
  restart: () => void
  change: () => void
  toggleLoop: () => void
  expand: () => void
  toggleClick: () => void
  setVolume: (n: number) => void
  setSpeed: (n: number) => void
  seek: (n: number) => void
}

type HighwayProps = Pick<
  StageProps,
  | 'lesson'
  | 'beat'
  | 'passes'
  | 'marks'
  | 'selfPaced'
  | 'playing'
  | 'range'
  | 'tolerance'
  | 'retries'
  | 'count'
  | 'clock'
> & {
  seconds: number
  startTime: number
  highlighted: number
}

const slideEasing = 'cubic-bezier(0.32, 0, 0.48, 1)'
const slideDuration = (beats: number) => Math.min(740, 195 + 225 * Math.sqrt(beats))

// Lay out the next target once. The browser moves the two strips independently
// of React renders and microphone analysis. Each hit adds its own displacement
// so the previous slide keeps its velocity when another hit arrives mid-slide.
function useStepSlide(
  { lesson, beat, passes: { done: pass }, marks, selfPaced, playing }: HighwayProps,
  unit: number,
) {
  const grid = useRef<HTMLDivElement>(null)
  const notes = useRef<HTMLDivElement>(null)
  const previous = useRef({ lesson, beat, pass, unit, selfPaced })
  useLayoutEffect(() => {
    const last = previous.current
    previous.current = { lesson, beat, pass, unit, selfPaced }
    if (!selfPaced && !last.selfPaced) return
    const layers = [grid.current!, notes.current!]
    const wrapped = pass === last.pass + 1
    if (
      !selfPaced ||
      !playing ||
      last.lesson !== lesson ||
      last.unit !== unit ||
      !(wrapped || (beat > last.beat && marks[noteAt(lesson, last.beat)] === 'hit'))
    ) {
      for (const layer of layers) layer.getAnimations?.().forEach((animation) => animation.cancel())
      return
    }
    if (!layers[0].animate) return
    const distance = beat - last.beat + (wrapped ? lesson.beats : 0)
    const duration = slideDuration(distance)
    for (const layer of layers) {
      layer.animate(
        [{ transform: `translate3d(${distance * unit}px,0,0)` }, { transform: 'translate3d(0,0,0)' }],
        { duration, easing: slideEasing, composite: 'add' },
      )
    }
    // Keep the new fret visible throughout, bringing its outline and timing
    // window up gradually as it approaches the fixed playhead.
    const highlight = notes.current!.querySelector('.current .hit-window')
    highlight?.animate([{ opacity: 0 }, { opacity: 1 }], { duration, easing: slideEasing })
  }, [lesson, beat, pass, marks, selfPaced, playing, unit])
  return { grid, notes }
}

// Each timed strip spans a few extra beats. Let the compositor move both
// layers while React handles changes to the score and the highlighted target.
const chunk = 3
const canAnimate = typeof Element !== 'undefined' && typeof Element.prototype.animate === 'function'
const Highway = memo(function Highway(props: HighwayProps) {
  const tr = useText()

  const { lesson, beat, marks, count, tolerance, range, selfPaced, passes } = props
  const lane = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(1000)
  useEffect(() => {
    const measure = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width))
    measure.observe(lane.current!)
    return () => measure.disconnect()
  }, [])
  // Even at the tightest setting a 38 px number fits inside half a beat.
  const unit = Math.max(lesson.groove && lesson.meter !== 6 ? 108 : 80, width / 9.65)
  const start = Math.max(46, width * 0.112)
  const { grid, notes } = useStepSlide(props, unit)
  const { clock, seconds, startTime, playing } = props
  const timed = playing && !selfPaced && canAnimate
  useLayoutEffect(() => {
    if (!timed) return
    const offset = (clock.now - startTime) / seconds - beat
    const distance = chunk + 2
    const animations = [grid.current!, notes.current!].map((layer) =>
      layer.animate(
        [offset, offset + distance].map((b) => ({ transform: 'translate3d(' + -b * unit + 'px,0,0)' })),
        { duration: distance * seconds * 1000, fill: 'both', easing: 'linear' },
      ),
    )
    return () => animations.forEach((a) => a.cancel())
  }, [timed, beat, unit, clock, startTime, seconds, grid, notes])
  // Keep the completed copy to the left so its last hit can slide offscreen.
  const cycle = selfPaced && range ? Math.min(passes.done, 2) : 0
  const target = beat + cycle * lesson.beats
  const x = (b: number) => start + (b - target) * unit
  // Keep outgoing beats mounted until even overlapping slides have passed.
  const leftEdge = selfPaced ? -12 * unit : 0
  const strumming = lesson.notes.some((n) => n.chord)
  const rightEdge = width + (timed ? (chunk + 1) * unit : 0)
  const copies = range ? Math.ceil(rightEdge / unit / lesson.beats) + 1 + cycle : 1
  const visible =
    copies === 1
      ? lesson.notes
      : Array.from({ length: copies }, (_, copy) =>
          copy ? lesson.notes.map((n) => ({ ...n, beat: n.beat + copy * lesson.beats })) : lesson.notes,
        ).flat()
  const linesPerCopy = Math.ceil(lesson.beats)
  return (
    <div className={'highway' + (strumming ? ' strumming' : '')} aria-label={tr('Guitar tablature')}>
      <div className="lane" ref={lane}>
        <div className="grid-viewport">
          <div className="slide-layer" ref={grid}>
            {Array.from({ length: linesPerCopy * copies + 1 }, (_, i) => {
              const copy = Math.floor(i / linesPerCopy)
              const local = i % linesPerCopy
              const left = x(copy * lesson.beats + local)
              if (left <= leftEdge || left >= rightEdge) return null
              const bar = (local - (lesson.pickup ?? 0)) / (lesson.meter ?? 4)
              const measure = Number.isInteger(bar) && copy < copies
              return (
                <div key={i} style={{ left }} className={'beat-line' + (measure ? ' measure' : '')}>
                  {measure && <span>{bar + 1}</span>}
                </div>
              )
            })}
          </div>
        </div>
        {strings.map((name, i) => (
          <div className="string" key={i} style={{ top: i * 20 + '%', ...styleColor(colors[i]) }}>
            <div className="string-line" style={{ height: 1 + i * 0.28 }} />
            <span>{name}</span>
          </div>
        ))}
        <div className="played" style={{ width: start }} />
        <div className="playhead" style={{ left: start }} />
        <div className="moving-notes">
          <div className="slide-layer" ref={notes}>
            {visible.map((n, i) => {
              const left = x(n.beat)
              if (left + n.length * unit < leftEdge || left > rightEdge + 30) return null
              const index = i - cycle * lesson.notes.length
              const mark = index < 0 ? 'hit' : marks[index]
              const window = noteWindow(visible, i, tolerance)
              const active = selfPaced
                ? target >= window.start && target < window.end
                : i === props.highlighted
              const highlight = active && !mark && (
                <div
                  key={props.retries}
                  className="hit-window"
                  aria-hidden="true"
                  style={{
                    left: (window.start - n.beat) * unit,
                    width: (window.end - window.start) * unit,
                  }}
                />
              )
              if (n.chord) {
                const shape = chords[n.chord]
                return (
                  <div
                    key={i}
                    className={
                      'stack ' +
                      (n.stroke ? 'rhythmic stroke-' + n.stroke + ' ' : '') +
                      (n.chord.length > 3 ? 'long-name ' : '') +
                      (mark ?? '') +
                      (active ? ' current' : '')
                    }
                    style={{ left }}
                    aria-label={tr(actionLabel(n) + ' ' + (mark ?? ''))}
                  >
                    {highlight}
                    <strong>
                      {tr(mark === 'hit' ? '✓' : mark ? '×' : n.chord === 'A+D' ? '' : arrow(n.stroke))}{' '}
                      {n.chord}
                    </strong>
                    {strings.map((s, row) => {
                      const fret = shape.frets[5 - row]
                      return (
                        <div
                          key={s}
                          className="token"
                          style={{ top: row * 20 + '%', ...styleColor(colors[row]) }}
                        >
                          {fret === 'x' ? (
                            <span className="skip">×</span>
                          ) : (
                            <div className="fret">{fret}</div>
                          )}
                        </div>
                      )
                    })}
                  </div>
                )
              }
              return (
                <div
                  key={i}
                  className={
                    'token ' + (n.length < 1 ? 'quick ' : '') + (mark ?? '') + (active ? ' current' : '')
                  }
                  style={{ left, top: n.row * 20 + '%', ...styleColor(colors[n.row]) }}
                  aria-label={tr(strings[n.row] + ' string, fret ' + n.fret + (mark ? ' ' + mark : ''))}
                >
                  {highlight}
                  <div className="sustain" style={{ width: Math.max(18, n.length * unit - 29) }} />
                  <div className="fret">
                    {mark === 'hit' ? <Check /> : mark === 'wrong' ? <X /> : n.fret}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>
      {count > 0 && <div className="count">{count}</div>}
    </div>
  )
})

function Track(p: StageProps) {
  const {
    lesson,
    beat,
    passes,
    marks,
    selfPaced,
    playing,
    range,
    tolerance,
    retries,
    count,
    clock,
    speed,
  } = p
  const timed = playing && !selfPaced && canAnimate
  const anchor = timed ? Math.floor(beat / chunk) * chunk : beat
  const index = targetIndex(lesson, beat, tolerance, !!range)
  const wrapped = index === lesson.notes.length
  const window = noteWindow(lesson.notes, wrapped ? 0 : index, tolerance)
  const highlighted = wrapped ? index : beat >= window.start && beat < window.end ? index : -1
  return (
    <Highway
      lesson={lesson}
      beat={anchor}
      passes={passes}
      marks={marks}
      selfPaced={selfPaced}
      playing={playing}
      range={range}
      tolerance={tolerance}
      retries={retries}
      count={count}
      clock={clock}
      startTime={clock.startTime}
      seconds={lesson.secondsPerStep / speed}
      highlighted={highlighted}
    />
  )
}

function feedbackClass(message: string) {
  return message.startsWith('Correct') ? 'good' : message ? 'bad' : ''
}

export function Stage(p: StageProps) {
  const tr = useText()

  const [menu, showMenu] = useState(false)
  const [lastVolume, saveVolume] = useState(0.7)
  const seconds = p.lesson.secondsPerStep / p.speed
  const current = noteAt(p.lesson, p.beat)
  const target = p.lesson.notes[current]
  const hint = p.selfPaced && p.playing ? feedbackClass(p.feedback) : ''
  const Volume = p.volume === 0 ? VolumeX : p.volume < 0.5 ? Volume1 : Volume2
  return (
    <div
      className={
        'stage card' +
        (p.range ? ' looping' : '') +
        (p.selfPaced ? ' self-paced' : '') +
        (hint === 'bad' ? ' retry' : '')
      }
    >
      <div className="banner">
        <Landscape />
        <div className={'intro' + (p.lesson.songPart ? ' song-intro' : '')}>
          <div className="eyebrow">
            <span className="badge">
              <i className="bars">
                <i />
                <i />
                <i />
              </i>
              {tr(p.lesson.level)}
            </span>
            <span className="dot" />
            {tr(p.lesson.songPart ?? 'Lesson ' + number(p.index + 1))}
          </div>
          <button className="title" aria-label={tr('Change lesson')} onClick={p.change}>
            <h1>{tr(p.lesson.title)}</h1>
            <ChevronDown size={23} />
          </button>
          <div className="composer">
            {tr(p.lesson.composer)}
            {tr(p.lesson.songPart && ' · ' + p.lesson.bpm + ' BPM at 1×')}
          </div>
        </div>
      </div>
      <div className="mode-tabs" role="group" aria-label={tr('Practice mode')}>
        <button aria-pressed={!p.selfPaced} onClick={() => p.changeMode(false)}>
          <Music2 size={16} />
          {tr('Play along')}
        </button>
        <button aria-pressed={p.selfPaced} onClick={() => p.changeMode(true)}>
          <Hand size={16} />
          {tr('Wait for me')}
        </button>
      </div>
      <Track {...p} />
      {p.selfPaced && (
        <div className="step-hint" role="status">
          <b>{tr(actionLabel(target))}</b>
          <span className={hint}>
            {tr(
              !p.playing
                ? p.mic
                  ? 'Press play to start listening'
                  : 'Press play to enable the mic'
                : p.feedback || 'Take your time. The track waits for you.',
            )}
          </span>
        </div>
      )}
      {p.range && (
        <div className="loop-strip">
          <button className="link" onClick={p.toggleLoop}>
            <Repeat2 size={17} />
            {tr(p.lesson.hold ? 'Steps' : p.lesson.notes[0].chord ? 'Strums' : 'Notes')}{' '}
            {p.range.first + 1}–{p.range.last + 1} {tr('· Edit')}
          </button>
          <span>
            {tr('Pass')} {p.passes.done + 1}
            {tr(
              p.mic && p.passes.done > 0
                ? ' · Last ' + p.passes.last + '% · Best ' + p.passes.best + '%'
                : '',
            )}
          </span>
          <button onClick={p.clearLoop}>
            {tr('Exit loop')} <X size={14} />
          </button>
        </div>
      )}
      <div className="transport">
        <TrackOverview
          slide={
            p.selfPaced && p.playing && current > 0 && p.marks[current - 1] === 'hit'
              ? `${slideDuration(p.lesson.notes[current - 1].length)}ms ${slideEasing}`
              : undefined
          }
          source={p.source}
          range={p.range}
          beat={p.beat}
          seconds={seconds}
          seek={p.seek}
          locked={p.mic && !p.selfPaced}
          selfPaced={p.selfPaced}
        />
        <div className="controls">
          <div className="control-side">
            {p.selfPaced ? (
              <span className="step-count">
                {tr(p.lesson.hold ? 'Step' : target.chord ? 'Chord' : 'Note')} {current + 1}/
                {p.lesson.notes.length}
              </span>
            ) : (
              <>
                <div
                  className="speed"
                  onBlur={(e) => {
                    if (!e.currentTarget.contains(e.relatedTarget)) showMenu(false)
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') showMenu(false)
                  }}
                >
                  <button
                    className="compact"
                    title={tr('Playback speed')}
                    aria-label={tr('Playback speed')}
                    aria-expanded={menu}
                    onClick={() => showMenu(!menu)}
                  >
                    <CircleGauge size={18} />
                    {p.speed}×<ChevronDown size={15} />
                  </button>
                  {menu && (
                    <div className="popup">
                      {[0.5, 0.65, 0.75, 0.85, 1, 1.15, 1.25].map((v) => (
                        <button
                          key={v}
                          onClick={() => {
                            p.setSpeed(v)
                            showMenu(false)
                          }}
                        >
                          {v}× {v === 1 && p.lesson.songPart && <small>{tr('Full tempo')}</small>}{' '}
                          {p.speed === v && <Check size={16} />}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <button
                  className="bpm"
                  title={tr('Toggle metronome')}
                  aria-label={tr('Metronome')}
                  aria-pressed={p.metronome}
                  onClick={p.toggleClick}
                >
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                  >
                    <path d="M14.5 7 13 2h-3L4 21h15l-2.6-9M11 17l9-13m-3 1 3 2M6 17h11" />
                  </svg>
                  {Math.round(p.lesson.bpm * p.speed)} BPM
                </button>
              </>
            )}
          </div>
          <div className="primary">
            <button aria-label={tr('Restart')} title={tr('Restart')} onClick={p.restart}>
              <RotateCcw size={22} />
            </button>
            <button
              aria-label={tr(p.playing ? 'Pause' : 'Play')}
              title={tr(
                p.playing
                  ? 'Pause (Space)'
                  : p.selfPaced
                    ? 'Start self-paced practice (Space)'
                    : p.mic
                      ? 'Start practice (Space)'
                      : 'Play preview (Space)',
              )}
              className="play"
              onClick={p.play}
            >
              {p.playing ? (
                <Pause size={23} fill="currentColor" />
              ) : (
                <Play size={24} fill="currentColor" style={{ marginLeft: 3 }} />
              )}
            </button>
            <button
              aria-label={tr('Loop section')}
              title={tr('Loop section')}
              aria-pressed={!!p.range}
              onClick={p.toggleLoop}
            >
              <Repeat2 size={24} />
              <span className="loop-label">{tr('Loop')}</span>
            </button>
          </div>
          <div className="control-side right">
            {p.selfPaced ? (
              <button
                className="sound-toggle"
                title={tr(target.chord ? 'Hear strum' : 'Hear note')}
                onClick={p.hearTarget}
              >
                <Guitar size={17} />
                <span>{tr(target.chord ? 'Hear strum' : 'Hear note')}</span>
              </button>
            ) : (
              <button
                className="sound-toggle"
                aria-pressed={p.guideOn}
                onClick={p.toggleGuide}
                aria-label={tr(p.mic ? 'Guide through headphones' : 'Lesson guitar')}
                title={tr(p.mic ? 'Guide through headphones' : 'Lesson guitar')}
              >
                {p.mic ? <Headphones size={17} /> : <Guitar size={17} />}
                <span>{tr(p.guideOn ? 'Guitar on' : 'Guitar off')}</span>
              </button>
            )}
            <button
              aria-label={tr(p.volume ? 'Mute' : 'Unmute')}
              title={tr(p.volume ? 'Mute' : 'Unmute')}
              onClick={() => {
                if (p.volume) saveVolume(p.volume)
                p.setVolume(p.volume ? 0 : lastVolume)
              }}
            >
              <Volume size={22} />
            </button>
            <input
              aria-label={tr('Volume')}
              type="range"
              min="0"
              max="1"
              step=".01"
              value={p.volume}
              onChange={(e) => p.setVolume(+e.target.value)}
              style={{ '--progress': p.volume * 100 + '%' } as CSSProperties}
            />
            <button
              title={tr(p.focus ? 'Exit focus mode' : 'Focus mode')}
              aria-label={tr('Focus mode')}
              aria-pressed={p.focus}
              className="expand"
              onClick={p.expand}
            >
              {p.focus ? <Minimize size={20} /> : <Maximize size={20} />}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export function Fretboard({ note }: { note: Note }) {
  return (
    <div className="fretboard">
      <div className="neck">
        {[1, 2, 3, 4].map((n) => (
          <div key={n} className="wire" style={{ left: n * 25 + '%' }}>
            <span>{n}</span>
          </div>
        ))}
        <i className="inlay" />
        {strings.map((s, i) => (
          <div
            key={i}
            className={'fret-string ' + (i === note.row ? 'selected' : '')}
            style={{ top: i * 20 + '%', ...styleColor(colors[i]) }}
          >
            <span>{s}</span>
            {i === note.row && (
              <b style={{ left: note.fret ? (note.fret - 0.4) * 25 + '%' : '0%' }}>{note.fret}</b>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

export function ChordBoard({ name }: { name: Chord }) {
  const tr = useText()

  const shape = chords[name]
  return (
    <div className="fretboard chord-board" aria-label={tr(shape.name + ' ' + shape.frets)}>
      <div className="neck">
        {[1, 2, 3, 4].map((n) => (
          <div key={n} className="wire" style={{ left: n * 25 + '%' }}>
            <span>{n + shape.offset}</span>
          </div>
        ))}
        {strings.map((s, row) => {
          const tone = shape.tones.find((n) => n.row === row)
          return (
            <div
              key={s}
              className={'fret-string ' + (tone ? 'selected' : '')}
              style={{ top: row * 20 + '%', ...styleColor(colors[row]) }}
            >
              <span>{s}</span>
              {tone?.fret ? (
                <b style={{ left: (tone.fret - shape.offset - 0.37) * 25 + '%' }}>{tone.finger}</b>
              ) : (
                <em>{tone ? '○' : '×'}</em>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

export function ChordGuide({ name }: { name: Chord }) {
  const tr = useText()

  return (
    <div className="guide chord-guide">
      <ChordBoard name={name} />
      <div className="finger-info">
        <div>
          <strong className="good">{name}</strong>
          {tr(chords[name].name)}
        </div>
        {chords[name].positions.map((t) => (
          <div key={t.finger} className="placement">
            <b>
              {t.finger} · {tr(fingers[t.finger].split(' ')[0])}
            </b>
            {tr(t.barre ? 'Barre ' + t.strings : t.strings + ' string')}
            {tr(', fret')} {t.fret}
          </div>
        ))}
        <small>{tr('○ Open · × Skip')}</small>
      </div>
    </div>
  )
}

export function Guide({
  note,
  next,
  hold,
  open,
}: {
  note: Note
  next?: Note
  hold?: Chord
  open: () => void
}) {
  const tr = useText()

  const shape = hold ?? note.grip ?? note.chord
  return (
    <section className="card detail">
      <div className="section-head">
        <h2>
          <Hand />
          {tr('Finger guide')}
        </h2>
        <button className="link" onClick={open}>
          {tr('View lesson')} <ArrowUpRight size={16} />
        </button>
      </div>
      {shape ? (
        <>
          <ChordGuide name={shape} />
          <div className="next">
            {tr(
              hold || note.grip || note.stroke
                ? actionLabel(note)
                : 'Strum down from ' +
                    strings[chords[shape].tones[0].row] +
                    ' · ' +
                    chords[shape].tones.length +
                    ' strings',
            )}
            {tr(next && ' · Next ' + (next.stroke ? arrow(next.stroke) + ' ' : '') + noteLabel(next))}
          </div>
        </>
      ) : (
        <div className="guide">
          <Fretboard note={note} />
          <div className="finger-info">
            <div>
              <strong style={{ color: colors[note.row] }}>{noteName(note.midi, false)}</strong>{' '}
              {tr(strings[note.row] + ' string · Fret ' + note.fret)}
            </div>
            <p>
              {note.fret ? (
                <>
                  <b>{tr(fingers[note.fret])}</b> {tr('just behind the')}{' '}
                  {tr(['', 'first', 'second', 'third', 'fourth'][note.fret])} {tr('fret wire.')}
                </>
              ) : (
                tr('Leave the string open. Pick it without pressing a fret.')
              )}
            </p>
            {next && (
              <div className="next">
                {tr('Next ·')} {tr(strings[next.row] + ' string')} ·{' '}
                {tr(next.fret ? fingers[next.fret].split(' ')[0] + ' on ' + next.fret : 'Open')}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  )
}

export function Feedback({
  selfPaced,
  retries,
  target,
  marks,
  mic,
  feedback,
  setup,
  playing,
  heard,
  quiet,
}: {
  selfPaced: boolean
  retries: number
  target: string
  marks: Marks
  mic: boolean
  feedback: string
  setup: () => void
  playing: boolean
  quiet: boolean
  heard: string
}) {
  const tr = useText()

  const s = stats(marks)
  return (
    <section className="card detail feedback">
      <div className="section-head">
        <h2>
          <Activity />
          {tr('Live feedback')}
        </h2>
        <span className={'status ' + (mic ? 'online' : '')}>
          <i />
          {tr(mic ? (heard ? 'Mic · ' + heard : 'Listening') : playing ? 'Preview' : 'Standby')}
        </span>
      </div>
      <div className="metrics">
        <div>
          <span>
            <Target />
            {tr(selfPaced ? 'Played' : 'Accuracy')}
          </span>
          <strong>{selfPaced ? s.hits : s.total ? s.accuracy + '%' : '—'}</strong>
        </div>
        <div>
          <span>
            <Flame />
            {tr(selfPaced ? 'Retries' : 'Streak')}
          </span>
          <strong>{selfPaced ? retries : s.streak}</strong>
        </div>
        <div>
          <span>
            <Trophy />
            {tr(selfPaced ? 'Target' : 'Score')}
          </span>
          <strong>{selfPaced ? target : s.hits * 100}</strong>
        </div>
      </div>
      <div className="prompt">
        {mic && quiet ? (
          <span>
            {tr('Heard')} {heard} {tr('very softly. Move closer to the mic and pluck again.')}
          </span>
        ) : mic ? (
          <span className={feedbackClass(feedback)}>
            {tr(
              feedback ||
                (heard
                  ? 'Heard ' + heard
                  : playing
                    ? selfPaced
                      ? 'Play the highlighted target to continue'
                      : 'Play as each note reaches the line'
                    : 'Ready to play · Press play to begin'),
            )}
          </span>
        ) : (
          <>
            <button className="link" onClick={setup}>
              {tr('Enable mic')}
            </button>{' '}
            {tr(selfPaced ? 'to practice at your own pace' : 'for real-time scoring')}
          </>
        )}
      </div>
    </section>
  )
}
