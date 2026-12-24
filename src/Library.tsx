import { useText } from './locale'
import {
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Ear,
  Guitar,
  Mic,
  Music2,
  Search,
  Volume2,
} from 'lucide-react'
import { roots, families, qualities, type ShapeName } from './chords'
import { useRef, useState } from 'react'
import { formatTime } from './TrackOverview'
import { ChordGuide, Fretboard, number } from './Practice'
import {
  colors,
  chords,
  type Chord,
  fingers,
  hz,
  lessons,
  nearestString,
  noteName,
  strings,
  tuning,
  type Lesson,
} from './music'
import type { Reading } from './analysis'

// Keep the original indices for saved records even when filtering tracks.
const tracks = new Map<string, number[]>()
lessons.forEach((song, index) => {
  if (!song.songPart) return
  const group = tracks.get(song.title) ?? []
  group.push(index)
  tracks.set(song.title, group)
})
const pageSize = 8
const normalize = (value: string) =>
  value
    .normalize('NFD')
    .toLowerCase()
    .replace(/[^a-z0-9ก-๙]/g, '')
function SongLibrary({
  select,
  selected,
  records,
}: {
  selected: number
  select: (index: number) => void
  records: Record<number, number>
}) {
  const tr = useText()

  const [query, search] = useState('')
  const top = useRef<HTMLElement>(null)
  const [page, setPage] = useState(() =>
    Math.max(0, Math.floor([...tracks.keys()].indexOf(lessons[selected].title) / pageSize)),
  )
  function filterSongs(value: string) {
    search(value)
    setPage(0)
  }
  function goTo(next: number) {
    setPage(next)
    if ((top.current?.getBoundingClientRect().top ?? 0) < 0)
      top.current?.scrollIntoView({ block: 'start' })
  }
  const results = [...tracks].filter(([title, [index]]) => {
    const { artist, genre } = lessons[index]
    return [title, artist, genre, tr(genre)].some(
      (value) => value && normalize(value).includes(normalize(query)),
    )
  })
  const pages = Math.ceil(results.length / pageSize)
  const from = page * pageSize
  const visible = results.slice(from, from + pageSize)
  return (
    <section ref={top} className="song-library" aria-label={tr('Song library')}>
      <div className="song-toolbar">
        <div>
          <h2>
            {tracks.size} {tr('songs')}
          </h2>
          <p>{tr('Choose a part to practice. Play at 1× for full tempo.')}</p>
        </div>
        <label>
          <Search size={17} />
          <input
            type="search"
            placeholder={tr('Song, artist or genre')}
            aria-label={tr('Find a song')}
            value={query}
            onChange={(e) => filterSongs(e.target.value)}
          />
        </label>
      </div>
      {results.length > 0 && (
        <div className="song-pages">
          <span aria-live="polite">
            {from + 1}–{from + visible.length} {tr('of')} {results.length}{' '}
            {tr((query ? 'matching ' : '') + (results.length === 1 ? 'song' : 'songs'))}
          </span>
          {pages > 1 && (
            <div role="group" aria-label={tr('Song pages')}>
              <button
                aria-label={tr('Previous page')}
                disabled={page === 0}
                onClick={() => goTo(page - 1)}
              >
                <ChevronLeft size={16} />
              </button>
              {Array.from({ length: pages }, (_, i) => (
                <button
                  key={i}
                  aria-current={page === i ? 'page' : undefined}
                  aria-label={tr('Song page ' + (i + 1))}
                  onClick={() => goTo(i)}
                >
                  {i + 1}
                </button>
              ))}
              <button
                aria-label={tr('Next page')}
                disabled={page === pages - 1}
                onClick={() => goTo(page + 1)}
              >
                <ChevronRight size={16} />
              </button>
            </div>
          )}
        </div>
      )}
      <div className="song-rows card">
        {visible.map(([title, indices]) => {
          const song = lessons[indices[0]]
          const rhythm = lessons[indices.find((i) => lessons[i].songPart === 'Chords')!]
          const names = [...new Set(rhythm.notes.map((n) => n.chord))].join(' · ')
          const color = colors[indices[0] % colors.length]
          return (
            <article key={title} className="song-row">
              <div className="song-details">
                <div className="song-art" style={{ color, backgroundColor: color + '14' }}>
                  {song.genre === 'Metal' ? <Guitar size={22} /> : <Music2 size={22} />}
                </div>
                <div>
                  <h3>{tr(title)}</h3>
                  {song.artist && (
                    <p>
                      {song.artist} · {tr(song.genre)}
                    </p>
                  )}
                  <p>
                    {song.bpm} {tr('BPM ·')} {tr(song.meter === 6 ? '6/8' : song.meter + '/4')}{' '}
                    <span>{names}</span>
                  </p>
                </div>
              </div>
              <div className="song-parts">
                {indices.map((i) => {
                  const part = lessons[i]
                  return (
                    <button
                      key={i}
                      onClick={() => select(i)}
                      aria-label={tr([title, part.songPart, part.level, part.bpm + ' BPM'].join(' · '))}
                      title={tr(part.goal)}
                    >
                      <span>
                        <b>{tr(part.songPart)}</b>
                        <small>
                          {tr(part.level)} · {formatTime(part.beats * part.secondsPerStep)}
                        </small>
                      </span>
                      {records[i] !== undefined ? (
                        <strong>{records[i]}%</strong>
                      ) : (
                        <ChevronRight size={16} />
                      )}
                    </button>
                  )
                })}
              </div>
            </article>
          )
        })}
        {!results.length && (
          <div className="empty-library" role="status">
            {tr('No matching songs.')}{' '}
            <button className="link" onClick={() => filterSongs('')}>
              {tr('Show all songs')}
            </button>
          </div>
        )}
      </div>
      {pages > 1 && (
        <div className="song-pages footer-pages">
          <button disabled={page === 0} onClick={() => goTo(page - 1)}>
            <ChevronLeft size={15} /> {tr('Previous')}
          </button>
          <span>
            {tr('Page')} {page + 1} {tr('of')} {pages}
          </span>
          <button disabled={page === pages - 1} onClick={() => goTo(page + 1)}>
            {tr('Next')} <ChevronRight size={15} />
          </button>
        </div>
      )}
    </section>
  )
}

