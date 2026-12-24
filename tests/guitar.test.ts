import test from 'node:test'
import assert from 'node:assert/strict'
import { Detector } from '../src/analysis'
import { renderClick, renderString, sampleRate } from '../src/guitar'
import { lessons, tuning } from '../src/music'

function rms(signal: Float32Array, from: number, to: number) {
  const data = signal.subarray(Math.round(from * sampleRate), Math.round(to * sampleRate))
  return Math.sqrt(data.reduce((sum, x) => sum + x * x, 0) / data.length)
}

test('open strings and lesson notes stay tuned, decay naturally and have headroom', () => {
  const notes = new Map<string, { midi: number; row: number; variation: number }>()
  for (const lesson of lessons) {
    lesson.notes.forEach(({ midi, row }, i) => {
      const variation = i % 3
      notes.set([midi, row, variation].join('/'), { midi, row, variation })
      notes.set([midi, row, 0].join('/'), { midi, row, variation: 0 })
    })
  }
  for (const [name, { midi, row, variation }] of notes) {
    const signal = renderString(midi, row, variation)
    const peak = signal.reduce((peak, x) => Math.max(peak, Math.abs(x)), 0)
    assert.ok(peak < 0.9, name + ' peak ' + peak)
    const initial = rms(signal, 0, 0.1)
    assert.ok(initial > 0.1 && initial < 0.24, name)
    assert.ok(rms(signal, 0, 0.012) > 0.03, name + ' late attack')
    assert.ok(rms(signal, 0.5, 0.6) < initial * 0.7, name + ' decay')
    assert.ok(rms(signal, 2.95, 3) < 0.005, name + ' tail')
    const detector = new Detector()
    for (const time of [0.16, 0.19, 0.28, 0.46, 0.8]) {
      const end = Math.round(time * sampleRate)
      const pitch = detector.read(signal.subarray(end - 4096, end), sampleRate, time)
      if (time > 0.16)
        assert.ok(pitch && Math.abs(pitch.midi - midi) < 0.05, name + ' pitch ' + pitch?.midi)
    }
  }
})
test('repeated plucks vary in timbre while remaining reproducible', () => {
  const a = renderString(tuning[3], 3, 0)
  const b = renderString(tuning[3], 3, 1)
  assert.deepEqual(a, renderString(tuning[3], 3, 0))
  assert.ok(
    rms(
      a.map((v, i) => v - b[i]),
      0,
      0.12,
    ) > 0.025,
  )
})
test('woodblock clicks decay quickly and cannot trigger a scored pluck', () => {
  for (const accent of [true, false]) {
    const click = renderClick(accent)
    assert.ok(rms(click, 0, 0.01) > 0.04)
    assert.ok(rms(click, 0.05, 0.065) < 0.002)
    const samples = new Float32Array(sampleRate)
    samples.set(click, 6000)
    const detector = new Detector()
    for (let end = 4096; end < 16000; end += 441) {
      assert.ok(!detector.read(samples.subarray(end - 4096, end), sampleRate, end / sampleRate)?.attack)
    }
  }
})

test('quiet low A and A-string fret 2 each score once across frame offsets', () => {
  for (const midi of [45, 47]) {
    for (const variation of [0, 1, 2]) {
      const wave = renderString(midi, 4, variation)
      for (const fps of [30, 60, 120]) {
        for (const offset of [0.001, 0.012, 0.021]) {
          const signal = new Float32Array(sampleRate * 0.65)
          let seed = 560
          const from = Math.floor(sampleRate * (0.2 + offset))
          for (let i = 0; i < signal.length; i++) {
            seed = (seed * 16807) % 2147483647
            signal[i] = (i < from ? 0 : wave[i - from] * 0.015) + 0.0005 * (seed / 1073741824 - 1)
          }
          const detector = new Detector()
          const notes = []
          for (let end = 4096; end < signal.length; end += sampleRate / fps) {
            const pitch = detector.read(signal.subarray(end - 4096, end), sampleRate, end / sampleRate)
            if (pitch?.attack) notes.push(Math.round(pitch.midi))
          }
          assert.deepEqual(notes, [midi])
        }
      }
    }
  }
})
