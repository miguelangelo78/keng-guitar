import { OverlapDetector } from './overlap'
import { midiFromHz, noteAt, type Lesson, type Note, type Chord } from './music'

export type Reading = {
  frequency: number
  midi: number
  level: number
  attack: boolean
  onset: number
  quiet: boolean
}

// Listen below the scoring floor so softer attacks have time to develop.
const minPeak = 0.0022
const settleTime = 0.2

// YIN difference function with a cumulative mean, first periodic minimum
// and parabolic interpolation. Work at ~12 kHz after averaging samples.
export class Detector {
  private overlap = new OverlapDetector()
  private accepted = -Infinity
  private samples = new Float32Array(1024)
  private difference = new Float32Array(256)
  private baseline = 0
  private stableSince = 0
  private candidate = 0
  private matches = 0
  private peak = 0
  private rise = -Infinity
  private lastRise = -Infinity

  get pendingOnset() {
    const extra = this.overlap.pendingOnset
    if (Number.isFinite(this.rise)) return this.rise
    return extra !== null && extra - this.accepted > 0.12 ? extra : null
  }

  read(input: Float32Array, rate: number, time: number): Reading | null {
    const single = this.readSingle(input, rate, time)
    const fresh = this.overlap.read(input, rate, time)
    // Two notes an octave apart can look perfectly periodic at the old
    // lower pitch. Prefer a confirmed change over the mixed waveform.
    const event = fresh ?? (single?.attack ? single : null)
    if (event && event.onset - this.accepted > 0.12) {
      this.accepted = event.onset
      this.rise = -Infinity
      return event
    }
    if (single) single.attack = false
    return single
  }

  private readSingle(input: Float32Array, rate: number, time: number): Reading | null {
    const step = Math.max(1, Math.round(rate / 12000))
    const sr = rate / step
    const high = Math.ceil(sr / 65),
      low = Math.floor(sr / 900)
    const size = Math.min(this.samples.length, Math.floor(input.length / step), Math.round(sr * 0.055))
    if (size < 2 * high) return null
    const x = this.samples,
      d = this.difference
    let power = 0,
      earlierPower = 0
    const recent = Math.round(sr * 0.014)
    // Leave space between the windows so an onset between 30 Hz frames
    // doesn't get included in the estimate of the previous string level.
    const gap = Math.round(sr * 0.022)
    const before = Math.min(Math.round(sr * 0.022), size - recent - gap)
    for (let i = 0, k = input.length - size * step; i < size; i++) {
      let sum = 0
      for (let j = 0; j < step; j++) sum += input[k++]
      x[i] = sum / step
      if (i >= size - recent) power += x[i] ** 2
      else if (i < size - recent - gap && i >= size - recent - gap - before) earlierPower += x[i] ** 2
    }
    const level = Math.sqrt(power / recent)
    const earlier = Math.sqrt(earlierPower / before)
    // Compare two parts of the same audio buffer, independent of screen refresh.
    // A new pitch estimate alone (e.g. a harmonic of a ringing note) isn't a pluck.
    if (time - this.rise > settleTime) this.rise = -Infinity
    if (time - this.lastRise > 0.125 && level >= 0.0014 && level > 1.8 * earlier) {
      this.lastRise = this.rise = time
      this.baseline = earlier
      this.peak = level
      this.matches = 0
    }
    this.peak = Math.max(this.peak, level)
    if (level < 0.00085) {
      this.matches = 0
      return null
    }
    let total = 0
    let first = 0
    for (let lag = 1; lag <= high; lag++) {
      let diff = 0
      for (let i = 0; i < size - high; i++) diff += (x[i] - x[i + lag]) ** 2
      total += diff
      d[lag] = total ? (diff * lag) / total : 1
      if (
        !first &&
        lag > low + 1 &&
        d[lag - 1] < 0.18 &&
        d[lag - 1] <= d[lag] &&
        d[lag - 1] < d[lag - 2]
      ) {
        first = lag - 1
      }
      if (first && (d[first] < 0.015 || lag >= first * 2 + 3 || first * 2 > high)) break
    }
    if (!first) {
      this.matches = 0
      return null
    }

    // A mic that rolls off bass can make the second harmonic much louder
    // than the open string. Prefer the full period only if it fits the
    // waveform substantially better. Never infer an octave from the target.
    // Compare interpolated minima so a half-sample rounding error on a
    // high string doesn't make its double period look more accurate.
    function minimum(i: number) {
      const left = d[i - 1],
        mid = d[i],
        right = d[i + 1]
      return mid - (left - right) ** 2 / (8 * (left - 2 * mid + right))
    }
    let best = first
    if (d[first] >= 0.015 && first * 2 <= high) {
      for (let i = first * 2 - 2; i <= Math.min(first * 2 + 2, high - 1); i++) {
        if (
          d[i] < d[i - 1] &&
          d[i] <= d[i + 1] &&
          minimum(first) >= 0.015 &&
          minimum(i) < minimum(first) * 0.45
        )
          best = i
      }
    }
    const a = d[best - 1],
      b = d[best],
      c = d[best + 1]
    const period = best + (0.5 * (a - c)) / (a + c - 2 * b)
    const frequency = sr / period
    const midi = midiFromHz(frequency)
    if (!this.matches || Math.abs(midi - this.candidate) > 0.28) {
      this.candidate = midi
      this.matches = 1
      this.stableSince = time
      return null
    }
    this.matches++
    const age = time - this.rise
    const soft = this.peak < 0.005
    const quiet = this.peak < minPeak
    // Soft plucks need longer pitch agreement, and the initial rise must
    // still stand out from the noise immediately before it.
    const attack =
      !quiet &&
      age >= (this.baseline > 0.15 * this.peak ? 0.105 : 0.045) &&
      age <= settleTime &&
      time - this.stableSince >= (soft ? 0.04 : 0.024) &&
      b < (soft ? 0.085 : 0.105) &&
      level >= Math.max(0.00135, this.baseline * 1.2, this.peak * 0.14)
    const onset = this.rise
    if (attack) this.rise = -Infinity
    return { frequency, midi, level, attack, onset, quiet }
  }
}

