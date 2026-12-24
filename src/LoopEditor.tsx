import { useText } from './locale'
import { arrow } from './rhythm'
import { useState } from 'react'
import { Repeat2 } from 'lucide-react'
import { type Lesson, noteLabel, type Section, strings } from './music'
import { formatTime } from './TrackOverview'

export function LoopEditor({
  song,
  selfPaced,
  range,
  mic,
  stopOnPerfect,
  position,
  speed,
  apply,
  clear,
}: {
  song: Lesson
  selfPaced: boolean
  mic: boolean
  stopOnPerfect: boolean
  range: Section | null
  position: number
  speed: number
  apply: (section: Section, speed: number, stop: boolean) => void
  clear: () => void
}) {
  const tr = useText()

  const { notes } = song
  const max = notes.length - 1
  const cursor = Math.max(
    0,
    notes.findLastIndex((n) => n.beat <= position),
  )
  const [stop, onStop] = useState(stopOnPerfect)
  const [first, start] = useState(range?.first ?? cursor)
  const [last, end] = useState(range?.last ?? Math.min(max, cursor + 7))
  const [rate, setRate] = useState(range || selfPaced || song.songPart ? speed : Math.min(speed, 0.75))
  const [choosingEnd, selectEnd] = useState(false)
  const seconds = song.secondsPerStep / rate
  const length = notes[last].beat + notes[last].length - notes[first].beat
  function select(i: number) {
    if (choosingEnd && i >= first) {
      end(i)
      selectEnd(false)
    } else {
      start(i)
      end(i)
      selectEnd(true)
    }
  }
  function label(i: number) {
    const n = notes[i]
    return (
      i +
      1 +
      ' · ' +
      (n.stroke ? arrow(n.stroke) + ' ' : '') +
      noteLabel(n) +
      (n.chord ? '' : ' · ' + strings[n.row] + ' fret ' + n.fret)
    )
  }
  return (
    <>
      <p>
        {tr(song.title)} {tr('· Select the first and last')}{' '}
        {tr(song.hold ? 'steps' : notes[0].chord ? 'strums' : 'notes')} {tr('to repeat.')}
      </p>
      <div className="loop-choices">
        {[true, false].map((isStart) => (
          <label key={String(isStart)}>
            {tr(isStart ? 'A · Start' : 'B · End')}
            <select
              aria-label={tr(isStart ? 'Loop start' : 'Loop end')}
              value={isStart ? first : last}
              onChange={(e) => {
                const i = +e.target.value
                if (isStart) {
                  start(i)
                  end(Math.max(last, i))
                } else {
                  end(i)
                  start(Math.min(first, i))
                }
                selectEnd(false)
              }}
            >
              {notes.map((_, i) => (
                <option value={i} key={i}>
                  {tr(label(i))}
                </option>
              ))}
            </select>
          </label>
        ))}
      </div>
      <div className="event-grid">
        {notes.map((note, i) => (
          <button
            key={i}
            title={tr(label(i))}
            aria-label={tr(label(i))}
            aria-pressed={i >= first && i <= last}
            onClick={() => select(i)}
            className={i === first || i === last ? 'boundary' : ''}
          >
            <small>{i + 1}</small>
            {note.stroke && arrow(note.stroke)}
            {noteLabel(note)}
          </button>
        ))}
      </div>
      <div className="loop-hint">
        <span>
          {tr(
            choosingEnd
              ? 'Choose the last one'
              : last - first + 1 + (song.hold ? ' steps' : notes[0].chord ? ' strums' : ' notes'),
          )}{' '}
          {tr(!selfPaced && ' · ' + (length * seconds).toFixed(1) + 's')}
        </span>
        <button
          className="link"
          onClick={() => {
            start(0)
            end(max)
            selectEnd(false)
          }}
        >
          {tr('Whole song')}
        </button>
      </div>
      {selfPaced ? (
        <p>{tr('Play each highlighted target correctly to advance. The loop repeats at your pace.')}</p>
      ) : (
        <>
          <div className="loop-hint">
            <b>{tr('Playback speed')}</b>
            <span>{Math.round(song.bpm * rate)} BPM</span>
          </div>
          <div className="rates">
            {[0.5, 0.65, 0.75, 0.85, 1, 1.15, 1.25].map((v) => (
              <button key={v} aria-pressed={rate === v} onClick={() => setRate(v)}>
                {Math.round(v * 100)}%
              </button>
            ))}
          </div>
          <p>
            {tr('From')} {formatTime(notes[first].beat * seconds)} {tr('to')}{' '}
            {formatTime((notes[last].beat + notes[last].length) * seconds)}{' '}
            {tr('at this speed. The count-in runs once if enabled.')}
          </p>
        </>
      )}
      {mic && (
        <button className="choice" role="switch" aria-checked={stop} onClick={() => onStop(!stop)}>
          {tr('Stop after a perfect pass')}
          <span className="switch" />
        </button>
      )}
      <button className="action" onClick={() => apply({ first, last }, rate, mic && stop)}>
        <Repeat2 size={19} />
        {tr('Start loop')}
      </button>
      {range && (
        <button className="choice" onClick={clear}>
          {tr('Exit loop')}
        </button>
      )}
    </>
  )
}
