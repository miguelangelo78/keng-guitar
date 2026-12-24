import { useText } from '../locale'
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Award,
  ChevronRight,
  Gamepad2,
  Guitar,
  Heart,
  HelpCircle,
  Lock,
  Pause,
  Play,
  RotateCcw,
  Star,
  Swords,
  Trophy,
  Volume2,
} from 'lucide-react'
import type { Studio } from '../audio'
import { chords } from '../music'
import { games, ids, levelCount, type Game } from './catalog'
import {
  choosePath,
  describe,
  fingering,
  forecast,
  getOptions,
  grade,
  interval,
  nameOf,
  relics,
  resolve,
  routeText,
  start,
  utility,
  type Run,
  type Tone,
} from './engine'
import { Scene } from './Scene'
import { GameAudio, defaultMix, feedback, type Mix } from './gameAudio'
import './games.css'

type Props = {
  studio: Studio
  mic: boolean
  blocked: boolean
  setup: () => void
  grace: number
  timing: number
  volume: number
  setVolume: (v: number) => void
}
type Scores = Record<string, { stars: number; score: number }>
const key = (id: Game, hard: boolean, level: number) => id + '-' + Number(hard) + '-' + level
const storage = 'gw-arcade-1'
function load<T>(where: string, fallback: T): T {
  try {
    return JSON.parse(localStorage.getItem(where) ?? 'null') ?? fallback
  } catch {
    return fallback
  }
}
function save(where: string, value: unknown) {
  try {
    localStorage.setItem(where, JSON.stringify(value))
  } catch {
    /* Storage can be disabled. */
  }
}
function completed(scores: Scores, id: Game, hard: boolean) {
  let n = 0
  while (n < levelCount && scores[key(id, hard, n + 1)]?.stars) n++
  return n
}
const accent = (id: Game) => ({ '--accent': games[id].hue }) as CSSProperties
const covers = Object.fromEntries(ids.map((id) => [id, start(id, 1, false, 53)])) as Record<Game, Run>
function Stars({ count }: { count: number }) {
  const tr = useText()

  return (
    <span className="arc-stars" aria-label={tr(count + ' of 3 stars')}>
      {[1, 2, 3].map((i) => (
        <Star
          key={i}
          size={16}
          fill={i <= count ? 'currentColor' : 'none'}
          color={i <= count ? '#ffd36c' : '#6b7089'}
        />
      ))}
    </span>
  )
}
function Mode({ hard, change }: { hard: boolean; change: (v: boolean) => void }) {
  const tr = useText()

  return (
    <div className="arc-mode">
      {['Guided', 'Challenge'].map((label, i) => (
        <button key={i} aria-pressed={hard === !!i} onClick={() => change(!!i)}>
          {tr(label)}
        </button>
      ))}
    </div>
  )
}
function Info({ id }: { id: Game }) {
  const tr = useText()

  return (
    <details className="arc-info">
      <summary>
        <HelpCircle size={16} />
        {tr('How to play')}
      </summary>
      <p>{tr(games[id].rules)}</p>
    </details>
  )
}
function CueCard({
  tone,
  label,
  demo,
  pressed,
  number,
}: {
  tone: Tone
  label: string
  demo: boolean
  pressed: () => void
  number: number
}) {
  const tr = useText()

  const chord = typeof tone === 'string' ? chords[tone] : null
  return (
    <button
      disabled={!demo}
      onClick={pressed}
      className="arc-option"
      aria-label={tr(label + ' · ' + nameOf(tone))}
    >
      <span className="arc-option-title">
        {demo && <kbd>{number}</kbd>}
        {tr(label)}
      </span>
      <strong>{nameOf(tone)}</strong>
      {chord ? (
        <span className="arc-frets" title={tr('Low E to high e')}>
          {[...chord.frets].map((f, i) => (
            <b key={i} className={f === 'x' ? 'muted' : ''}>
              {f === 'x' ? '×' : f}
            </b>
          ))}
        </span>
      ) : (
        <small>{tr(fingering(tone as number).text)}</small>
      )}
    </button>
  )
}

