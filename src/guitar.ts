import { hz, tuning } from './music'

// Render reusable mono buffers independently of the audio device's sample rate.
// Web Audio handles resampling, scheduling and damping when the player moves on.
export const sampleRate = 44100
const angular = (2 * Math.PI) / sampleRate

function noise(seed: number) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 2147483648 - 1
  }
}

// A damped mode of the string. Use the two-pole recurrence for a decaying
// sinusoid, skipping the inaudible part of each high partial's tail.
function mode(out: Float32Array, frequency: number, amplitude: number, decay: number, phase: number) {
  const omega = frequency * angular
  const r = Math.exp(-decay / sampleRate)
  const a = 2 * r * Math.cos(omega)
  const b = r * r
  let prev = (amplitude * Math.cos(phase - omega)) / r
  let value = amplitude * Math.cos(phase)
  const end = Math.min(out.length, Math.ceil((7.5 * sampleRate) / decay))
  for (let i = 0; i < end; i++) {
    out[i] += value
    const next = a * value - b * prev
    prev = value
    value = next
  }
}

// Parallel resonances of the cavity, soundboard and back. Frequency in Hz,
// quality factor and relative gain. These stay fixed when the string is fretted.
const body = [
  [99, 8, 1.45],
  [185, 9, 1.65],
  [222, 10, 0.92],
  [287, 12, 0.78],
  [375, 10, 0.76],
  [467, 11, 0.85],
  [610, 9, 0.6],
  [884, 8, 0.57],
  [1185, 7, 0.41],
  [1730, 5, 0.36],
  [2580, 5, 0.36],
  [3540, 4, 0.3],
]
function soundboard(bridge: Float32Array) {
  const out = new Float32Array(bridge.length)
  for (const [freq, q, gain] of body) {
    const a = Math.sin(angular * freq) / (2 * q)
    const c = (2 * Math.cos(angular * freq)) / (1 + a)
    const d = (1 - a) / (1 + a)
    const drive = (a * gain) / (1 + a)
    let last = 0,
      prev = 0
    for (let i = 2; i < out.length; i++) {
      const current = drive * (bridge[i] - bridge[i - 2]) + c * last - d * prev
      prev = last
      last = current
      out[i] += current
    }
  }
  return out
}

export function renderString(midi: number, row: number, variation = 0) {
  const f = hz(midi)
  const fret = midi - tuning[row]
  const random = noise(3127 * midi + row * 811 + variation * 7529)
  const bridge = new Float32Array(sampleRate * 3)
  const wound = row >= 2
  // Distance from bridge as a fraction of vibrating length. Moving the
  // pick changes the pattern of strong and weak overtones, even at one pitch.
  const position = (0.154 + 0.045 * random()) * 2 ** (fret / 12)
  const stiffness = [2.2, 4.8, 2.6, 3.4, 5.2, 7.1][row] * 1e-5 * 2 ** (fret / 6)
  const damping = (fret ? 1.55 : 1.24) + 0.0015 * f
  for (let n = 1; n <= 96; n++) {
    const frequency = f * n * Math.sqrt(1 + stiffness * (n * n - 1))
    if (frequency > 12000) break
    const shape = Math.sin(Math.PI * position * n) / n
    const brightness = 1 / (1 + (frequency / (wound ? 4300 : 5600)) ** 2)
    const strength = shape * brightness * (1 + 0.26 * random()) * Math.min(2.3, n ** 0.24)
    const decay = (damping + 0.0011 * frequency + 0.033 * n * n) * (1 + 0.12 * random())
    const phase = 0.36 * random() + n * 0.18
    // Two directions of vibration couple differently to the bridge, giving
    // a fast attack followed by a quieter, gently beating sustain.
    mode(bridge, frequency, strength * 0.74, decay * 1.43, phase)
    mode(bridge, frequency * (1 + 0.00085 * random()), strength * 0.32, decay * 0.68, phase + 0.48)
  }

  // Pick scraping against the winding, then releasing. A short broadband
  // impulse also excites the body modes between the pitched harmonics.
  let smooth = 0
  for (let i = 0; i < sampleRate * 0.066; i++) {
    const t = i / sampleRate
    const white = random()
    smooth += 0.38 * (white - smooth)
    bridge[i] *= Math.min(1, t / 0.0035)
    bridge[i] +=
      Math.min(1, t / 0.0006) *
      (smooth * 1.1 * Math.exp(-t * 155) + (white - smooth) * (wound ? 0.18 : 0.13) * Math.exp(-t * 68))
  }

  // Short non-pitched bridge impact at release.
  mode(bridge, 107, 0.13, 62, -1.57)
  mode(bridge, 193, 0.09, 78, -1.57)
  mode(bridge, 317, 0.064, 82, -1.57)
  // The initial stretch relaxes over the first few cycles.
  for (let i = 0; i < sampleRate * 0.35; i++) {
    const j = i + 8 * (1 - Math.exp(-i / (sampleRate * 0.042)))
    const k = Math.floor(j)
    bridge[i] = bridge[k] + (bridge[k + 1] - bridge[k]) * (j - k)
  }
  const settled = Math.floor(sampleRate * 0.35)
  bridge.copyWithin(settled, settled + 8)
  bridge.fill(0, bridge.length - 8)
  const out = soundboard(bridge)
  let power = 0
  for (let i = 0; i < out.length; i++) {
    out[i] += 0.66 * bridge[i]
    if (i < sampleRate * 0.2) power += out[i] ** 2
  }
  // Match perceived level across the neck. Keep a little space around the
  // dry sound with low-level early reflections from a small room.
  const gain = 0.17 / Math.sqrt(power / (sampleRate * 0.2))
  for (let i = 0; i < out.length; i++) {
    let value = out[i] * gain
    if (i >= 587) value += 0.087 * out[i - 587]
    if (i >= 967) value -= 0.064 * out[i - 967]
    if (i >= 1373) value += 0.044 * out[i - 1373]
    out[i] = 0.84 * Math.tanh(value / 0.84) * Math.min(1, (out.length - i) / 2205)
  }
  addRoom(out)
  return out
}

// Broad, short, low-passed reflections. Diffuse the return so it does not
// turn into a discrete echo of the pick.
function addRoom(samples: Float32Array) {
  const wet = new Float32Array(samples.length)
  for (const delay of [1217, 1531, 1867, 2203]) {
    const line = new Float32Array(delay)
    let index = 0,
      damped = 0
    for (let i = 0; i < samples.length; i++) {
      const tap = line[index]
      wet[i] += tap
      damped += 0.55 * (tap - damped)
      line[index] = samples[i] + 0.62 * damped
      if (++index === delay) index = 0
    }
  }
  for (const delay of [347, 197, 101]) {
    const line = new Float32Array(delay)
    let index = 0
    for (let i = 0; i < samples.length; i++) {
      const tap = line[index]
      const y = tap - 0.56 * wet[i]
      line[index] = wet[i] + 0.56 * y
      wet[i] = y
      if (++index === delay) index = 0
    }
  }
  for (let i = 0; i < samples.length; i++) samples[i] += 0.069 * wet[i]
}

export function renderClick(accent: boolean) {
  const out = new Float32Array(Math.round(sampleRate * 0.065))
  const random = noise(391)
  const f = accent ? 1010 : 780
  mode(out, f, 0.17, 93, 0)
  mode(out, f * 1.63, 0.12, 155, 0.4)
  mode(out, f * 2.72, 0.09, 220, 0.6)
  for (let i = 0; i < out.length; i++) {
    out[i] = (out[i] + 0.21 * random() * Math.exp(-i / 90)) * Math.min(1, i / 10)
  }
  return out
}