export type Grade = 'hit' | 'wrong' | 'miss'
export type Marks = (Grade | undefined)[]
// Timing is a fraction of one beat on either side of the note. The same
// half-open interval drives the tab highlight and the scorer. At a shared
// midpoint only the later note is active, even if it has already scored.
export const timing = { min: 25, max: 50, step: 5, default: 45 }
export function noteWindow(notes: Note[], index: number, percent: number) {
  const center = notes[index].beat
  const previous = notes[index - 1]?.beat ?? -Infinity
  const next = notes[index + 1]?.beat ?? Infinity
  return {
    start: Math.max(center - percent / 100, (previous + center) / 2),
    end: Math.min(center + percent / 100, (next + center) / 2),
  }
}

// A window cannot start before the midpoint of the previous note. Only
// the next note can have started early, even at the most forgiving setting.
export function targetIndex(song: Lesson, beat: number, tolerance: number, loop: boolean) {
  const i = noteAt(song, beat)
  const next = song.notes[i + 1]
  if (next) return noteWindow(song.notes, i + 1, tolerance).start <= beat ? i + 1 : i
  if (loop && beat >= song.beats - Math.min(song.notes[i].length / 2, tolerance / 100))
    return song.notes.length
  return i
}

export function matchesTarget(target: Note, played: number | Chord) {
  return target.chord
    ? played === target.chord
    : typeof played === 'number' && Math.abs(played - target.midi) <= 0.4
}

export function judge(
  notes: Note[],
  marks: Marks,
  beat: number,
  percent: number,
  played?: number | Chord,
) {
  let candidate = -1
  for (let i = 0; i < notes.length; i++) {
    if (marks[i]) continue
    const window = noteWindow(notes, i, percent)
    if (beat < window.start) break
    if (beat >= window.end) marks[i] = 'miss'
    else if (played !== undefined) {
      candidate = i
      break
    }
  }
  if (candidate >= 0 && played !== undefined) {
    marks[candidate] = matchesTarget(notes[candidate], played) ? 'hit' : 'wrong'
  }
  return candidate
}

export function stats(marks: Marks) {
  let hits = 0,
    total = 0,
    streak = 0,
    best = 0,
    wrong = 0
  for (const grade of marks) {
    if (!grade) continue
    total++
    if (grade === 'hit') {
      hits++
      streak++
      best = Math.max(streak, best)
    } else {
      streak = 0
      if (grade === 'wrong') wrong++
    }
  }
  return {
    hits,
    total,
    streak,
    best,
    wrong,
    missed: total - hits - wrong,
    accuracy: total ? Math.round((100 * hits) / total) : 0,
  }
}

// Search recent speaker audio for a delayed copy of this attack. Normalizing
// removes the volume difference. Compare the waveform including its beginning,
// not the pitch, so an independently played note can still score.
export function matchesPlayback(input: Float32Array, output: Float32Array, rate: number) {
  const size = Math.min(input.length, Math.round(rate * 0.085))
  const stride = Math.max(1, Math.floor(rate / 12000))
  const start = input.length - size
  let energy = 0
  for (let i = 0; i < size; i += stride) energy += input[start + i] ** 2
  if (energy < 1e-8) return false
  const max = Math.min(output.length - size, Math.round(rate * 0.3))
  for (let delay = 0; delay <= max; delay += stride) {
    const j = output.length - size - delay
    let reference = 0,
      product = 0
    for (let i = 0; i < size; i += stride) {
      const y = output[j + i]
      reference += y * y
      product += input[start + i] * y
    }
    if (reference > 1e-8 && product * product > 0.965 ** 2 * energy * reference) return true
  }
  return false
}
