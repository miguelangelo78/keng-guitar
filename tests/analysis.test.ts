import test from 'node:test'
import assert from 'node:assert/strict'
import {
  Detector,
  judge,
  targetIndex,
  noteWindow,
  timing,
  matchesPlayback,
  stats,
  type Marks,
} from '../src/analysis'
import { hz, lessons, tuning, nearestString } from '../src/music'

function waveform(midi: number, rate: number, noise = 0.003, amplitude = 0.18) {
  let seed = 1
  return Float32Array.from({ length: 4096 }, (_, i) => {
    seed = (seed * 16807) % 2147483647
    const t = i / rate,
      phase = 2 * Math.PI * hz(midi) * t
    return (
      amplitude *
        Math.exp(-2 * t) *
        (0.64 * Math.sin(phase) +
          Math.sin(phase * 2) +
          0.3 * Math.sin(phase * 3) +
          0.19 * Math.sin(phase * 5)) +
      noise * (seed / 1073741824 - 1)
    )
  })
}

test('measures standard tuning and fretted notes with a strong second harmonic and noise', () => {
  for (const rate of [44100, 48000, 96000]) {
    for (const midi of [...tuning, 41, 48, 54, 66, 72, 76]) {
      for (const offset of [0, 0.31, -0.33]) {
        const detector = new Detector()
        const buffer = waveform(midi + offset, rate)
        detector.read(buffer, rate, 0)
        const result = detector.read(buffer, rate, 0.02)
        assert.ok(result)
        assert.ok(
          Math.abs(result.midi - midi - offset) < 0.035,
          JSON.stringify({ rate, midi, offset, result }),
        )
        if (tuning.includes(midi)) assert.equal(nearestString(result.midi), tuning.indexOf(midi))
      }
    }
  }
})
test('silence, quiet room and unpitched noise do not register', () => {
  const detector = new Detector()
  for (const level of [0, 0.0002, 0.15]) {
    const input = waveform(0, 48000, level, 0)
    for (let i = 0; i < 30; i++) assert.equal(detector.read(input, 48000, i / 60), null)
  }
})
// Feed consecutive mic buffers rather than repeating a stationary snapshot.
// Include varying offsets between plucks and the browser animation frames.
function playSignal(signal: (t: number) => number, fps = 60, rate = 48000) {
  const detector = new Detector()
  const attacks = []
  const buffer = Float32Array.from({ length: rate * 2 }, (_, i) => signal(i / rate))
  for (let frame = 0; frame < fps * 2; frame++) {
    const end = Math.floor((rate * frame) / fps)
    if (end < 4096) continue
    const pitch = detector.read(buffer.subarray(end - 4096, end), rate, frame / fps)
    if (pitch?.attack) attacks.push(pitch)
  }
  return attacks
}

function pluck(midi: number, t: number) {
  if (t < 0) return 0
  const phase = hz(midi) * 2 * Math.PI * t
  return (
    0.12 *
    Math.exp(-4 * t) *
    Math.min(1, t / 0.004) *
    (Math.sin(phase) + 0.45 * Math.sin(2 * phase) + 0.25 * Math.sin(3 * phase))
  )
}

