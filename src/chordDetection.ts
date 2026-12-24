import { chords, hz, type Chord } from './music'
import { powerChords } from './chords'

// Measure the low fundamentals of an open guitar voicing, including the
// neighbouring semitones. Evaluate only after a strum, once the top strings
// have had time to sound. A Hann window reduces leakage between pitches.
function spectrum(input: Float32Array, rate: number) {
  const step = Math.max(1, Math.floor(rate / 4000))
  const count = Math.floor(Math.min(input.length, rate * 0.18) / step)
  const x = new Float32Array(count)
  for (let i = 0; i < count; i++) {
    let sum = 0
    for (let j = 0; j < step; j++) sum += input[input.length - (count - i) * step + j]
    x[i] = (sum / step) * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (count - 1)))
  }
  const levels = new Float32Array(75)
  for (let midi = 39; midi < 74; midi++) {
    const a = 2 * Math.cos((2 * Math.PI * hz(midi) * step) / rate)
    let u = 0,
      v = 0
    for (const sample of x) {
      const s = sample + a * u - v
      v = u
      u = s
    }
    levels[midi] = (Math.sqrt(Math.max(0, u * u + v * v - a * u * v)) * 4) / count
  }
  return levels
}

const voicings = (Object.keys(chords) as Chord[])
  .filter((key) => key !== 'A+D' && !Object.prototype.hasOwnProperty.call(powerChords, key))
  .map((key) => {
    const { tones } = chords[key]
    return { key, tones, classes: new Set(tones.map((t) => t.midi % 12)).size }
  })

export function recognizeChord(input: Float32Array, rate: number, before?: Float32Array): Chord | null {
  const levels = spectrum(input, rate)
  const peak = Math.max(...levels.subarray(39, 73))
  if (peak < 0.0025) return null
  // A single string can produce a strong octave or fifth. Require the
  // actual bass and distinct spectral evidence for each pitch class.
  const peaks = levels.map((v, i) =>
    i <= 72 && v >= peak * 0.105 && v > (before?.[i] ?? 0) && v > levels[i - 1] && v > levels[i + 1]
      ? v
      : 0,
  )
  // The two fretted strings in Em produce B2 and E3. Both fundamentals
  // must ring in the same window. Their octave harmonics are allowed, but
  // the open low E and G indicate a full strum instead.
  const pair = chords['A+D'].tones
  const total = peaks.reduce((sum, v) => sum + v, 0)
  if (!peaks[40] && !peaks[55] && pair.every((t) => peaks[t.midi] > peak * 0.16)) {
    const strength = pair.reduce((sum, t) => sum + peaks[t.midi] + peaks[t.midi + 12], 0)
    if (strength > total * 0.55) return 'A+D'
  }
  const bass = peaks.findIndex((v) => v > 0)
  // Higher frets are far enough apart to resolve adjacent fundamentals.
  // A loud octave harmonic can otherwise hide the major seventh next to it.
  for (let i = 51; i <= 72; i++) {
    if (levels[i] > Math.max(peak * 0.2, before?.[i] ?? 0, levels[i - 1] * 0.45, levels[i + 1] * 0.45))
      peaks[i] = levels[i]
  }
  const candidates: (readonly [Chord, number])[] = []
  for (const { key, tones, classes } of voicings) {
    if (tones[0].midi !== bass) continue
    const found = new Set<number>()
    let strength = 0
    for (const { midi } of tones) {
      if (peaks[midi]) {
        found.add(midi % 12)
        strength += peaks[midi]
      }
    }
    // A seventh can spread energy over more overtones. When all four
    // classes are present, keep it ahead of the triad that shares its bass.
    if (found.size !== classes || strength < total * (classes === 4 ? 0.32 : 0.42)) continue
    const seventh = key.endsWith('7')
    const bonus = seventh ? 0.42 : 0

    candidates.push([key, strength / total + bonus])
  }
  // A major or minor chord contains the same fifth. Only consider power
  // chords after testing full voicings, and require all three fundamentals.
  if (!candidates.length) {
    for (const [name, { tones }] of Object.entries(powerChords)) {
      if (tones[0].midi !== bass || !tones.every((t) => peaks[t.midi] > peak * 0.12)) continue
      // Wound strings can put more energy in their upper octaves than at the root.
      const strength = peaks.reduce((sum, level, midi) => {
        const interval = (midi - bass) % 12
        return interval === 0 || interval === 7 ? sum + level : sum
      }, 0)
      if (strength > total * 0.55) return name as Chord
    }
  }
  candidates.sort((a, b) => b[1] - a[1])
  if (!candidates.length || (candidates[1] && candidates[0][1] - candidates[1][1] < 0.055)) return null
  return candidates[0][0]
}

