import { useText } from './locale'
import { memo, useState, type CSSProperties } from 'react'
import { colors, strings, noteAt, noteLabel, tonesFor, type Section, type Lesson } from './music'

export const formatTime = (seconds: number) =>
  Math.floor(seconds / 60) + ':' + String(Math.floor(seconds % 60)).padStart(2, '0')

const MiniTab = memo(function MiniTab({ song, range }: { song: Lesson; range: Section | null }) {
  return (
    <div className="mini-tab" aria-hidden="true">
      {strings.map((s, i) => (
        <i className="mini-string" key={s} style={{ top: ((i + 0.5) / 6) * 100 + '%' }} />
      ))}
      {song.notes.map((n, i) => (
        <div
          key={i}
          className={
            'mini-event' +
            (n.chord ? ' mini-chord' : '') +
            (range && (i < range.first || i > range.last) ? ' outside' : '')
          }
          style={{ left: (n.beat / song.beats) * 100 + '%', width: (n.length / song.beats) * 100 + '%' }}
        >
          {tonesFor(n).map((t) => (
            <i key={t.row} style={{ top: ((t.row + 0.5) / 6) * 100 + '%', background: colors[t.row] }} />
          ))}
          {n.chord && <b>{n.chord}</b>}
        </div>
      ))}
    </div>
  )
})

export function TrackOverview({
  source,
  range,
  beat,
  seconds,
  seek,
  locked,
  selfPaced,
  slide,
}: {
  source: Lesson
  range: Section | null
  beat: number
  seconds: number
  seek: (beat: number) => void
  locked: boolean
  selfPaced: boolean
  slide?: string
}) {
  const tr = useText()

  const [hover, point] = useState<number | null>(null)
  const start = range ? source.notes[range.first].beat : 0
  const end = range ? source.notes[range.last].beat + source.notes[range.last].length : source.beats
  const position = Math.min(end, Math.max(0, beat) + start)
  const percent = (b: number) => (b / source.beats) * 100 + '%'
  const timeAt = (b: number) => formatTime(b * seconds)
  function describe(b: number) {
    const n = source.notes[noteAt(source, b)]
    return timeAt(b) + ' · ' + noteLabel(n) + (n.chord ? '' : ' · ' + strings[n.row] + ' fret ' + n.fret)
  }
  return (
    <div className="timeline">
      <span>{timeAt(position)}</span>
      <div
        className="overview"
        style={slide ? ({ '--slide': slide } as CSSProperties) : undefined}
        onPointerMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect()
          point(Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)) * source.beats)
        }}
        onPointerLeave={() => point(null)}
        onPointerUp={() => point(null)}
      >
        <MiniTab song={source} range={range} />
        {range && (
          <div className="mini-range" style={{ left: percent(start), width: percent(end - start) }} />
        )}
        <div className="mini-elapsed" style={{ width: percent(position) }} />
        <div className="mini-head" style={{ left: percent(position) }} />
        <input
          type="range"
          min={0}
          max={source.beats}
          step=".01"
          value={position}
          aria-label={tr('Song position')}
          aria-valuetext={tr(describe(position))}
          disabled={locked}
          title={tr(locked ? 'Switch to Wait for me or turn off the mic to seek' : undefined)}
          onKeyDown={(e) => {
            if (!selfPaced || !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key))
              return
            e.preventDefault()
            const increment = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 1 : -1
            const i = Math.max(
              range?.first ?? 0,
              Math.min(range?.last ?? source.notes.length - 1, noteAt(source, position) + increment),
            )
            seek(source.notes[i].beat - start)
          }}
          onChange={(e) => seek(Math.min(end, Math.max(start, +e.target.value)) - start)}
        />
        {hover !== null && (
          <div className="mini-tip" style={{ left: 'clamp(54px,' + percent(hover) + ',100% - 54px)' }}>
            {tr(describe(hover))}
          </div>
        )}
      </div>
      <span>{timeAt(source.beats)}</span>
    </div>
  )
}
