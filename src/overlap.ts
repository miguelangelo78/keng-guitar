import { midiFromHz } from './music'
import type { Reading } from './analysis'

// Short, overlapping Hann windows. Decimate to about 5 kHz, then zero-pad
// before the FFT so peaks can be interpolated between semitones on low E.
const size = 1024
const bins = size / 2
// A spectral rise becomes visible partway through the 80 ms window.
// Backdate it so the judge uses the pluck time even on a slow display.
const windowDelay = 0.033
const cos = Float64Array.from({ length: bins }, (_, i) => Math.cos((2 * Math.PI * i) / size))
const sin = Float64Array.from({ length: bins }, (_, i) => Math.sin((2 * Math.PI * i) / size))
const reverse = Uint16Array.from({ length: size }, (_, i) => {
  let r = 0
  for (let j = 1; j < size; j *= 2, i >>= 1) r = 2 * r + (i & 1)
  return r
})

class Spectrum {
  private real = new Float32Array(size)
  private imag = new Float32Array(size)
  private window = new Float32Array(0)
  measure(input: Float32Array, rate: number, out: Float32Array) {
    const step = Math.max(1, Math.round(rate / 5000))
    const count = Math.min(Math.round((0.08 * rate) / step), Math.floor(input.length / step))
    if (this.window.length !== count)
      this.window = Float32Array.from(
        { length: count },
        (_, i) => (2 - 2 * Math.cos((2 * Math.PI * i) / count)) / count,
      )
    const re = this.real,
      im = this.imag
    re.fill(0)
    im.fill(0)
    for (let i = 0, k = input.length - count * step; i < count; i++) {
      let sum = 0
      for (let j = 0; j < step; j++) sum += input[k++]
      re[reverse[i]] = (sum / step) * this.window[i]
    }
    for (let half = 1; half < size; half *= 2) {
      const stride = bins / half
      for (let base = 0; base < size; base += 2 * half) {
        for (let i = base, k = 0; i < base + half; i++, k += stride) {
          const j = i + half
          const a = re[j] * cos[k] + im[j] * sin[k],
            b = im[j] * cos[k] - re[j] * sin[k]
          re[j] = re[i] - a
          im[j] = im[i] - b
          re[i] += a
          im[i] += b
        }
      }
    }
    for (let i = 0; i < bins; i++) out[i] = Math.sqrt(re[i] ** 2 + im[i] ** 2)
    return rate / step / size
  }
}

// Each peak retains both its total amplitude and how much is new.
type Peak = { frequency: number; gain: number; level: number }
export class OverlapDetector {
  private residual = new Float32Array(bins)
  private fft = new Spectrum()
  private history = Array.from({ length: 20 }, () => ({ at: -Infinity, levels: new Float32Array(bins) }))
  private cursor = 0
  private candidate = 0
  private since = 0
  private last = -Infinity
  private voiced = false
  private startLevel = 0

  get pendingOnset() {
    return this.voiced ? this.since - windowDelay : null
  }

  read(input: Float32Array, rate: number, now: number): Reading | null {
    if (now - this.last < 0.007) return null
    if (now - this.last > 0.08) this.voiced = false
    this.last = now
    const frame = this.history[this.cursor]
    this.cursor = (this.cursor + 1) % this.history.length
    const levels = frame.levels
    const resolution = this.fft.measure(input, rate, levels)
    frame.at = now
    // Use wall-clock age, not a number of display frames. A held note and
    // its harmonics are present in both windows, even if they dominate RMS.
    let previous: typeof frame | undefined
    for (const f of this.history) {
      if (now - f.at >= 0.084 && now - f.at < 0.125 && (!previous || f.at > previous.at)) previous = f
    }
    const pitch = previous && this.newPitch(levels, previous.levels, resolution)
    if (!pitch) {
      this.voiced = false
      return null
    }
    const midi = midiFromHz(pitch.frequency)
    if (!this.voiced || Math.abs(midi - this.candidate) > 0.45) {
      this.candidate = midi
      this.since = now
      this.startLevel = pitch.level
      this.voiced = true
      return null
    }
    if (now - this.since < 0.028 || pitch.level < 0.58 * this.startLevel) return null
    return {
      frequency: pitch.frequency,
      midi,
      level: pitch.level,
      attack: true,
      onset: this.since - windowDelay,
      quiet: false,
    }
  }

  private newPitch(current: Float32Array, before: Float32Array, bin: number) {
    let old = 0,
      loud = 0,
      sum = 0
    const low = Math.ceil(76 / bin),
      high = Math.min(bins - 2, Math.floor(2090 / bin))
    for (let i = low; i <= high; i++) {
      old = Math.max(old, before[i])
      loud = Math.max(loud, current[i])
      sum += current[i]
    }
    // Only supplement the single-pitch path when sound is already present.
    if (old < 0.002 || loud < 0.003) return null
    // Use both the strongest tone and the broadband noise floor.
    const floor = Math.max(0.003, loud * 0.075, (2.8 * sum) / (high - low))
    // Subtract before locating peaks. A quiet A2 may only form a shoulder
    // on the low E until the old string's spectral skirt is removed.
    const residual = this.residual
    for (let i = low - 1; i <= high + 1; i++) residual[i] = Math.max(0, current[i] - 1.28 * before[i])
    const peaks: Peak[] = []
    for (let i = low; i <= high; i++) {
      const left = residual[i - 1],
        gain = residual[i],
        right = residual[i + 1]
      if (gain < floor * 0.48 || gain <= left || gain < right) continue
      const frequency = bin * (i + (0.5 * (left - right)) / (left - 2 * gain + right))
      peaks.push({ frequency, gain, level: current[i] })
    }
    // Group increases into harmonic series. If an old string masks the
    // fundamental, require a second and an independent odd harmonic to reconstruct it.
    let best: Peak | undefined,
      score = 0
    for (const root of peaks) {
      for (const divisor of [1, 2]) {
        const f = root.frequency / divisor
        if (f < 77 || f > 865) continue
        let energy = 0,
          weighted = 0,
          harmonics = 0,
          weight = 0,
          odd = false
        for (const p of peaks) {
          const n = Math.round(p.frequency / f)
          if (
            n < divisor ||
            n > 9 ||
            Math.abs(p.frequency - f * n) > Math.max(5.5 * n, p.frequency * 0.016)
          )
            continue
          energy += p.gain * (n === 1 ? 1 : 0.84)
          harmonics++
          if (n === 3 || (n % 2 === 1 && p.gain >= root.gain * 0.3)) odd = true
          const w = n <= 4 ? n * n * p.gain : p.gain
          weighted += (w * p.frequency) / n
          weight += w
        }
        const base = Math.round(f / bin)
        if (
          divisor === 2 &&
          (!odd || Math.max(current[base], before[base] - current[base]) < floor * 0.65)
        )
          continue
        if (divisor === 2) energy += root.gain * 0.14
        if (
          harmonics === 1 &&
          (root.gain < Math.max(loud * 0.19, floor * 1.6) ||
            current[base] < Math.max(current[base - 2], current[base + 2]))
        )
          continue
        if (energy > score) {
          best = { ...root, frequency: weighted / weight }
          score = energy
        }
      }
    }
    return best
  }
}