export function Library({
  select,
  selected,
  records,
  open,
}: {
  selected: number
  select: (i: number) => void
  records: Record<number, number>
  open: () => void
}) {
  const tr = useText()

  const [filter, setFilter] = useState(lessons[selected].songPart ? 'Songs' : 'All')
  const [family, setFamily] = useState<(typeof families)[number]>('')
  const showShapes = filter === 'All' || filter === 'Chords'
  return (
    <div className="page library">
      <div className="page-head">
        <h1>{tr('Lessons')}</h1>
        <button className="outline" onClick={open}>
          <BookOpen />
          {tr('Getting started')}
        </button>
      </div>
      <p>
        {tr('Follow the path in order or choose any piece. Aim for 90% accuracy before speeding up.')}
      </p>
      <div className="filters">
        {['All', 'Single notes', 'Chords', 'Songs'].map((label) => (
          <button key={label} aria-pressed={filter === label} onClick={() => setFilter(label)}>
            {tr(label)}
          </button>
        ))}
      </div>
      {showShapes && (
        <section className="shape-picker card">
          <div className="section-head">
            <h2>{tr('Learn a chord')}</h2>
            <span>{tr('60 shapes')}</span>
          </div>
          <p>{tr('Choose a family and a chord. Check each string, then strum the full shape.')}</p>
          <div className="filters">
            {families.map((f) => (
              <button key={f} aria-pressed={family === f} onClick={() => setFamily(f)}>
                {tr(qualities[f][0].toUpperCase() + qualities[f].slice(1))}
              </button>
            ))}
          </div>
          <div className="shape-keys">
            {roots.map((root) => {
              const key = (root + family) as ShapeName
              const i = lessons.findIndex((s) => s.hold === key)
              return (
                <button key={key} onClick={() => select(i)}>
                  <b>{key}</b>
                  <small>
                    {tr(
                      records[i] !== undefined
                        ? records[i] + '%'
                        : chords[key].positions.some((p) => p.barre)
                          ? 'Barre'
                          : chords[key].tones.some((t) => !t.fret)
                            ? 'Open'
                            : 'Closed',
                    )}
                  </small>
                </button>
              )
            })}
          </div>
        </section>
      )}
      {filter !== 'Songs' && (
        <div className="lesson-list card">
          {lessons.map(
            (song, i) =>
              !song.songPart &&
              (!song.hold || song.hold === 'Em') &&
              (filter === 'All' || (filter === 'Chords') === !!(song.hold || song.notes[0].chord)) && (
                <button key={i} onClick={() => select(i)}>
                  <span className="lesson-number">{number(i + 1)}</span>
                  <span
                    className="tile"
                    style={{
                      background: colors[i % colors.length] + '18',
                      color: colors[i % colors.length],
                    }}
                  >
                    {i < 2 || song.hold || song.notes[0].chord ? <Guitar /> : <Music2 />}
                  </span>
                  <div>
                    <h3>{tr(song.title)}</h3>
                    <p>{tr(song.goal)}</p>
                  </div>
                  <div className="level">
                    <b>{tr(song.level)}</b>
                    <p>
                      {song.bpm} {tr('BPM ·')} {formatTime(song.beats * song.secondsPerStep)}
                    </p>
                  </div>
                  <div className="best">
                    {tr(records[i] !== undefined ? 'Best ' + records[i] + '%' : 'Unplayed')}
                  </div>
                  <ChevronRight />
                </button>
              ),
          )}
        </div>
      )}
      {(filter === 'All' || filter === 'Songs') && (
        <SongLibrary selected={selected} select={select} records={records} />
      )}
      <h2>{tr('Coming next')}</h2>
      <div className="future">
        {[
          ['Rhythm guitar', 'Upstrokes, syncopation and muted strums over a backing track.'],
          [
            'Moving up the neck',
            'Movable scales, chord inversions, fingerstyle and playing in new keys.',
          ],
          ['Lead guitar', 'Bends, slides, vibrato, ear training and improvising over a backing track.'],
        ].map(([label, text]) => (
          <div key={label} className="card">
            <h3>{tr(label)}</h3>
            <p>{tr(text)}</p>
          </div>
        ))}
      </div>
    </div>
  )
}

