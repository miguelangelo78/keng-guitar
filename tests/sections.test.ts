import assert from 'node:assert/strict'
import test from 'node:test'
import { judge, type Marks } from '../src/analysis'
import { recognizeChord, StrumDetector } from '../src/chordDetection'
import { renderString, sampleRate } from '../src/guitar'
import { chords, hz, lessons, sectionOf, tuning } from '../src/music'

test('A–B sections include the final duration, preserve half beats, and leave source intact', () => {
  const song = lessons[2]
  const cut = sectionOf(song, { first: 12, last: 13 })
  assert.deepEqual(
    cut.notes.map((n) => [n.beat, n.length]),
    [
      [0, 1.5],
      [1.5, 0.5],
    ],
  )
  assert.equal(cut.beats, 2)
  assert.equal(song.notes[12].beat, 12)
  assert.equal(sectionOf(song, { first: 13, last: 13 }).beats, 0.5)
  assert.throws(() => sectionOf(song, { first: 10, last: 9 }))
  assert.throws(() => sectionOf(song, { first: 0, last: song.notes.length }))
})

test('recognizes simultaneous A+D, staggered strums and isolated test tones', () => {
  for (const [key, shape] of Object.entries(chords)) {
    for (const variation of [0, 1, 2]) {
      const frame = new Float32Array(Math.floor(0.24 * sampleRate))
      shape.tones.forEach(({ midi, row }, i) => {
        const pluck = renderString(midi, row, variation)
        const gap = key === 'A+D' ? 0 : 0.013
        const offset = Math.floor((0.01 + gap * i) * sampleRate)
        for (let j = offset; j < frame.length; j++) frame[j] += 0.33 * pluck[j - offset]
      })
      assert.ok(frame.every((v) => Math.abs(v) < 1))
      assert.equal(recognizeChord(frame, sampleRate), key)
    }
    for (const rate of [44100, 48000]) {
      const detector = new StrumDetector()
      const audio = Float32Array.from({ length: rate }, (_, i) =>
        shape.tones.reduce((v, n, j) => {
          const t = i / rate - 0.3 - j * 0.012
          return t < 0 ? v : v + 0.037 * Math.exp(-3 * t) * Math.sin(2 * Math.PI * hz(n.midi) * t)
        }, 0),
      )
      const events = []
      for (let end = rate * 0.2; end < rate; end += rate / 60) {
        const hit = detector.read(audio.subarray(end - rate * 0.2, end), rate, end / rate)
        if (hit) events.push(hit.chord)
      }
      assert.deepEqual(events, [key])
    }
  }
})

test('a single vibrating string, silence or the wrong shape cannot score a chord', () => {
  for (const [row, midi] of tuning.entries()) {
    const wave = renderString(midi, row)
    assert.equal(recognizeChord(wave.slice(0, 10000), sampleRate), null)
  }
  assert.equal(recognizeChord(new Float32Array(10000), sampleRate), null)
  const em = lessons.find((s) => s.title === 'Strum Em')!
  const marks: Marks = []
  judge(em.notes, marks, 0, 45, 40)
  judge(em.notes, marks, 4, 45, 'Am')
  judge(em.notes, marks, 8, 45, 'Em')
  assert.deepEqual(marks, ['wrong', 'wrong', 'hit'])
})

test('the Em lesson requires both fretted notes and finishes with full strums', () => {
  const song = lessons.find((s) => s.title === 'Build an Em chord')!
  const { notes } = song
  assert.deepEqual(
    notes.map((n) => n.chord ?? n.midi),
    [47, 52, 'A+D', 'A+D', 40, 47, 52, 55, 59, 64, 'Em', 'Em'],
  )
  for (const tone of chords['A+D'].tones) {
    const wave = renderString(tone.midi, tone.row)
    assert.equal(recognizeChord(wave.slice(0, 10000), sampleRate), null)
  }
  const section = sectionOf(song, { first: 2, last: 3 })
  const marks: Marks = []
  judge(section.notes, marks, 0, 45, 47)
  judge(section.notes, marks, 2, 45, 'A+D')
  assert.deepEqual(marks, ['wrong', 'hit'])
})