test('fresh plucks score once, including repeated pitches on a ringing string', () => {
  for (const fps of [30, 60, 120]) {
    for (const rate of [44100, 48000]) {
      const attacks = playSignal(
        (t) => pluck(40, t - 0.207) + pluck(40, t - 0.712) + pluck(42, t - 1.24),
        fps,
        rate,
      )
      assert.deepEqual(
        attacks.map((a) => Math.round(a.midi)),
        [40, 40, 42],
        JSON.stringify({ fps, rate, attacks }),
      )
      assert.ok(Math.abs(attacks[0].onset - 0.207) < 0.04)
    }
  }
})
test('a steady background tone, pitch drift, quiet bleed and short ticks cannot earn points', () => {
  const sine = (t: number) => Math.sin(2 * Math.PI * hz(52) * t)
  assert.equal(playSignal((t) => 0.04 * sine(t)).length, 0)
  assert.equal(playSignal((t) => 0.04 * sine(t + 0.04 * t * t)).length, 0)
  assert.equal(playSignal((t) => pluck(52, t - 0.4) * 0.02).length, 0)
  assert.equal(playSignal((t) => (t % 0.4 < 0.025 ? 0.12 * sine(t) : 0)).length, 0)
})
test('a delayed speaker copy is rejected but a different performance of the same pitch passes', () => {
  const rate = 48000,
    delay = 4321
  const mix = Float32Array.from({ length: 32768 }, (_, i) => pluck(52, (i - 24800) / rate))
  const echo = mix.slice(-4096 - delay, -delay).map((y) => y * 0.15)
  assert.ok(matchesPlayback(echo, mix, rate))
  assert.ok(!matchesPlayback(waveform(52, rate), mix, rate))
})
test('timing and pitch are both required, with no double counting', () => {
  const { notes } = lessons[2]
  const marks: Marks = []
  assert.equal(judge(notes, marks, -0.6, timing.default, 52), -1)
  assert.equal(judge(notes, marks, -0.15, timing.default, 52.3), 0)
  assert.equal(judge(notes, marks, 0.05, timing.default, 52), -1)
  assert.equal(judge(notes, marks, 1, timing.default, 64), 1)
  judge(notes, marks, 3.1, timing.default, 55)
  assert.deepEqual(marks, ['hit', 'wrong', 'miss', 'hit'])
  assert.deepEqual(stats(marks), {
    hits: 2,
    total: 4,
    streak: 1,
    best: 1,
    wrong: 1,
    missed: 1,
    accuracy: 50,
  })
})
test('all written notes are reachable, and every lesson can earn a perfect score', () => {
  for (const { notes, beats } of lessons) {
    const marks: Marks = []
    for (const n of notes) {
      assert.ok(n.fret >= 0 && n.fret <= 8 && n.row >= 0 && n.row < 6 && n.length > 0)
      judge(notes, marks, n.beat, timing.default, n.chord ?? n.midi)
    }
    judge(notes, marks, beats, timing.default)
    assert.equal(stats(marks).best, notes.length)
  }
})
test('extra attacks do not bleed into adjacent eighth notes', () => {
  const { notes } = lessons[4]
  const i = notes.findIndex((n) => n.length === 0.5)
  const marks: Marks = []
  assert.equal(judge(notes, marks, notes[i].beat, timing.default, notes[i].midi), i)
  assert.equal(judge(notes, marks, notes[i].beat + 0.19, timing.default, notes[i].midi), -1)
  assert.equal(judge(notes, marks, notes[i].beat + 0.48, timing.default, notes[i + 1].midi), i + 1)
})
test('timing slider gives equal room early and late without changing pitch acceptance', () => {
  const { notes } = lessons[2]
  for (const offset of [-0.4, 0.4]) {
    assert.equal(judge(notes, [], 1 + offset, timing.default, 52), 1)
    assert.equal(judge(notes, [], 1 + offset, timing.min, 52), -1)
    const wrong: Marks = []
    judge(notes, wrong, 1 + offset, timing.max, 53)
    assert.equal(wrong[1], 'wrong')
  }
})
test('the full number fits in every highlight, and only the highlighted note can score', () => {
  for (const { notes } of lessons) {
    for (let p = timing.min; p <= timing.max; p += timing.step) {
      notes.forEach((note, i) => {
        const w = noteWindow(notes, i, p)
        assert.ok((note.beat - w.start) * 80 >= 19)
        assert.ok((w.end - note.beat) * 80 >= 19)
        for (const beat of [w.start, note.beat, w.end - 0.0001]) {
          const marks: Marks = []
          assert.equal(judge(notes, marks, beat, p, note.midi), i)
          assert.equal(judge(notes, marks, beat, p, note.midi), -1)
        }
        assert.notEqual(judge(notes, [], w.end, p, note.midi), i)
        if (i > 0) assert.ok(w.start >= noteWindow(notes, i - 1, p).end)
      })
    }
  }
})

test('a bass-light mic still distinguishes A2 and B2 from true higher octaves', () => {
  for (const midi of [45, 47, 57, 59]) {
    const attacks = playSignal((t) => {
      const age = t - 0.225
      const p = 2 * Math.PI * hz(midi) * age
      return age < 0
        ? 0
        : 0.03 * Math.exp(-2 * age) * (0.18 * Math.sin(p) + Math.sin(2 * p) + 0.1 * Math.sin(3 * p))
    })
    assert.deepEqual(
      attacks.map((a) => Math.round(a.midi)),
      [midi],
    )
  }
})

test('the scrolling guide selects the same target as the scoring windows', () => {
  for (const song of lessons) {
    for (const [i, note] of song.notes.entries()) {
      const tolerance = (note.chord ? song.stepsPerPulse : 1) * 45
      const { start } = noteWindow(song.notes, i, tolerance)
      assert.equal(targetIndex(song, start, tolerance, false), i)
      assert.equal(targetIndex(song, start - 0.00001, tolerance, false), Math.max(0, i - 1))
      assert.equal(targetIndex(song, note.beat, tolerance, false), i)
    }
    assert.equal(targetIndex(song, song.beats, 45, true), song.notes.length)
    assert.equal(targetIndex(song, song.beats, 45, false), song.notes.length - 1)
  }
})
