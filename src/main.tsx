import { LanguageProvider, LanguageButton, useText } from './locale'
import { appName } from './brand'
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  AudioLines,
  BookOpen,
  Gamepad2,
  ChevronRight,
  Headphones,
  Mic,
  MicOff,
  Settings,
  SlidersVertical,
  X,
} from 'lucide-react'
import '@fontsource-variable/inter/index.css'
import './style.css'
import { lessons, noteAt, noteLabel, noteName, sectionOf, type Section, type Chord } from './music'
import { LoopEditor } from './LoopEditor'
import { Games } from './games/Games'
import { Studio } from './audio'
import { chordGrace } from './chordDetection'
import {
  judge,
  matchesTarget,
  noteWindow,
  targetIndex,
  timing,
  stats,
  type Marks,
  type Reading,
} from './analysis'
import { Stage, Feedback, Guide, number } from './Practice'
import { Instructions, Library, Tuner } from './Library'

const studio = new Studio()
const tabs = { Practice: AudioLines, Lessons: BookOpen, Games: Gamepad2, Tuner: SlidersVertical }
type Page = keyof typeof tabs
type Modal = 'loop' | 'settings' | 'lesson' | 'setup' | 'results' | 'basics' | 'choose' | 'error'
function stored<T>(key: string, fallback: T): T {
  try {
    return JSON.parse(localStorage.getItem('gw-' + key) ?? 'null') ?? fallback
  } catch {
    return fallback
  }
}
function save(key: string, value: unknown) {
  try {
    localStorage.setItem('gw-' + key, JSON.stringify(value))
  } catch {
    /* private session */
  }
}
function App() {
  const tr = useText()

  const app = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    // Work in layout pixels so 720p and 4K TV browsers get the same readable
    // proportions. Recalculate if browser chrome or the viewport changes.
    const resize = () => {
      const root = app.current!
      const height = window.innerHeight
      const width = document.documentElement.clientWidth
      const scale = CSS.supports('zoom', '1') ? Math.min(width / 1220, height / 800) : 1
      root.style.setProperty('--practice-scale', String(scale))
      root.style.setProperty('--practice-height', Math.floor(height / scale) + 'px')
    }
    resize()
    window.addEventListener('resize', resize)
    return () => window.removeEventListener('resize', resize)
  }, [])
  const [page, showPage] = useState<Page>('Practice')
  const [modal, show] = useState<Modal | null>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const [index, select] = useState(() => stored('lesson', 2))
  const [records, setRecords] = useState<Record<number, number>>(() => stored('best', {}))
  const source = lessons[index]
  const [range, setRange] = useState<Section | null>(null)
  const loop = range !== null
  const [stopOnPerfect, setStopOnPerfect] = useState(false)
  const song = useMemo(() => sectionOf(source, range), [source, range])
  const strumming = song.notes.every((n) => n.chord)
  const [passes, setPasses] = useState({ done: 0, last: 0, best: 0 })
  const upcoming = useRef<Marks>([])
  const [heardChord, hearChord] = useState('')
  useEffect(() => studio.prepare(song), [song])
  const [beat, move] = useState(0)
  const [selfPaced, setSelfPaced] = useState(false)
  const [retries, setRetries] = useState(0)
  const startAfterMic = useRef(false)
  const resumeAfterDialog = useRef(false)
  const [playing, run] = useState(false)
  const [focus, expand] = useState(false)
  const [mic, connect] = useState(false)
  const [waiting, wait] = useState(false)
  const [error, fail] = useState('')
  const [reading, listen] = useState<Reading | null>(null)
  const [volume, setVolume] = useState(() => stored('volume', 0.7))
  const [speed, setSpeed] = useState(1)
  const [guide, setGuide] = useState(() => stored('guide', true))
  const [includeLead, setIncludeLead] = useState(() => stored('lead', true))
  const [headphoneGuide, setHeadphoneGuide] = useState(false)
  const [click, setClick] = useState(false)
  const [timingPercent, setTolerance] = useState(() => stored('timing', timing.default))
  const [grace, setGrace] = useState(() => stored('chord-grace', chordGrace.default))
  const [countIn, setCountIn] = useState(true)
  const [marks, grade] = useState<Marks>([])
  const [feedback, report] = useState('')
  const lastHeard = useRef(0)
  const seconds = song.secondsPerStep / speed
  const tolerance = timingPercent * (strumming ? song.stepsPerPulse : 1)
  const schedule = useRef(() => {})
  const frame = useRef(() => {})
  const active = useRef(false)
  const started = useRef(0)
  const summary = stats(marks)
  const titles = {
    loop: 'Loop section',
    settings: 'Practice settings',
    setup: 'Microphone',
    lesson: song.title,
    results: loop
      ? 'Perfect pass'
      : selfPaced
        ? 'Practice complete'
        : mic
          ? 'Session complete'
          : 'Preview complete',
    basics: 'Getting started',
    choose: 'Choose a lesson',
    error: 'Audio unavailable',
  }

  function pause() {
    if (active.current && !selfPaced)
      move(Math.min(song.beats, (studio.now - studio.startTime) / seconds))
    active.current = false
    run(false)
    studio.silence()
  }
  function reset() {
    pause()
    move(0)
    setRetries(0)
    startAfterMic.current = false
    setPasses({ done: 0, last: 0, best: 0 })
    upcoming.current = []
    hearChord('')
    grade([])
    report('')
  }
  function returnToPractice(position: number) {
    show(null)
    if (!selfPaced) return
    if (mic) beginStep(position)
    else {
      startAfterMic.current = true
      show('setup')
    }
  }
  function changeVolume(v: number) {
    setVolume(v)
    studio.volume(v)
    save('volume', v)
  }
  function navigate(next: Page, position = beat) {
    if (next === 'Games' && page === next) return
    pause()
    expand(false)
    showPage(next)
    if (next === 'Practice') returnToPractice(position)
    else show(null)
    window.scrollTo(0, 0)
  }
  function choose(i: number) {
    reset()
    setRange(null)
    setStopOnPerfect(false)
    select(i)
    save('lesson', i)
    setSpeed(1)
    navigate('Practice', 0)
  }
  function open(m: Modal) {
    resumeAfterDialog.current = selfPaced && active.current && page === 'Practice'
    pause()
    show(m)
  }
  function close() {
    startAfterMic.current = false
    if (waiting) {
      studio.disconnect()
      wait(false)
    }
    if (modal === 'results') reset()
    if (
      modal === 'lesson' ||
      (resumeAfterDialog.current && mic && modal !== 'results' && modal !== 'error')
    )
      returnToPractice(beat)
    else show(null)
  }
  function problem(message: string) {
    pause()
    fail(message)
    show('error')
  }
  function disconnect() {
    studio.disconnect()
    setHeadphoneGuide(false)
    connect(false)
    listen(null)
    reset()
  }
  async function enableMic() {
    wait(true)
    try {
      await studio.wake(volume)
      if (
        await studio.listen(() => {
          disconnect()
          problem('The microphone disconnected. Reconnect it and enable the mic again.')
        })
      ) {
        const resume = startAfterMic.current
        if (page !== 'Games' && !selfPaced) reset()
        startAfterMic.current = false
        connect(true)
        show(null)
        if (resume) beginStep(beat)
      }
    } catch (e) {
      disconnect()
      problem(
        e instanceof DOMException
          ? e.name === 'NotAllowedError'
            ? 'Microphone permission was denied. Allow microphone access in the browser’s site settings, then try again. You can still preview lessons without a mic.'
            : 'No available microphone. Connect a microphone or close other apps using it, then try again.'
          : e instanceof Error
            ? e.message
            : 'Check your audio device.',
      )
    } finally {
      wait(false)
    }
  }
  async function playNote(midi: number, row: number) {
    try {
      await studio.wake(volume || 0.5)
      studio.silence()
      studio.pluck(midi, row)
      if (!volume) setVolume(0.5)
    } catch {
      problem('Unable to play audio. Check your audio output.')
    }
  }
  async function playChord(key: Chord, slow = false) {
    try {
      await studio.wake(volume || 0.5)
      studio.silence()
      studio.strum(key, studio.now, 3, 0, 1, slow ? 0.32 : 0.013)
      if (!volume) setVolume(0.5)
    } catch {
      problem('Unable to play this chord. Check your audio output.')
    }
  }
  function clearLoop() {
    reset()
    setStopOnPerfect(false)
    setRange(null)
    show(null)
  }
  function changeMode(enabled: boolean) {
    if (enabled === selfPaced) return
    reset()
    setSelfPaced(enabled)
    if (enabled) move(song.notes[noteAt(song, beat)].beat)
  }
  function beginStep(position: number) {
    studio.silence()
    if (!active.current) studio.resetStrum()
    move(song.notes[noteAt(song, position)].beat)
    started.current = studio.now
    active.current = true
    run(true)
  }
  function seek(position: number) {
    if (!selfPaced) {
      move(position)
      if (playing) begin(position)
      return
    }
    const destination = song.notes[noteAt(song, position)].beat
    if (destination === beat) return
    studio.resetStrum()
    grade([])
    report('')
    setRetries(0)
    started.current = studio.now
    move(destination)
  }
  async function startLoop(section: Section, rate: number, stop: boolean) {
    try {
      await studio.wake(volume)
      reset()
      setRange(section)
      setStopOnPerfect(stop)
      setSpeed(rate)
      if (selfPaced) returnToPractice(0)
      else {
        show(null)
        begin(
          countIn ? -(song.meter ?? 4) : 0,
          sectionOf(source, section),
          source.secondsPerStep / rate,
          true,
        )
      }
    } catch {
      problem('Please enable audio playback in this browser.')
    }
  }
  function begin(from: number, track = song, period = seconds, cycling = loop) {
    studio.resetStrum()
    started.current = studio.now
    studio.begin(from, period, track)
    studio.schedule(track, period, mic ? headphoneGuide : guide, click, cycling, includeLead)
    move(from)
    active.current = true
    run(true)
  }
  async function play() {
    if (active.current) {
      pause()
      return
    }
    if (selfPaced && !mic) {
      startAfterMic.current = true
      open('setup')
      return
    }
    try {
      await studio.wake(volume)
      if (selfPaced) {
        beginStep(beat)
        return
      }
      if (beat >= song.beats) grade([])
      begin(beat <= 0 || beat >= song.beats ? (countIn ? -(song.meter ?? 4) : 0) : beat)
    } catch {
      problem('Please enable audio playback in this browser.')
    }
  }
  function finish(updated: Marks) {
    const pass = stats(updated)
    const value = selfPaced
      ? Math.round((100 * pass.hits) / (song.notes.length + retries))
      : pass.accuracy
    if (!selfPaced && mic && song.notes.length === source.notes.length) {
      const next = { ...records, [index]: Math.max(value, records[index] ?? 0) }
      setRecords(next)
      save('best', next)
    }
    if (loop && !(mic && stopOnPerfect && value === 100)) {
      setPasses((p) => ({ done: p.done + 1, last: value, best: Math.max(p.best, value) }))
      grade(upcoming.current)
      upcoming.current = []
      report('')
      if (selfPaced) {
        setRetries(0)
        beginStep(0)
      } else {
        studio.wrap(song, seconds)
        move(Math.max(0, (studio.now - studio.startTime) / seconds))
      }
    } else {
      pause()
      move(song.beats)
      show('results')
    }
  }
  // Sound has its own lookahead, independent of TV browser frame rates.
  schedule.current = () => {
    if (!active.current || selfPaced || !playing) return
    const couldFinish =
      mic && stopOnPerfect && !marks.some((mark) => mark === 'miss' || mark === 'wrong')
    studio.schedule(
      song,
      seconds,
      mic ? headphoneGuide : guide,
      click,
      loop && !couldFinish,
      includeLead,
    )
  }
  useEffect(() => {
    if (!playing || selfPaced) return
    const id = window.setInterval(() => schedule.current(), 50)
    return () => window.clearInterval(id)
  }, [playing, selfPaced])
  frame.current = () => {
    if (page === 'Games') return
    const now = studio.now
    const chordMode = !!current.chord && page === 'Practice'
    const strum =
      mic && chordMode
        ? studio.readChord(
            grace,
            playing && !selfPaced && current.stroke ? current.length * seconds : undefined,
          )
        : null
    const pitch = mic && page !== 'Lessons' && !chordMode ? studio.read() : null
    if (strum?.chord) {
      hearChord(strum.chord)
      lastHeard.current = now
    } else if (heardChord && now - lastHeard.current > 1.25) hearChord('')
    if (pitch) {
      lastHeard.current = now
      if (
        page === 'Tuner' ||
        pitch.attack ||
        !reading ||
        Math.round(reading.midi) !== Math.round(pitch.midi) ||
        pitch.quiet !== reading.quiet
      )
        listen(pitch)
    } else if (reading && now - lastHeard.current > 0.32) listen(null)
    if (!playing || !active.current) return
    const event = strum ?? (pitch?.attack ? pitch : null)
    const played =
      event && event.onset >= started.current
        ? 'chord' in event
          ? (event.chord ?? undefined)
          : event.midi
        : undefined
    if (selfPaced) {
      // No clock, guide playback or miss deadlines here. Only a new,
      // confirmed attack may advance the current target, even for repeats.
      if (played === undefined) {
        if (strum && strum.onset >= started.current && !strum.chord) {
          report(
            current.chord === 'A+D'
              ? 'Try again · Let both strings ring together'
              : 'Try again · Let the whole chord ring',
          )
          setRetries((n) => n + 1)
        }
        return
      }
      const i = noteAt(song, beat)
      const target = song.notes[i]
      const expected = noteLabel(target)
      if (!matchesTarget(target, played)) {
        const heard = typeof played === 'number' ? noteName(played) : played
        report(
          heard === expected
            ? 'Check tuning · Try ' + expected
            : 'Heard ' + heard + ' · Try ' + expected,
        )
        setRetries((n) => n + 1)
        return
      }
      const updated = marks.slice()
      updated[i] = 'hit'
      grade(updated)
      report('Correct · ' + expected)
      started.current = now
      if (i + 1 === song.notes.length) finish(updated)
      else move(song.notes[i + 1].beat)
      return
    }
    const at = (now - studio.startTime) / seconds
    // Keep sampling and scoring every frame. The scrolling strips track the
    // audio clock directly, so the rest of the UI only needs periodic updates.
    const boundary = targetIndex(song, at, tolerance, loop) !== targetIndex(song, beat, tolerance, loop)
    if ((at - beat) * seconds >= 0.05 || boundary || (beat < 0 && at >= 0))
      move(Math.min(at, song.beats))
    const updated = mic ? marks.slice() : marks
    let completingLastTarget = false
    if (mic) {
      const old = stats(marks).total
      // Match the onset against the tab, not the later frame that confirmed it.
      // Keep windows open while the detector is still validating a pluck.
      const pending = chordMode ? studio.pendingStrum : studio.pendingPluck
      const onset = played !== undefined ? event?.onset : pending
      const judgedAt = onset != null ? (onset - studio.startTime - 0.025) / seconds : at - 0.15 / seconds
      // A soft pluck or slow stroke can start on time but finish after the end of a short
      // loop. Only hold the pass for a stroke inside the last target's window.
      if (pending !== null) {
        const last = song.notes.length - 1
        const window = noteWindow(song.notes, last, tolerance)
        completingLastTarget = !marks[last] && judgedAt >= window.start && judgedAt < window.end
      }
      // Early attacks during a continuous repeat belong to the upcoming
      // first note, never to a second copy of the previous note.
      const halfGap = song.notes[song.notes.length - 1].length / 2
      const early = Math.min(halfGap, tolerance / 100)
      const carry = loop && played !== undefined && judgedAt >= song.beats - early
      const i = judge(song.notes, updated, judgedAt, tolerance, carry ? undefined : played)
      if (carry) judge(song.notes, upcoming.current, judgedAt - song.beats, tolerance, played)
      if (at >= song.beats && !completingLastTarget) judge(song.notes, updated, song.beats, tolerance)
      if (i >= 0 && played !== undefined) {
        const expected = noteLabel(song.notes[i])
        const heard = typeof played === 'number' ? noteName(played) : played
        report(updated[i] === 'hit' ? 'Correct · ' + expected : 'Heard ' + heard + ' · Try ' + expected)
      } else if (stats(updated).total > old) {
        const missed = song.notes.find((_, j) => !marks[j] && updated[j] === 'miss')
        if (missed) report('Missed · ' + noteLabel(missed))
      }
      if (stats(updated).total > old) grade(updated)
    }
    if (at >= song.beats && !completingLastTarget) finish(updated)
  }
  useEffect(() => {
    if (!playing && !(mic && (page === 'Practice' || page === 'Tuner') && !modal)) return
    let id = 0
    function update() {
      frame.current()
      id = requestAnimationFrame(update)
    }
    id = requestAnimationFrame(update)
    const hide = () => {
      if (document.hidden && playing) pause()
    }
    document.addEventListener('visibilitychange', hide)
    return () => {
      cancelAnimationFrame(id)
      document.removeEventListener('visibilitychange', hide)
    }
  }, [page, mic, playing, modal, selfPaced, seconds, song])
  useEffect(() => () => studio.disconnect(), [])
  useEffect(() => {
    if (modal) dialog.current?.showModal()
    else dialog.current?.close()
  }, [modal])
  useEffect(() => {
    document.title = `${appName} · ${tr(page)}`
    const handle = (e: KeyboardEvent) => {
      if (modal || page !== 'Practice') return
      if (e.key === 'Escape') expand(false)
      if (
        e.code === 'Space' &&
        !e.repeat &&
        !(e.target instanceof HTMLInputElement) &&
        !(e.target instanceof HTMLButtonElement)
      ) {
        e.preventDefault()
        play()
      }
    }
    window.addEventListener('keydown', handle)
    return () => window.removeEventListener('keydown', handle)
  })
  const currentIndex = selfPaced
    ? noteAt(song, beat)
    : targetIndex(song, beat, tolerance, loop) % song.notes.length
  const current = song.notes[currentIndex]
  const next = song.notes[currentIndex + 1] ?? (loop ? song.notes[0] : undefined)
  const toggleGuide = () => {
    setGuide(!guide)
    save('guide', !guide)
  }
  return (
    <div
      ref={app}
      className={
        'app' +
        (focus ? ' focus' : '') +
        (page === 'Practice' ? ' practice' : page === 'Tuner' ? ' tuning' : '')
      }
    >
      <header>
        <div className="topbar">
          <button className="brand" onClick={() => navigate('Practice')}>
            <img src="/pick.svg" alt="" />
            {appName}
          </button>
          <nav>
            {(Object.keys(tabs) as Page[]).map((label) => {
              const Icon = tabs[label]
              return (
                <button
                  key={label}
                  aria-current={page === label ? 'page' : undefined}
                  onClick={() => navigate(label)}
                >
                  <Icon />
                  {tr(label)}
                </button>
              )
            })}
          </nav>
          <div className="tools">
            <LanguageButton />
            <button className={'mic ' + (mic ? 'online' : '')} onClick={() => open('setup')}>
              {mic ? <Mic /> : <MicOff />}
              {tr('Mic')} {tr(mic ? 'on' : 'off')}
            </button>
            <button title={tr('Settings')} aria-label={tr('Settings')} onClick={() => open('settings')}>
              <Settings size={21} />
            </button>
          </div>
        </div>
      </header>
      <main>
        {page === 'Practice' ? (
          <>
            <Stage
              clock={studio}
              guideOn={mic ? headphoneGuide : guide}
              toggleGuide={() => {
                const enabled = !(mic ? headphoneGuide : guide)
                if (mic) setHeadphoneGuide(enabled)
                else toggleGuide()
                if (enabled && !volume) changeVolume(0.7)
                if (active.current) {
                  const position = (studio.now - studio.startTime) / seconds
                  studio.begin(position, seconds, song)
                  studio.schedule(song, seconds, enabled, click, loop, includeLead)
                  move(position)
                }
              }}
              hearTarget={() => {
                pause()
                if (current.chord) void playChord(current.chord)
                else void playNote(current.midi, current.row)
              }}
              source={source}
              selfPaced={selfPaced}
              changeMode={changeMode}
              feedback={feedback}
              retries={retries}
              lesson={song}
              index={index}
              playing={playing}
              beat={beat}
              tolerance={tolerance}
              marks={marks}
              mic={mic}
              play={play}
              count={playing && beat < 0 ? Math.ceil(-beat) : 0}
              volume={volume}
              speed={speed}
              range={range}
              passes={passes}
              clearLoop={clearLoop}
              metronome={click}
              focus={focus}
              expand={() => expand(!focus)}
              change={() => open('choose')}
              restart={() => {
                reset()
                if (playing) selfPaced ? beginStep(0) : begin(countIn ? -(song.meter ?? 4) : 0)
              }}
              toggleClick={() => setClick(!click)}
              toggleLoop={() => open('loop')}
              setVolume={changeVolume}
              setSpeed={(v) => {
                setSpeed(v)
                if (playing) {
                  const position = (studio.now - studio.startTime) / seconds
                  studio.begin(position, song.secondsPerStep / v, song)
                  move(position)
                }
              }}
              seek={seek}
            />
            <div className="below">
              <Guide
                hold={song.hold}
                note={current}
                next={playing ? next : undefined}
                open={() => open('lesson')}
              />
              <Feedback
                selfPaced={selfPaced}
                retries={retries}
                target={noteLabel(current)}
                marks={marks}
                mic={mic}
                feedback={feedback}
                playing={playing}
                heard={current.chord ? heardChord : reading ? noteName(reading.midi) : ''}
                quiet={!!reading?.quiet && !current.chord}
                setup={() => open('setup')}
              />
            </div>
          </>
        ) : page === 'Games' ? (
          <Games
            studio={studio}
            mic={mic}
            blocked={modal !== null}
            setup={() => open('setup')}
            grace={grace}
            timing={timingPercent}
            setVolume={changeVolume}
            volume={volume}
          />
        ) : page === 'Lessons' ? (
          <Library selected={index} select={choose} records={records} open={() => open('basics')} />
        ) : (
          <Tuner mic={mic} reading={reading} listen={() => open('setup')} playNote={playNote} />
        )}
      </main>
      <dialog
        ref={dialog}
        aria-labelledby="heading"
        onCancel={(e) => {
          e.preventDefault()
          close()
        }}
        onClick={(e) => {
          if (e.target === e.currentTarget) close()
        }}
      >
        {modal && (
          <div className="dialog-inner">
            <div className="section-head">
              <h2 id="heading">{tr(titles[modal])}</h2>
              <button aria-label={tr('Close')} onClick={close}>
                <X size={21} />
              </button>
            </div>
            {modal === 'loop' && (
              <LoopEditor
                selfPaced={selfPaced}
                song={source}
                range={range}
                mic={mic}
                stopOnPerfect={stopOnPerfect}
                position={beat}
                speed={speed}
                apply={startLoop}
                clear={clearLoop}
              />
            )}
            {modal === 'lesson' && (
              <Instructions song={source} close={close} playNote={playNote} playChord={playChord} />
            )}
            {modal === 'choose' &&
              lessons.map((s, i) => (
                <button className="choice" key={i} onClick={() => choose(i)}>
                  <small>{number(i + 1)}</small>
                  {tr(s.title)}
                  {tr(s.songPart && ' · ' + s.songPart)}
                  <ChevronRight size={18} />
                </button>
              ))}
            {modal === 'settings' && (
              <>
                {selfPaced && (
                  <p>
                    {tr(
                      'Wait for me gives you unlimited time to start. Chord grace applies in both modes.',
                    )}
                  </p>
                )}
                <div className="timing-control">
                  <label htmlFor="chord-grace">
                    {tr('Chord grace')}
                    <span>{grace} ms</span>
                  </label>
                  <input
                    id="chord-grace"
                    type="range"
                    min={chordGrace.min}
                    max={chordGrace.max}
                    step={chordGrace.step}
                    value={grace}
                    aria-describedby="grace-help"
                    aria-valuetext={tr(grace + ' milliseconds')}
                    style={
                      {
                        '--progress':
                          ((grace - chordGrace.min) / (chordGrace.max - chordGrace.min)) * 100 + '%',
                      } as React.CSSProperties
                    }
                    onChange={(e) => {
                      setGrace(+e.target.value)
                      save('chord-grace', +e.target.value)
                    }}
                  />
                  <div>
                    <span>{tr('Quick strum')}</span>
                    <span>{tr('Slow strum')}</span>
                  </div>
                  <p id="grace-help">
                    {tr('Take up to')} {grace}{' '}
                    {tr(
                      'ms to play the strings of one chord or A+D. Let them ring together. In Play along, only the first string needs to start inside the timing window. Closely spaced strums shorten the grace period to leave room for the next stroke.',
                    )}
                  </p>
                </div>
                <div className="timing-control">
                  <label htmlFor="timing">
                    {tr('Timing window')}
                    <span>±{Math.round(seconds * tolerance * 10)} ms</span>
                  </label>
                  <input
                    id="timing"
                    type="range"
                    min={timing.min}
                    max={timing.max}
                    step={timing.step}
                    value={timingPercent}
                    aria-describedby="timing-help"
                    aria-valuetext={tr(
                      Math.round(seconds * tolerance * 10) + ' milliseconds early or late',
                    )}
                    style={
                      {
                        '--progress':
                          ((timingPercent - timing.min) / (timing.max - timing.min)) * 100 + '%',
                      } as React.CSSProperties
                    }
                    onChange={(e) => {
                      setTolerance(+e.target.value)
                      save('timing', +e.target.value)
                    }}
                  />
                  <div>
                    <span>{tr('Precise')}</span>
                    <span>{tr('Forgiving')}</span>
                  </div>
                  <p id="timing-help">
                    {tr('Play while the number has a white outline. At')} {Math.round(song.bpm * speed)}{' '}
                    {tr('BPM you can play up to')} {Math.round(seconds * tolerance * 10)}{' '}
                    {tr('ms early or late. Closely spaced notes split the gap halfway.')}
                  </p>
                </div>
                {[
                  mic
                    ? [
                        'Guide through headphones',
                        headphoneGuide,
                        () => setHeadphoneGuide(!headphoneGuide),
                      ]
                    : [song.groove ? 'Play guitar preview' : 'Play preview melody', guide, toggleGuide],
                  ...(song.groove
                    ? [
                        [
                          'Include melody with chords',
                          includeLead,
                          () => {
                            setIncludeLead(!includeLead)
                            save('lead', !includeLead)
                          },
                        ],
                      ]
                    : []),
                  [
                    song.meter === 6
                      ? 'Six-beat count-in'
                      : song.meter === 3
                        ? 'Three-beat count-in'
                        : 'Four-beat count-in',
                    countIn,
                    () => setCountIn(!countIn),
                  ],
                  ['Metronome', click, () => setClick(!click)],
                ].map(([label, on, toggle]) => (
                  <button
                    key={String(label)}
                    className="choice"
                    role="switch"
                    aria-checked={Boolean(on)}
                    onClick={toggle as () => void}
                  >
                    {tr(String(label))}
                    <span className="switch" />
                  </button>
                ))}
                <button
                  className="choice"
                  onClick={() => {
                    showPage('Practice')
                    show('loop')
                  }}
                >
                  {tr(loop ? 'Edit loop' : 'Loop section')}
                  <ChevronRight size={18} />
                </button>
                <button className="choice" onClick={() => show('basics')}>
                  {tr('How to play')}
                  <ChevronRight size={18} />
                </button>
              </>
            )}
            {modal === 'basics' && (
              <>
                <ol>
                  <li>
                    {tr(
                      'Rest the guitar on your thigh with the neck slightly raised. Tune all six open strings in the Tuner tab before your first lesson.',
                    )}
                  </li>
                  <li>
                    {tr(
                      'Read the six lines like guitar tabs. The thinnest string (high e) is on top. The thickest string (low E) is at the bottom.',
                    )}
                  </li>
                  <li>
                    {tr(
                      'Each number tells you which fret to press. For 0, leave the string open. Use index, middle and ring fingers for frets 1, 2 and 3 in single-note exercises. For chords, follow the finger numbers on the diagram.',
                    )}
                  </li>
                  <li>
                    {tr(
                      'Choose Wait for me and press Play to practice one step at a time with the mic. Drag the small tab below the track to jump to any step. Pluck again for repeated notes.',
                    )}
                  </li>
                  <li>
                    {tr(
                      'In Play along, preview the melody, then enable the mic and press Play. Pluck once while each number has a white outline. Adjust the timing window in Settings for more room. Let it ring for the length of its tail.',
                    )}
                  </li>
                  <li>
                    {tr(
                      'At A+D, pluck the A and D strings together. For other stacks, follow ↓ down or ↑ up. Skip strings marked ×. Chord lessons check the bass and chord tones together. Review the shape in View lesson.',
                    )}
                  </li>
                  <li>
                    {tr(
                      'Each correctly timed pitch earns 100 points. Misses and wrong pitches break your streak. Accuracy is the percentage of notes you hit. The mic cannot tell which finger or string produced a pitch.',
                    )}
                  </li>
                </ol>
                <button className="action" onClick={() => choose(0)}>
                  {tr('Start with open strings')}
                </button>
              </>
            )}
            {modal === 'setup' && (
              <>
                <p>
                  {tr(
                    page === 'Games'
                      ? mic
                        ? 'Your microphone is active. Disconnecting pauses your game.'
                        : 'Enable your mic to play and earn stars. Audio is analyzed on this device and never saved or uploaded.'
                      : mic
                        ? 'Your microphone is active. Turning it off resets the current attempt.'
                        : selfPaced && page === 'Practice'
                          ? 'Wait for me needs your microphone. Play the highlighted note or chord to advance. Take as long as you like. Audio stays on this device.'
                          : 'Enable your mic to tune your guitar and score notes and supported open chords as you play. Audio is analyzed on this device and is never saved or uploaded.',
                  )}
                </p>
                {page !== 'Games' && !(selfPaced && page === 'Practice') && (
                  <>
                    <p className="hint">
                      <Headphones size={22} />
                      {tr(
                        'The guide is muted during scoring so the mic won’t hear the answers. Turn it on only if you’re wearing headphones.',
                      )}
                    </p>
                    <button
                      className="choice"
                      role="switch"
                      aria-checked={headphoneGuide}
                      onClick={() => setHeadphoneGuide(!headphoneGuide)}
                    >
                      {tr('Guide through headphones')}
                      <span className="switch" />
                    </button>
                  </>
                )}
                <button
                  className="action"
                  disabled={waiting}
                  onClick={
                    mic
                      ? () => {
                          disconnect()
                          show(null)
                        }
                      : enableMic
                  }
                >
                  {tr(
                    waiting
                      ? 'Waiting for permission…'
                      : mic
                        ? 'Turn off microphone'
                        : 'Enable microphone',
                  )}
                </button>
              </>
            )}
            {modal === 'error' && (
              <>
                <p>{tr(error)}</p>
                <button className="action" onClick={close}>
                  {tr('Close')}
                </button>
              </>
            )}
            {modal === 'results' && (
              <>
                <p>
                  {tr(song.title)} ·{' '}
                  {tr(selfPaced ? 'Wait for me' : Math.round(song.bpm * speed) + ' BPM')}
                  {tr(range && ' · Pass ' + (passes.done + 1))}
                </p>
                {selfPaced ? (
                  <>
                    <div className="result">
                      {summary.hits}/{song.notes.length}
                    </div>
                    <h3>
                      {tr(song.hold ? 'Steps' : strumming ? 'Chords' : 'Notes')} {tr('played ·')}{' '}
                      {retries} {tr(retries === 1 ? 'retry' : 'retries')}
                    </h3>
                    <p>
                      {tr('Ready to try it in time? Play along starts from the beginning of')}{' '}
                      {tr(range ? 'your loop' : 'the song')}.
                    </p>
                    <button
                      className="choice"
                      onClick={() => {
                        changeMode(false)
                        show(null)
                      }}
                    >
                      {tr('Switch to Play along')}
                      <ChevronRight size={18} />
                    </button>
                  </>
                ) : mic ? (
                  <>
                    <div className="result">{summary.accuracy}%</div>
                    <h3>
                      {summary.hits * 100} {tr('points · Best streak')} {summary.best}
                    </h3>
                    <p>
                      {summary.hits} {tr('correct ·')} {summary.wrong} {tr('wrong ·')} {summary.missed}{' '}
                      {tr('missed')}
                    </p>
                    <p>
                      {tr(
                        summary.accuracy >= 90
                          ? 'Try the next piece or increase the speed.'
                          : 'Review the finger guide and try again at a slower speed.',
                      )}
                    </p>
                  </>
                ) : (
                  <p>{tr('Turn on your microphone to earn points and see your accuracy.')}</p>
                )}
                <button
                  className="action"
                  onClick={() => {
                    reset()
                    if (selfPaced) returnToPractice(0)
                    else show(mic ? null : 'setup')
                  }}
                >
                  {tr(mic ? 'Practice again' : 'Set up microphone')}
                </button>
                {range && (
                  <button className="choice" onClick={clearLoop}>
                    {tr('Exit loop')}
                    <ChevronRight size={18} />
                  </button>
                )}
                <button
                  className="choice"
                  onClick={() => {
                    reset()
                    navigate('Lessons')
                  }}
                >
                  {tr('Browse lessons')}
                  <ChevronRight size={18} />
                </button>
              </>
            )}
          </div>
        )}
      </dialog>
    </div>
  )
}
createRoot(document.getElementById('root')!).render(
  <LanguageProvider>
    <App />
  </LanguageProvider>,
)