export function Games({ studio, mic, setup, blocked, grace, timing, volume, setVolume }: Props) {
  const tr = useText()

  const [audioWarning, setAudioWarning] = useState('')
  const [audio] = useState(() => new GameAudio(studio, setAudioWarning))
  const [mix, changeMix] = useState<Mix>(() => load(storage + '-mix', defaultMix))
  function adjust(part: keyof Mix, value: number) {
    const next = { ...mix, [part]: value }
    changeMix(next)
    audio.setMix(next)
    save(storage + '-mix', next)
  }
  function slider(label: string, value: number, change: (v: number) => void) {
    return (
      <label className="arc-volume">
        {tr(label)}
        <input
          type="range"
          aria-label={tr(label)}
          min="0"
          max="1"
          step=".01"
          value={value}
          onChange={(e) => change(e.target.valueAsNumber)}
          style={{ '--progress': value * 100 + '%' } as CSSProperties}
        />
        <span>{Math.round(value * 100)}%</span>
      </label>
    )
  }
  const cueVolume = slider('Cue volume', mix.guitar, (v) => adjust('guitar', v))
  const [scores, record] = useState<Scores>(() => load(storage, {}))
  const [hard, setHard] = useState<boolean>(() => load(storage + '-hard', false))
  useEffect(() => save(storage + '-hard', hard), [hard])
  const [game, select] = useState<Game | null>(null)
  const [level, setLevel] = useState(1)
  const [run, setRun] = useState<Run | null>(null)
  const [demo, setDemo] = useState(false)
  const [paused, pause] = useState(false)
  const [cue, setCue] = useState(-1)
  const [review, reviewAt] = useState(-1)
  const [reviewBad, setReviewBad] = useState(false)
  const [message, warn] = useState('')
  const [saved, storeRun] = useState<Run | null>(() => load(storage + '-deep', null))
  const [pending, request] = useState<Run | null>(null)
  const board = useRef<HTMLDivElement>(null)
  const alive = useRef(false)
  const frame = useRef(() => {})
  const clock = useRef({
    next: 0,
    cueEnd: 0,
    ready: 0,
    seen: -1,
    beatInput: null as Tone | null,
    following: null as Tone | null,
  })
  const pausedAt = useRef<number | null>(null)
  useEffect(() => {
    if (!paused) pausedAt.current = null
    else pausedAt.current ??= studio.now
  }, [paused, studio])
  const reviewing = review >= 0 && run !== null
  const w = run?.world
  const playing = !!run && (!run.outcome || reviewing) && !paused && !blocked && (mic || demo)
  const options = run
    ? reviewing
      ? [
          {
            tone: run.errors[review],
            value: 0,
            label: 'Retry ' + (review + 1) + ' / ' + run.errors.length,
          },
        ]
      : getOptions(run)
    : []
  const choice = w?.kind === 'deep' && w.phase !== 'battle' && !reviewing
  const isEcho = w?.kind === 'echo' && !reviewing
  const span = run && !reviewing ? interval(run) : 0
  const pulse = w?.kind === 'pulse' && !reviewing
  const timed = span > 0
  function resetClock() {
    const c = clock.current
    c.next = 0
    c.cueEnd = 0
    c.ready = studio.now
    c.seen = -1
    c.beatInput = null
    c.following = null
    studio.resetStrum()
    setCue(-1)
  }
  const mixer = (
    <>
      <details className="arc-info arc-mix">
        <summary>
          <Volume2 size={16} />
          {tr('Sound')} {tr(volume === 0 ? '· Muted' : '')}
        </summary>
        {slider('Master volume', volume, setVolume)}
        {game !== 'echo' && slider('Guitar', mix.guitar, (v) => adjust('guitar', v))}
        {slider('Effects', mix.effects, (v) => adjust('effects', v))}
        {slider('Music', mix.music, (v) => adjust('music', v))}
        <p>{tr('Master volume also controls Practice. Use headphones for microphone play.')}</p>
      </details>
      {audioWarning && <p className="bad">{tr(audioWarning)}</p>}
    </>
  )
  function startSound(s: Run, preview: boolean) {
    setAudioWarning('')
    audio.start(s, preview, mix, s.id === 'pulse' && !s.outcome ? interval(s) : 0)
  }
  function leave() {
    audio.stop()
    studio.silence()
    setRun(null)
    pause(false)
    reviewAt(-1)
    setReviewBad(false)
    resetClock()
    window.scrollTo(0, 0)
  }
  function update(s: Run, tone: Tone | null = null) {
    if (run && s !== run) {
      audio.effect(feedback(run, s, tone))
      if (s.outcome) audio.finish()
    }
    setRun(s)
    if (!demo) {
      if (s.id === 'deep') {
        const resume = s.outcome ? null : s
        save(storage + '-deep', resume)
        storeRun(resume)
      }
      if (s.outcome === 'won') {
        const k = key(s.id, s.hard, s.level)
        const next = {
          ...scores,
          [k]: {
            stars: Math.max(scores[k]?.stars ?? 0, grade(s).stars),
            score: Math.max(scores[k]?.score ?? 0, s.points),
          },
        }
        record(next)
        save(storage, next)
      }
    }
  }
  async function launch(s: Run, preview = false) {
    if (!mic && !preview) {
      request(s)
      setup()
      return
    }
    try {
      await studio.wake(volume)
      if (!alive.current) return
      studio.silence()
      startSound(s, preview)
      setLevel(s.level)
      setHard(s.hard)
      setDemo(preview)
      resetClock()
      setRun(s)
      pause(false)
      reviewAt(-1)
      setReviewBad(false)
      warn('')
      if (s.id === 'deep' && !preview) {
        save(storage + '-deep', s)
        storeRun(s)
      }
      window.scrollTo(0, 0)
    } catch {
      warn('Audio could not start. Check your browser audio settings.')
    }
  }
  useEffect(() => {
    if (!pending || blocked) return
    request(null)
    if (mic) void launch(pending)
  }, [blocked, mic, pending])
  useEffect(() => {
    if (run && (!run.outcome || reviewing) && (blocked || (!mic && !demo))) {
      pause(true)
      audio.stop()
      studio.silence()
    }
  }, [blocked, mic])
  useEffect(() => {
    alive.current = true
    let handle = 0
    function loop() {
      frame.current()
      handle = requestAnimationFrame(loop)
    }
    function hide() {
      if (document.hidden) {
        pause(true)
        audio.stop()
        studio.silence()
      }
    }
    document.addEventListener('visibilitychange', hide)
    loop()
    return () => {
      alive.current = false
      cancelAnimationFrame(handle)
      document.removeEventListener('visibilitychange', hide)
      audio.stop()
      studio.guitarVolume(1)
      studio.silence()
    }
  }, [studio])
  function enter(tone: Tone | null, when = studio.now) {
    if (
      !run ||
      !playing ||
      choice ||
      cue !== -1 ||
      (isEcho && w?.kind === 'echo' && clock.current.seen !== w.cue)
    )
      return
    const c = clock.current
    if (when < c.ready) return
    if (demo && tone !== null) audio.play(tone, pulse || isEcho)
    if (!pulse && timed && c.next && when > c.next) tone = null
    if (reviewing) {
      if (tone === run.errors[review]) {
        setReviewBad(false)
        if (review === run.errors.length - 1) audio.finish()
        reviewAt(review === run.errors.length - 1 ? -1 : review + 1)
        c.ready = studio.now
      } else setReviewBad(true)
      return
    }
    if (pulse) {
      // A late chord can still be resolving when the next beat opens.
      const window = (span * timing) / 100
      if (Math.abs(when - c.next) <= window) c.beatInput ??= tone
      else if (Math.abs(when - c.next - span) <= window) c.following ??= tone
      return
    }
    c.ready = studio.now
    c.next = 0
    update(resolve(run, tone), tone)
  }
  // Schedule from the audio clock; animation cadence never decides which beat a pluck belongs to.
  frame.current = () => {
    if (!playing || !run || !w || choice) return
    const now = studio.now,
      c = clock.current
    if (isEcho && w.kind === 'echo') {
      if (c.seen !== w.cue) {
        audio.setMix(mix, true)
        c.seen = w.cue
        const step = 0.8
        const start = studio.now + 0.25
        for (let i = 0; i < w.size; i++) {
          const pitch = w.sequence[i]
          studio.pluck(pitch, fingering(pitch).row, start + step * i, 0.43)
        }
        c.cueEnd = start + w.size * step + 0.2
        c.ready = c.cueEnd
        setCue(-2)
        return
      }
      if (now < c.cueEnd) {
        const i = w.size - 1 - Math.floor((c.cueEnd - now - 0.2) / 0.8)
        const next = i < 0 || i >= w.size ? -2 : i
        if (cue !== next) setCue(next)
        return
      }
      if (cue !== -1) {
        audio.setMix(mix, false)
        setCue(-1)
        return
      }
    }
    if (!c.next && timed) c.next = pulse ? c.ready + 2 * span : now + span
    if (timed) {
      const until = (c.next - now) / span
      board.current?.style.setProperty('--time', String(Math.max(0, Math.min(1, until))))
      if (pulse)
        board.current
          ?.querySelector('.rail-notes')
          ?.setAttribute('transform', `translate(${until * 94} 0)`)
    }
    const chord =
      typeof options[0]?.tone === 'string' ||
      (pulse && w.kind === 'pulse' && typeof w.track[0] === 'string')
    const input = demo ? null : chord ? studio.readChord(grace, pulse ? span : undefined) : studio.read()
    if (input && ('chord' in input || input.attack)) {
      const pitch =
        'chord' in input
          ? (input.chord ?? -2)
          : Math.abs(input.midi - Math.round(input.midi)) <= 0.4
            ? Math.round(input.midi)
            : -1
      if (input.onset >= c.ready) {
        enter(pitch, input.onset - (pulse ? 0.025 : 0))
        if (!pulse) return
      }
    }
    if (!timed) return
    const end = c.next + (pulse ? (span * timing) / 100 : 0)
    const pendingOnset = demo ? null : chord ? studio.pendingStrum : studio.pendingPluck
    const confirmed = pulse && c.beatInput !== null && now >= c.next
    if (
      confirmed ||
      (now > end + (demo ? 0 : 0.055) &&
        (pendingOnset === null || pendingOnset > end + 0.025 || now - end > 0.65))
    ) {
      if (pulse) {
        const hit = c.beatInput
        const s = resolve(run, hit)
        c.next += span
        c.beatInput = c.following
        c.following = null
        update(s, hit)
      } else enter(null)
    }
  }
  useEffect(() => {
    function keyboard(e: KeyboardEvent) {
      if (!demo || !playing || e.repeat || choice) return
      const option = options[Number(e.key) - 1]
      if (option) enter(option.tone)
    }
    window.addEventListener('keydown', keyboard)
    return () => window.removeEventListener('keydown', keyboard)
  })
  function home(id: Game, mode = hard) {
    select(id)
    setLevel(Math.min(levelCount, completed(scores, id, mode) + 1))
    setHard(mode)
    window.scrollTo(0, 0)
  }
  const cleared = ids.reduce((sum, id) => sum + completed(scores, id, hard), 0)
  const totalStars = ids.reduce(
    (sum, id) =>
      sum + games[id].levels.reduce((n, _, i) => n + (scores[key(id, hard, i + 1)]?.stars ?? 0), 0),
    0,
  )
  const back = (
    <button
      className="arc-back"
      onClick={() => {
        if (run) leave()
        else select(null)
      }}
    >
      <ArrowLeft size={17} />
      {tr(run ? 'Levels' : 'All games')}
    </button>
  )
  if (!game)
    return (
      <div className="arcade">
        <div className="arc-top">
          <div>
            <h1>{tr('Games')}</h1>
            <p>{tr('Play with your guitar. Clear levels and collect stars.')}</p>
          </div>
          <div className="arc-stats">
            <span>
              <Award />
              {cleared} / {ids.length * levelCount} {tr('levels')}
            </span>
            <span>
              <Star />
              {totalStars} {tr('stars')}
            </span>
          </div>
        </div>
        <button className="arc-feature" onClick={() => home('deep')} style={accent('deep')}>
          <Scene run={covers.deep} cover />
          <div>
            <small>
              <Swords size={16} />
              {tr('ROGUELIKE')}
            </small>
            <h2>Deepfall</h2>
            <p>{tr(games.deep.hook)}</p>
            <span>
              {tr(saved ? 'Continue adventure' : 'Enter dungeon')} <ArrowRight size={17} />
            </span>
          </div>
        </button>
        <div className="arc-top arc-section">
          <h2>
            {tr('Game library')} <span>{ids.length}</span>
          </h2>
          <Mode hard={hard} change={setHard} />
        </div>
        <div className="arc-library">
          {[...ids.slice(1), 'deep' as Game].map((id) => {
            const done = completed(scores, id, hard)
            return (
              <button key={id} style={accent(id)} onClick={() => home(id)} className="arc-cover">
                <div className="arc-poster">
                  <Scene run={covers[id]} cover />
                  <small>{tr(games[id].genre)}</small>
                </div>
                <div className="arc-cover-copy">
                  <h3>
                    {games[id].name} <ChevronRight size={17} />
                  </h3>
                  <p>{tr(games[id].skill)}</p>
                  <div className="arc-progress">
                    {Array.from({ length: levelCount }, (_, i) => (
                      <i key={i} className={i < done ? 'filled' : ''} />
                    ))}
                    <span>
                      {done} / {levelCount}
                    </span>
                  </div>
                </div>
              </button>
            )
          })}
        </div>
      </div>
    )
  const info = games[game]
  const done = completed(scores, game, hard)
  const best = scores[key(game, hard, level)]
  if (!run || !w)
    return (
      <div className="arcade arc-levels" style={accent(game)}>
        <div className="arc-top">
          {back}
          <Mode hard={hard} change={(mode) => home(game, mode)} />
        </div>
        <div className="arc-select card">
          <div>
            <Scene run={covers[game]} cover />
            <div className="arc-guide">
              <small>
                {tr(info.genre)} / {tr(info.skill)}
              </small>
              <h1>{info.name}</h1>
              <p>{tr(info.rules)}</p>
              <p>
                {tr(
                  hard
                    ? 'Challenge adds tighter limits. Clear each level to unlock the next.'
                    : game === 'pulse'
                      ? 'Guided starts at a slower tempo.'
                      : 'Guided waits for you. Take your time to find each note or shape.',
                )}
              </p>
            </div>
          </div>
          <div className="arc-guide">
            <h2>{tr('Choose a level')}</h2>
            <div className="arc-level-list">
              {info.levels.map((title, i) => (
                <button
                  key={title}
                  disabled={i > done}
                  aria-pressed={i + 1 === level}
                  onClick={() => setLevel(i + 1)}
                >
                  <span>{String(i + 1).padStart(2, '0')}</span>
                  {tr(title)}
                  {i > done ? (
                    <Lock size={15} />
                  ) : (
                    <Stars count={scores[key(game, hard, i + 1)]?.stars ?? 0} />
                  )}
                </button>
              ))}
            </div>
            {game === 'deep' && saved && (
              <button className="arc-secondary" onClick={() => launch(saved)}>
                {tr('Resume')} {tr(saved.hard ? 'challenge' : 'guided')} {tr('· Depth')} {saved.level}{' '}
                {tr('· Room')} {saved.world.kind === 'deep' && saved.world.room}
              </button>
            )}
            <button className="arc-primary" onClick={() => launch(start(game, level, hard))}>
              <Guitar size={19} />
              {tr(game === 'deep' && saved ? 'Start new run' : 'Play with guitar')}
            </button>
            <button className="arc-secondary" onClick={() => launch(start(game, level, hard), true)}>
              <Gamepad2 size={19} />
              {tr('Try controls · unranked')}
            </button>
            <p>
              {tr(
                game === 'deep' && saved
                  ? 'A new guitar run replaces your saved descent.'
                  : best
                    ? 'Personal best · ' + best.score + ' points'
                    : 'Only guitar play earns stars and unlocks levels.',
              )}
            </p>
            {game === 'echo' && cueVolume}
            {mixer}
            {game === 'echo' && (!volume || !mix.guitar) && (
              <p className="bad">{tr('Turn up the volume to hear the cues.')}</p>
            )}
            {message && <p className="bad">{tr(message)}</p>}
          </div>
        </div>
      </div>
    )
  const [objective, stat, resource] = describe(run)
  const result = grade(run)
  const win = run.outcome === 'won'
  const retry = () => {
    const next = start(game, level, hard)
    if (w.kind === 'siege' && !win && next.world.kind === 'siege' && w.phase) {
      next.world.phase = w.phase
      next.assists = 1
    }
    void launch(next, demo)
  }
  const special =
    w.kind === 'echo'
      ? 'Replay cue'
      : w.kind === 'signal' || w.kind === 'stars'
        ? 'Undo'
        : w.kind === 'gems'
          ? 'Swap gems'
          : ''
  const canUse =
    w.kind === 'signal'
      ? w.history.length
      : w.kind === 'stars'
        ? w.trail.length > 1
        : w.kind === 'gems'
          ? w.swaps > 0
          : true
  const hearts = hard && !['flight', 'pulse', 'deep'].includes(game)
  return (
    <div className="arcade arc-play" style={accent(game)} ref={board}>
      <div className="arc-top">
        {back}
        <div className="arc-run-title">
          {info.name}{' '}
          <span>
            {' '}
            · {level} / {levelCount} · {tr(info.levels[level - 1])}
          </span>
        </div>
        <button
          className="arc-back"
          onClick={() => {
            pause(true)
            audio.stop()
            studio.silence()
          }}
          disabled={!!run.outcome && !reviewing}
        >
          <Pause size={16} />
          {tr('Pause')}
        </button>
      </div>
      {run.outcome && !reviewing ? (
        <section className="card arc-results">
          <Scene run={covers[game]} cover />
          <div className="arc-guide">
            <small>
              {tr(demo ? 'Unranked preview' : hard ? 'Challenge' : 'Guided')} {tr('· Level')} {level}
            </small>
            <h1>
              {tr(
                win
                  ? game === 'deep'
                    ? 'Keeper defeated'
                    : game === 'forge'
                      ? info.levels[level - 1] + ' forged'
                      : 'Level clear'
                  : game === 'deep'
                    ? 'Run ended'
                    : 'Try again',
              )}
            </h1>
            <Stars count={result.stars} />
            <p>
              {tr(
                win && level === levelCount && !demo
                  ? 'All six levels cleared!'
                  : win
                    ? stat + ' · ' + resource
                    : run.feedback + ' · ' + resource,
              )}
            </p>
            <div className="arc-stats">
              <span>
                <Trophy />
                {run.points} {tr('pts')}
              </span>
              <span>
                {result.accuracy}
                {tr('% correct')}
              </span>
              <span>
                {tr('Streak')} {run.best}
              </span>
            </div>
            <p>
              {tr(
                demo
                  ? 'Use your guitar to save results.'
                  : win
                    ? 'Best score · ' + best?.score
                    : 'Progress on completed levels is safe.',
              )}
            </p>
            {win && level < levelCount && !demo && (
              <button className="arc-primary" onClick={() => launch(start(game, level + 1, hard))}>
                {tr('Next level')} <ArrowRight size={17} />
              </button>
            )}
            <button className="arc-secondary" onClick={retry}>
              <RotateCcw size={17} />
              {tr(
                game === 'siege' && !win && w.kind === 'siege' && w.phase
                  ? 'Retry phase'
                  : game === 'deep'
                    ? 'New descent'
                    : 'Play again',
              )}
            </button>
            {run.errors.length > 0 && (
              <button
                className="arc-secondary"
                onClick={() => {
                  resetClock()
                  startSound(run, demo)
                  reviewAt(0)
                  setReviewBad(false)
                }}
              >
                {tr('Practice mistakes ·')} {run.errors.map(nameOf).join(' / ')}
              </button>
            )}
            <button
              className="arc-back"
              onClick={() => {
                leave()
                select(null)
              }}
            >
              {tr('All games')}
            </button>
          </div>
        </section>
      ) : (
        <>
          <div className="arc-hud">
            <span>
              {tr(reviewing ? 'Practice mistakes' : demo ? 'Unranked' : hard ? 'Challenge' : 'Guided')}
            </span>
            <span>{tr(stat)}</span>
            <span>{tr(resource)}</span>
            {hearts && (
              <span>
                {[1, 2, 3].map((i) => (
                  <Heart key={i} size={15} fill={i <= run.lives ? '#ff777d' : 'none'} />
                ))}
              </span>
            )}
            <span>
              <Trophy size={15} />
              {run.points}
            </span>
          </div>
          <div className="arc-layout">
            <section className="arc-field card">
              <div className="arc-visual">
                <Scene run={run} cue={cue} />
                {!!run.turn && !reviewing && !choice && run.feedback && (
                  <div
                    aria-hidden="true"
                    key={run.turn}
                    className={'arc-impact' + (run.bad ? ' miss' : '')}
                  />
                )}
                {w.kind === 'deep' && w.phase === 'battle' && (
                  <span className="arc-badge">
                    {w.foe} {tr('HP · Incoming')} {w.intent} {tr('· Next')}{' '}
                    {forecast(w, run.level, 1) ?? '?'}
                  </span>
                )}
                {w.kind === 'pulse' && (
                  <span className="arc-badge">
                    {tr('Beat')} {w.slot + 1} / {w.track.length} · {run.streak} {tr('streak')}
                  </span>
                )}
                {w.kind === 'siege' && (
                  <span className="arc-badge">
                    {w.step} / {w.phases[w.phase].length} · {tr(info.levels[level - 1])}
                  </span>
                )}
                {w.kind === 'deep' && choice && (
                  <div className="arc-fork">
                    <h2>
                      {tr(
                        w.phase === 'loot'
                          ? 'Pick ' + w.picks + ' relic' + (w.picks > 1 ? 's' : '')
                          : objective,
                      )}
                    </h2>
                    {(w.phase === 'loot' ? w.loot : w.routes).map((text, i) => {
                      const item =
                        w.phase === 'loot' ? relics[w.loot[i]] : [w.routes[i], routeText[w.routes[i]]]
                      return (
                        <button
                          key={text}
                          disabled={!playing || (text === 'Shrine' && w.hp <= 2)}
                          onClick={() => {
                            resetClock()
                            update(choosePath(run, i))
                          }}
                        >
                          <span>
                            <b>{tr(item[0])}</b>
                            <small>{tr(item[1])}</small>
                          </span>
                          <ChevronRight size={17} />
                        </button>
                      )
                    })}
                  </div>
                )}
                {isEcho && w.kind === 'echo' && cue !== -1 && (
                  <span className="arc-badge">
                    {tr(cue < 0 ? 'Listen…' : hard ? 'Listen · ' + (cue + 1) : nameOf(w.sequence[cue]))}
                  </span>
                )}
                {timed && <div className="arc-timer" />}
              </div>
              <div className="arc-readout">
                <b>{tr(reviewing ? 'Retry these targets' : cue !== -1 ? 'Listen first' : objective)}</b>
                <span role="status" className={(reviewing ? reviewBad : run.bad) ? 'bad' : 'good'}>
                  {tr(reviewing ? (reviewBad ? 'Try again' : 'Practice only') : run.feedback || 'Ready')}
                </span>
              </div>
              {w.kind === 'deep' && (
                <div className="arc-inventory">
                  {Array.from({ length: w.depth }, (_, i) => (
                    <b key={i} className={i + 1 === w.room ? 'here' : ''}>
                      {i === w.depth - 1 ? '♛' : i + 1}
                    </b>
                  ))}
                  {w.relics.map((k) => (
                    <span title={tr(relics[k][1])} key={k}>
                      {tr(relics[k][0])}
                    </span>
                  ))}
                </div>
              )}
              {w.kind === 'siege' && (
                <div className="arc-inventory">
                  {w.phases[w.phase].slice(w.step, w.step + 7).map((note, i) => (
                    <b key={i} className={i === 0 ? 'here' : ''}>
                      {nameOf(note)}
                    </b>
                  ))}
                </div>
              )}
            </section>
            <div className="card arc-panel">
              <div className="arc-top">
                <h2>
                  {tr(
                    choice
                      ? 'Loadout'
                      : cue !== -1
                        ? 'Listen'
                        : !options.length
                          ? pulse
                            ? 'Rest'
                            : 'Dead end'
                          : w.kind === 'deep' && w.charged
                            ? 'Charged strike'
                            : options.length === 1
                              ? 'Play this'
                              : isEcho
                                ? 'Repeat the tones'
                                : 'Play to choose',
                  )}
                </h2>
                {special && !reviewing && (
                  <button
                    className="link"
                    disabled={!canUse || cue !== -1 || !playing}
                    onClick={() => {
                      resetClock()
                      if (w.kind !== 'echo') audio.effect('switch')
                      setRun(utility(run))
                    }}
                  >
                    {w.kind === 'echo' ? <Volume2 size={15} /> : <RotateCcw size={15} />}
                    {tr(special)}
                  </button>
                )}
              </div>
              {choice && w.kind === 'deep' ? (
                <>
                  <p>
                    {w.hp} / {w.max} {tr('health · Room')} {w.room} {tr('of')} {w.depth}
                  </p>
                  {w.relics.length ? (
                    w.relics.map((k) => (
                      <p key={k}>
                        <b>{tr(relics[k][0])}</b> · {tr(relics[k][1])}
                      </p>
                    ))
                  ) : (
                    <p>{tr('Earn relics in battle. Keep them until your run ends.')}</p>
                  )}
                </>
              ) : (
                <>
                  <div
                    className={
                      'arc-options' +
                      (options.length === 1 ? ' single' : '') +
                      ((reviewing ? reviewBad : run.bad) ? ' retry' : '')
                    }
                  >
                    {options.map((option, i) => (
                      <CueCard
                        key={option.tone}
                        tone={option.tone}
                        label={option.label}
                        number={i + 1}
                        demo={demo && playing && cue === -1}
                        pressed={() => enter(option.tone)}
                      />
                    ))}
                  </div>
                  <p>
                    {tr(
                      !options.length
                        ? pulse
                          ? 'Do not pick this beat.'
                          : 'Undo a line to find a new path.'
                        : demo
                          ? 'Tap a card or use its number key. No progress is saved.'
                          : typeof options[0].tone === 'string'
                            ? 'Read from low E to high e. Skip × strings.'
                            : 'Play the indicated pitch on your guitar.',
                    )}
                  </p>
                  {isEcho && cueVolume}
                  {typeof options[0]?.tone === 'string' && (
                    <details className="arc-info">
                      <summary>
                        <Guitar size={16} />
                        {tr('Finger placement')}
                      </summary>
                      {options.map(({ tone }) => {
                        if (typeof tone !== 'string') return null
                        const shape = chords[tone]
                        return (
                          <p key={tone}>
                            <b>{tone}</b> ·{' '}
                            {shape.positions
                              .map(
                                (pos) =>
                                  tr(['', 'Index', 'Middle', 'Ring', 'Little'][pos.finger]) +
                                  ' ' +
                                  tr('on string') +
                                  ' ' +
                                  pos.strings +
                                  tr(', fret ') +
                                  pos.fret,
                              )
                              .join(' · ')}
                            . {tr(shape.tip)}
                          </p>
                        )
                      })}
                    </details>
                  )}
                </>
              )}
              {mixer}
              {reviewing ? (
                <button
                  className="arc-back"
                  onClick={() => {
                    audio.finish()
                    reviewAt(-1)
                  }}
                >
                  {tr('Back to results')}
                </button>
              ) : (
                <Info id={game} />
              )}
            </div>
          </div>
          {paused && !blocked && (
            <div className="arc-overlay" role="dialog" aria-label={tr('Game paused')}>
              <div className="card arc-guide">
                <small>{info.name}</small>
                <h2>{tr('Paused')}</h2>
                <p>{tr(info.rules)}</p>
                <button
                  className="arc-primary"
                  onClick={async () => {
                    if (!mic && !demo) {
                      setup()
                      return
                    }
                    await studio.wake(volume)
                    startSound(run, demo)
                    if (isEcho && cue === -1) audio.setMix(mix, false)
                    if (pulse || cue !== -1) resetClock()
                    else {
                      // Freeze the remaining turn time, keeping a finished memory cue hidden.
                      const c = clock.current
                      c.ready = studio.now
                      if (c.next && pausedAt.current !== null) c.next += studio.now - pausedAt.current
                      studio.resetStrum()
                    }
                    pause(false)
                  }}
                >
                  <Play size={17} />
                  {tr(!mic && !demo ? 'Enable microphone' : 'Resume')}
                </button>
                {!reviewing && (
                  <button className="arc-secondary" onClick={retry}>
                    {tr(game === 'deep' ? 'Abandon and restart' : 'Restart level')}
                  </button>
                )}
                <button className="arc-back" onClick={leave}>
                  {tr(game === 'deep' && !demo ? 'Save and exit' : 'Exit to levels')}
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}
