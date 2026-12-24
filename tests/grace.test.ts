import assert from 'node:assert/strict'
import test from 'node:test'
import { StrumDetector, chordGrace } from '../src/chordDetection'
import { chords, hz, type Chord } from '../src/music'

function strokes(
  notes: { midi: number; delay: number }[],
  grace = chordGrace.default,
  fps = 60,
  spacing = Infinity,
) {
  const detector = new StrumDetector()
  const rate = 48000
  const audio = new Float32Array(rate * 2)
  for (const { midi, delay } of notes) {
    const start = Math.round(rate * (0.3 + delay))
    for (let i = start; i < audio.length; i++) {
      const t = (i - start) / rate
      audio[i] += 0.055 * Math.exp(-3 * t) * Math.sin(2 * Math.PI * hz(midi) * t)
    }
  }
  const events = []
  for (let frame = Math.ceil(fps * 0.2); frame < fps * 2; frame++) {
    const end = Math.round((rate * frame) / fps)
    const event = detector.read(audio.subarray(end - rate * 0.2, end), rate, frame / fps, grace, spacing)
    if (event) events.push({ ...event, confirmed: frame / fps })
  }
  return events
}

function strum(shape: Chord, duration: number, offset = 0) {
  const { tones } = chords[shape]
  return tones.map(({ midi }, i) => ({ midi, delay: offset + (i * duration) / (tones.length - 1) }))
}

test('slow strums score once and retain their first-string time', () => {
  for (const fps of [30, 60, 120]) {
    for (const key of Object.keys(chords) as Chord[]) {
      for (const grace of [100, 300, 450]) {
        const events = strokes(strum(key, grace / 1000), grace, fps)
        assert.deepEqual(
          events.map((e) => e.chord),
          [key],
          JSON.stringify({ key, grace, fps, events }),
        )
        assert.ok(Math.abs(events[0].onset - 0.3) < 0.04)
      }
    }
  }
})

test('grace allows a delayed second string without accepting one string alone', () => {
  const pair = strum('A+D', 0.26)
  assert.deepEqual(
    strokes(pair).map((e) => e.chord),
    ['A+D'],
  )
  assert.ok(strokes(pair, 100).every((e) => !e.chord))
  assert.deepEqual(
    strokes(pair.slice(0, 1)).map((e) => e.chord),
    [null],
  )
  assert.deepEqual(strokes([]), [])
})

test('fast strums still respond promptly and each fresh stroke scores separately', () => {
  const events = strokes([...strum('Em', 0.06), ...strum('Em', 0.06, 0.6), ...strum('Am', 0.06, 1.2)])
  assert.deepEqual(
    events.map((e) => e.chord),
    ['Em', 'Em', 'Am'],
  )
  assert.ok(events[0].confirmed - events[0].onset < 0.23)
})

test('fast down and up strums register separately at playing speed', () => {
  for (const spacing of [0.25, 0.3, 0.4, 0.5]) {
    const sequence = [
      ...strum('G', 0.045),
      ...strum('G', 0.04, spacing).map((n, i) => ({ ...n, delay: spacing + (5 - i) * 0.008 })),
      ...strum('C', 0.05, 2 * spacing),
    ]
    const events = strokes(sequence, 300, 60, spacing)
    assert.deepEqual(
      events.map((e) => e.chord),
      ['G', 'G', 'C'],
      JSON.stringify({ spacing, events }),
    )
  }
})
