import assert from 'node:assert/strict'
import test from 'node:test'
import { Detector } from '../src/analysis'
import { hz, tuning } from '../src/music'
import { renderString, sampleRate, renderClick } from '../src/guitar'

function scan(samples: Float32Array, fps = 60, rate = sampleRate) {
  const detector = new Detector()
  const attacks = []
  const size = Math.ceil(rate * 0.09)
  for (let frame = Math.ceil((size * fps) / rate); (frame * rate) / fps < samples.length; frame++) {
    const end = Math.floor((frame * rate) / fps)
    const result = detector.read(samples.subarray(end - size, end), rate, end / rate)
    if (result?.attack)
      attacks.push({ note: Math.round(result.midi), onset: result.onset, pitch: result.midi })
  }
  return attacks
}

function mix(buffer: Float32Array, wave: Float32Array, time: number, gain: number) {
  const offset = Math.round(time * sampleRate)
  for (let j = 0; j < wave.length && j + offset < buffer.length; j++)
    buffer[j + offset] += gain * wave[j]
}

function noise(rate: number, duration: number) {
  let seed = 721
  return Float32Array.from({ length: Math.round(rate * duration) }, (_, i) => {
    seed = (seed * 16807) % 2147483647
    return 0.0015 * (seed / 1073741824 - 1) + 0.003 * Math.sin((2 * Math.PI * 60 * i) / rate)
  })
}

test('an open-string arpeggio scores the fresh strings over earlier, louder notes', () => {
  const sequence = [40, 55, 59, 64, 59, 55]
  const mixdown = noise(sampleRate, 2.6)
  sequence.forEach((midi, i) =>
    mix(
      mixdown,
      renderString(midi, tuning.indexOf(midi), i % 3),
      0.24 + i * 0.23,
      [0.62, 0.25, 0.29, 0.28, 0.3, 0.32][i],
    ),
  )
  for (const fps of [30, 60, 120]) {
    const hits = scan(mixdown, fps)
    assert.deepEqual(
      hits.map((a) => a.note),
      sequence,
      JSON.stringify({ fps, hits }),
    )
    hits.forEach((a, i) => {
      assert.ok(Math.abs(a.pitch - sequence[i]) < 0.4)
      assert.ok(Math.abs(a.onset - (0.24 + i * 0.23)) < 0.055)
    })
  }
})

test('quieter plucks on all six strings survive overlap with loud bass and steady noise', () => {
  const notes = [40, 45, 50, 55, 59, 64]
  for (const rate of [44100, 48000, 96000]) {
    const buffer = noise(rate, 2.2)
    notes.forEach((midi, i) => {
      for (let n = Math.ceil((0.24 + i * 0.2) * rate); n < buffer.length; n++) {
        const t = n / rate - (0.24 + i * 0.2),
          a = 2 * Math.PI * hz(midi) * t
        buffer[n] +=
          (i === 0 ? 0.12 : 0.04) *
          Math.exp(-1.25 * t) *
          (Math.sin(a) + 0.37 * Math.sin(a * 2) + 0.19 * Math.sin(a * 3))
      }
    })
    const hits = scan(buffer, 60, rate)
    assert.deepEqual(
      hits.map((a) => a.note),
      notes,
      JSON.stringify({ rate, hits }),
    )
  }
})

test('ringing strings plus unpitched bumps and short clicks do not advance on their own', () => {
  const buffer = noise(sampleRate, 2.5)
  mix(buffer, renderString(40, 5), 0.2, 0.57)
  mix(buffer, renderClick(true), 0.5, 0.6)
  mix(buffer, renderClick(false), 0.84, 0.6)
  let seed = 7
  mix(
    buffer,
    Float32Array.from({ length: 4800 }, () => {
      seed = (seed * 16807) % 2147483647
      return seed / 1073741824 - 1
    }),
    1.21,
    0.09,
  )
  const hits = scan(buffer)
  assert.deepEqual(
    hits.map((a) => a.note),
    [40],
    JSON.stringify(hits),
  )
})

test('a new higher octave can be picked over the lower one without retriggering it', () => {
  const sequence = [40, 52, 55, 59, 55, 52]
  const signal = new Float32Array(sampleRate * 2)
  sequence.forEach((midi, i) => {
    const row = tuning.findIndex((open) => open <= midi)
    mix(signal, renderString(midi, row, i % 3), 0.2 + i * 0.185, 0.26)
  })
  const hits = scan(signal)
  assert.deepEqual(
    hits.map((hit) => hit.note),
    sequence,
    JSON.stringify(hits),
  )
})

test('each pair of different open strings scores once in either order', () => {
  const bank = tuning.map((midi, row) => renderString(midi, row))
  for (const gap of [0.22, 0.44]) {
    for (const [i, first] of bank.entries()) {
      for (const [j, second] of bank.entries()) {
        if (i === j) continue
        const samples = new Float32Array(sampleRate * 1.9)
        mix(samples, first, 0.2, 0.4)
        mix(samples, second, 0.2 + gap, 0.27)
        const hits = scan(samples)
        assert.deepEqual(
          hits.map((hit) => hit.note),
          [tuning[i], tuning[j]],
          JSON.stringify({ gap, i, j, hits }),
        )
        assert.ok(hits.every((hit, k) => Math.abs(hit.pitch - tuning[k === 0 ? i : j]) <= 0.4))
      }
    }
  }
})
