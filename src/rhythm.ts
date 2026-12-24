import type { Note } from './music'

// Each slot is an eighth note. D marks an accent, d a lighter downstroke,
// u an upstroke and - a continuation. Alternate bars vary the turnaround.
const patterns = {
  march: ['D-d-D-d-', 'D-d-D-du'],
  folk: ['D-du-uDu', 'D-duD-du'],
  shuffle: ['D--uD-du', 'D-d-D--u'],
  drive: ['D-duD-du', 'D-duD-d-'],
  latin: ['D-duD--u', 'D-duDudu'],
  hymn: ['D-d-d-', 'D-d-du'],
  waltz: ['D-d-d-', 'D-d-d-'],
  rocking: ['D-uD-u', 'D-uD-d'],
  lilting: ['DduD-u', 'D-uDdu'],
} as const

export type Groove = keyof typeof patterns | 'riff'
export type Stroke = 'D' | 'd' | 'u'
export const arrow = (stroke?: Stroke) => (stroke === 'u' ? '↑' : '↓')

export function strumPattern(harmony: Note[], meter: number, groove: Groove) {
  // Riffs specify the individual strokes, including syncopated changes.
  if (groove === 'riff')
    return harmony.map((n): Note => ({
      ...n,
      stroke: n.beat % 2 === 0 || n.length > 1 ? 'D' : 'd',
    }))
  const step = meter === 6 ? 1 : 0.5
  const end = harmony[harmony.length - 1].beat + harmony[harmony.length - 1].length
  const strokes: Note[] = []
  for (const change of harmony) {
    const bar = Math.floor(change.beat / meter)
    const pattern = patterns[groove][bar % 2]
    if (pattern.length * step !== meter) throw new Error('Rhythm does not fit meter')
    const stop = change.beat + change.length
    for (let beat = change.beat; beat < stop; beat += step) {
      const offset = beat % meter
      const symbol = pattern[offset / step]
      // Every written change gets a downstroke, even on a held beat.
      const stroke = beat === change.beat ? 'D' : symbol
      if (stroke === '-') continue
      const previous = strokes[strokes.length - 1]
      if (previous && previous.beat >= change.beat) previous.length = beat - previous.beat
      strokes.push({ ...change, beat, length: stop - beat, stroke: stroke as Stroke })
      // Let the resolution breathe over the last two beats.
      if (stop === end && offset >= meter / 2) break
    }
  }
  return strokes
}
