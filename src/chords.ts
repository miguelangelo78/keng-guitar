export const tuning = [64, 59, 55, 50, 45, 40]
export const strings = ['e', 'B', 'G', 'D', 'A', 'E']
export const fingers = ['Open string', 'Index finger', 'Middle finger', 'Ring finger', 'Little finger']
export const roots = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'] as const
export const qualities = {
  '': 'major',
  m: 'minor',
  '7': 'dominant 7',
  maj7: 'major 7',
  m7: 'minor 7',
}
export const families = ['', 'm', '7', 'maj7', 'm7'] as const
export type ShapeName = `${(typeof roots)[number]}${(typeof families)[number]}`
export type Chord = ShapeName | 'A+D' | keyof typeof powerChords

// Frets and fingers run from the thickest string to the thinnest.
// Each movable shape stays within four consecutive frets.
function shape(name: string, frets: string, fingering: string, tip: string) {
  const tones = [...frets].flatMap((digit, i) => {
    if (digit === 'x') return []
    const row = 5 - i
    return [{ row, fret: +digit, midi: tuning[row] + Number(digit), finger: Number(fingering[i]) }]
  })
  const positions = [1, 2, 3, 4].flatMap((finger) => {
    const held = tones.filter((t) => t.finger === finger)
    if (!held.length) return []
    const top = strings[held[0].row]
    return [
      {
        finger,
        fret: held[0].fret,
        strings: held.length > 1 ? top + '–' + strings[held[held.length - 1].row] : top,
        barre: held.length > 1,
      },
    ]
  })
  return { name, frets, tones, tip, positions, offset: Math.max(0, ...tones.map((t) => t.fret - 4)) }
}

const open: Partial<Record<ShapeName, [string, string, string]>> = {
  C: [
    'x32010',
    '032010',
    'Arch your index finger so the open high e rings. Rest the tip of your ring finger against low E to keep it quiet.',
  ],
  D: [
    'xx0232',
    '000132',
    'Make a triangle on the top three strings. Curve the ring finger clear of the high e.',
  ],
  E: [
    '022100',
    '023100',
    'Start with Em and add your index finger to G at fret 1. Listen for the change in that one note.',
  ],
  G: [
    '320003',
    '210003',
    'Leave the middle three strings open. Reach the high e with the ring finger without touching B.',
  ],
  A: [
    'x02220',
    '001230',
    'Fit three fingertips side by side just behind the second wire. Leave the high e open.',
  ],
  Dm: [
    'xx0231',
    '000231',
    'Plant the index finger on high e first. Reach to B with the ring finger and leave D open.',
  ],
  Em: ['022000', '023000', 'Leave G open so the minor third rings clearly.'],
  Am: [
    'x02210',
    '002310',
    'Keep the index curved over the high e. Lift just your ring finger to hear the difference between Am and Am7.',
  ],
  A7: [
    'x02020',
    '002030',
    'Keep a gap between your fingertips. The open G in that gap gives A7 its seventh.',
  ],
  B7: [
    'x21202',
    '021304',
    'Set the middle finger on A first. Keep your little finger curved so the open B string can ring.',
  ],
  C7: [
    'x32310',
    '032410',
    'Start with C and add the little finger to fret 3 of G. That B-flat gives this voicing its seventh.',
  ],
  D7: [
    'xx0212',
    '000213',
    'Keep the index close to the first wire. Put the other two fingers on either side of it at fret 2.',
  ],
  E7: [
    '020100',
    '020100',
    'Release the ring finger from an E chord. Let the open D ring between the two fretted notes.',
  ],
  G7: ['320001', '320001', 'Reach back to high e with your index. Leave the D, G and B strings open.'],
  Amaj7: [
    'x02120',
    '002130',
    'Set the index on G first and tuck it between the other fingers. Check that the high e is open.',
  ],
  Cmaj7: [
    'x32000',
    '032000',
    'Start from C and lift your index finger. Let the open B and high e ring together.',
  ],
  Dmaj7: ['xx0222', '000123', 'Line your fingers up on the three thin strings. Keep the open D free.'],
  Emaj7: [
    '021100',
    '031200',
    'Place index and middle side by side at fret 1. Keep your third finger clear of the D string.',
  ],
  Gmaj7: [
    'xx5432',
    '004321',
    'Set one finger per fret on the four thin strings. Start with the index on high e, then add the other fingers along the diagonal.',
  ],
  Fmaj7: ['xx3210', '003210', 'Make a diagonal across D, G and B. Let the high e ring open.'],
  Am7: [
    'x02010',
    '002010',
    'Lift the ring finger from Am to free the G string. Leave the high e open too.',
  ],
  Dm7: [
    'xx0211',
    '000211',
    'Flatten the tip of the index over the two thinnest strings. Add the middle finger without muting B.',
  ],
  Em7: [
    '020000',
    '020000',
    'Start from Em and lift the ring finger. Check that the open D rings clearly next to your middle finger.',
  ],
}

// Offsets from the barre, followed by the fretting fingers.
const movable = {
  E: {
    '': ['022100', '134211'],
    m: ['022000', '134111'],
    '7': ['020100', '131211'],
    maj7: ['021100', '142311'],
    m7: ['020000', '131111'],
  },
  A: {
    '': ['x02220', '012341'],
    m: ['x02210', '013421'],
    '7': ['x02020', '013141'],
    maj7: ['x02120', '013241'],
    m7: ['x02010', '013121'],
  },
}
function build(key: ShapeName, root: string, quality: (typeof families)[number], pitch: number) {
  const name = root + ' ' + qualities[quality]
  const position = open[key]
  if (position) return shape(name, ...position)
  const bass = pitch >= 5 && pitch <= 8 ? 'E' : 'A'
  const fret = (pitch - (bass === 'E' ? 4 : 9) + 12) % 12
  const [pattern, fingering] = movable[bass][quality]
  const frets = [...pattern].map((n) => (n === 'x' ? n : String(+n + fret))).join('')
  return shape(
    name,
    frets,
    fingering,
    'Use the movable ' +
      bass +
      quality +
      ' shape. Lay the side of your index across the strings from ' +
      bass +
      ' to high e at fret ' +
      fret +
      '. Keep your thumb behind the neck. Add the other fingers one at a time.',
  )
}
// Song voicings: root, fifth and octave on three adjacent strings.
function power(root: string, frets: string, fingering = '134000') {
  return shape(root + ' power chord', frets, fingering, 'Play only the three marked strings.')
}
export const powerChords = {
  E5: power('E', '022xxx', '012000'),
  F5: power('F', '133xxx'),
  'F#5': power('F♯', '244xxx'),
  G5: power('G', '355xxx'),
  A5: power('A', 'x022xx', '001200'),
  B5: power('B', 'x244xx', '013400'),
  C5: power('C', 'x355xx', '013400'),
  D5: power('D', 'x577xx', '013400'),
}
export const chords = { 'A+D': shape('Fretted pair', 'x22xxx', '023000', ''), ...powerChords } as Record<
  Chord,
  ReturnType<typeof shape>
>
for (const quality of families) {
  roots.forEach((root, i) => {
    const key = (root + quality) as ShapeName
    chords[key] = build(key, root, quality, i)
  })
}