export function Instructions({
  song,
  close,
  playNote,
  playChord,
}: {
  playChord: (chord: Chord, slow?: boolean) => void
  song: Lesson
  close: () => void
  playNote: (midi: number, row: number) => void
}) {
  const tr = useText()

  const notes = song.notes.filter((n, i, all) => all.findIndex((x) => x.midi === n.midi) === i)
  const [selected, set] = useState(0)
  const n = notes[selected]
  const shapes = song.grips
    ? [...new Set(song.grips)]
    : song.hold
      ? [song.hold]
      : [...new Set(song.notes.flatMap((note) => (note.chord ? [note.chord] : [])))]
  const shape = shapes[selected]
  return (
    <>
      <p>{tr(song.goal)}</p>
      {shape ? (
        <div className="study">
          <div className="note-options">
            {shapes.map((chord, i) => (
              <button
                key={chord}
                aria-pressed={selected === i}
                onClick={() => {
                  set(i)
                  playChord(chord)
                }}
              >
                {chord}
              </button>
            ))}
          </div>
          <ChordGuide name={shape} />
          <div className="hear-shape">
            {song.hold === 'Em' && (
              <button className="link" onClick={() => playChord('A+D')}>
                {tr('Hear A+D')}
              </button>
            )}
            <button className="link" onClick={() => playChord(shape)}>
              <Volume2 size={16} />
              {tr('Hear strum')}
            </button>
            <button className="link" onClick={() => playChord(shape, true)}>
              {tr('String by string')}
            </button>
          </div>
          <p>
            {tr(
              song.groove === 'riff'
                ? 'Use short downstrokes on the three numbered strings. Skip the × strings. A 5 after a chord name means a power chord. The gold arrows mark accents.'
                : song.groove
                  ? '↓ Brush down from the bass. ↑ Brush up from high e. Accent the gold arrows. The mic checks the chord and timing, so follow the arrows to practice direction.'
                  : song.hold === 'Em'
                    ? 'Keep both fingers down. The small diagram shows finger numbers. The scrolling numbers are frets. A+D means play only those two strings together. Em means strum all six.'
                    : song.grips
                      ? 'Hold one shape per bar and pick only the highlighted string. Choose a chord above to hear it.'
                      : song.hold
                        ? 'Hold the shape throughout. Diagram numbers show fingers. Scrolling numbers show frets. Repeated finger numbers on the same fret mean a barre.'
                        : 'Strum once per vertical stack, from thick to thin. The mic checks the bass and chord tones, not each finger.',
            )}
          </p>
        </div>
      ) : (
        <div className="study">
          <div className="note-options">
            {notes.map((n, i) => (
              <button
                key={i}
                aria-pressed={selected === i}
                onClick={() => {
                  set(i)
                  playNote(n.midi, n.row)
                }}
              >
                {noteName(n.midi)}
              </button>
            ))}
          </div>
          <div className="guide">
            <Fretboard note={n} />
            <div className="finger-info">
              <b>{tr(fingers[n.fret])}</b>
              <p>
                {tr('String')} {n.row + 1} ({strings[n.row]}
                {tr(') · Fret')} {n.fret}
              </p>
              <button className="link" onClick={() => playNote(n.midi, n.row)}>
                <Volume2 size={16} /> {tr('Hear note')}
              </button>
            </div>
          </div>
        </div>
      )}
      <ol>
        {song.tips.map((t, i) => (
          <li key={i}>{tr(t)}</li>
        ))}
      </ol>
      <button className="action" onClick={close}>
        {tr('Back to practice')}
      </button>
    </>
  )
}

export function Tuner({
  reading,
  mic,
  listen,
  playNote,
}: {
  reading: Reading | null
  mic: boolean
  listen: () => void
  playNote: (midi: number, row: number) => void
}) {
  const tr = useText()

  const [manual, lock] = useState<number | null>(null)
  const target = manual ?? (reading ? nearestString(reading.midi) : 5)
  const midi = tuning[target]
  const cents = reading ? Math.round((reading.midi - midi) * 100) : 0
  const good = !!reading && Math.abs(cents) <= 5
  const label = !reading
    ? mic
      ? 'Pluck one string'
      : 'Microphone off'
    : good
      ? 'In tune'
      : Math.abs(cents) > 150
        ? 'Check string selection'
        : cents < 0
          ? 'Flat · Tune up'
          : 'Sharp · Tune down'
  return (
    <div className="page tuner">
      <div className="page-head">
        <h1>{tr('Guitar tuner')}</h1>
        <span>A4 = 440 Hz</span>
      </div>
      <p>{tr('Standard tuning · Pluck one open string at a time and let it ring.')}</p>
      <div className="card tuner-body">
        <div className="auto">
          <button className="outline" aria-pressed={manual === null} onClick={() => lock(null)}>
            {manual === null && <Check size={16} />}
            {tr('Auto detect')}
          </button>
        </div>
        <div className={'tune-note ' + (good ? 'good' : '')}>
          {tr(!reading && manual === null ? '—' : noteName(midi))}
        </div>
        <div className="reading">
          {tr(
            reading
              ? 'Heard ' +
                  noteName(reading.midi) +
                  ' · ' +
                  reading.frequency.toFixed(1) +
                  ' Hz · ' +
                  (cents > 0 ? '+' : '') +
                  cents +
                  ' cents'
              : 'Waiting for a note',
          )}
        </div>
        <div className="gauge">
          {Array.from({ length: 51 }, (_, i) => (
            <span key={i} className={i === 25 ? 'center' : i % 5 === 0 ? 'major' : ''} />
          ))}
          {reading && (
            <i
              style={{
                left: 50 + Math.max(-50, Math.min(50, cents)) + '%',
                background: good ? 'var(--mint)' : '#ffc274',
              }}
            />
          )}
        </div>
        <div className="scale">
          <span>−50</span>
          <span>0</span>
          <span>+50</span>
        </div>
        <h2 className={good ? 'good' : ''}>{tr(label)}</h2>
        {!mic && (
          <button className="action" onClick={listen}>
            <Mic size={18} />
            {tr('Enable microphone')}
          </button>
        )}
        <div className="targets">
          {[5, 4, 3, 2, 1, 0].map((i) => (
            <button
              key={i}
              aria-pressed={(!!reading || manual !== null) && target === i}
              onClick={() => lock(i)}
            >
              <small>
                {tr('String')} {i + 1}
              </small>
              <b>{noteName(tuning[i])}</b>
              <small>{hz(tuning[i]).toFixed(1)} Hz</small>
            </button>
          ))}
        </div>
        <button className="link" onClick={() => playNote(midi, target)}>
          <Ear size={17} />
          {tr('Play')} {noteName(midi)} {tr('reference')}
        </button>
      </div>
      <p>
        {tr(
          'Choose a string to lock its target pitch. Turn the tuning peg in small steps and pluck again. Stop if the string feels unusually tight. Use headphones for reference tones.',
        )}
      </p>
    </div>
  )
}