// Time from the first string to the last, independent of the beat window.
export const chordGrace = { min: 100, max: 450, step: 50, default: 300 }

export class StrumDetector {
  private onset: number | null = null
  private nextAttack = -Infinity
  private deadline = 0
  private spacing = Infinity
  private lastCheck = -Infinity
  private candidate: Chord | null = null
  private stable: Chord | null = null
  private before?: Float32Array
  private sustained = false

  get pendingOnset() {
    return this.onset
  }

  read(
    input: Float32Array,
    rate: number,
    now: number,
    graceMs = chordGrace.default,
    spacing = Infinity,
  ) {
    const rms = (start: number, end: number) => {
      const from = input.length - Math.round(start * rate)
      const to = input.length - Math.round(end * rate)
      let sum = 0
      for (let i = from; i < to; i++) sum += input[i] * input[i]
      return Math.sqrt(sum / (to - from))
    }
    const recent = rms(0.022, 0)
    const grace = graceMs / 1000
    // The middle of the 180 ms analysis window has the most weight. Allow
    // the last string to reach it, even if the beat window has already closed.
    if (this.onset !== null && now - this.onset > this.deadline + 0.09) this.onset = null
    if (this.onset === null) {
      if (now < this.nextAttack || recent < 0.005) return null
      // The previous stroke may still be ringing on quick eighth notes.
      // Check a second, longer envelope before accepting a smaller rise.
      const ratio = recent / Math.max(0.0001, rms(0.073, 0.035))
      if (ratio <= 1.65 && !(spacing <= 0.45 && ratio > 1.35 && rms(0.04, 0) > 1.15 * rms(0.098, 0.05)))
        return null
      // Compare with the sound immediately before this stroke. A string
      // still ringing from the previous step cannot supply a missing pitch.
      this.before = spectrum(input.subarray(0, -Math.round(rate * 0.035)), rate)
      if (spacing <= 0.45) this.before = this.before.map((level) => level * 0.68)
      // Fit confirmation within this stroke, leaving room for the next
      // attack. Free practice and slower changes keep the full grace time.
      this.spacing = spacing
      this.deadline = Math.min(grace + 0.09, Math.max(0.14, spacing - 0.07))
      this.onset = now
      this.lastCheck = -Infinity
      this.stable = this.candidate = null
      this.sustained = false
      // Later strings in the same stroke must not trigger another step.
      this.nextAttack = now + Math.min(Math.max(0.25, grace + 0.045), spacing * 0.78)
    }
    const onset = this.onset
    const age = now - onset
    const finished = age >= this.deadline
    if (!finished && (age < 0.16 || now - this.lastCheck < 0.016)) return null
    this.lastCheck = now
    if (recent >= 0.003) this.sustained = true
    const chord = recent >= 0.003 ? recognizeChord(input, rate, this.before) : null
    // Fast strums can resolve early. A partial or unstable reading gets
    // another chance without moving the timestamp of the original stroke.
    if (chord && chord === this.candidate) this.stable = chord
    // Some voicings only differ at the last string. Give these the entire
    // stroke, keeping a stable reading if the bass decays before the end.
    const couldChange = chord !== 'A+D' && chord !== 'Em' && chord !== 'Am'
    if (!finished && (!chord || chord !== this.candidate || couldChange)) {
      this.candidate = chord
      return null
    }
    this.onset = null
    this.nextAttack = Math.max(this.nextAttack, now + Math.min(0.045, this.spacing * 0.06))
    // A single pluck can decay before a long grace period expires. Give
    // feedback for the incomplete stroke, while ignoring brief clicks.
    return this.sustained ? { chord: chord ?? this.stable, onset } : null
  }
}
