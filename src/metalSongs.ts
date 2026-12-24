import { arrange, type Arrangement, type Bar } from './songbook'

// Short standard-tuning studies. Each line pairs a bar of rhythm guitar with
// the single-note part. The two parts can be looped and scored separately.
type RiffBar = [strokes: string, melody: string]

const iron: RiffBar[] = [
  ['B5 D5/0.5 D5/0.5 E5/0.5 E5/1.5', '52 40/0.5 40/0.5 42/0.5 42/1.5'],
  ['G5 F#5 D5/0.5 D5/0.5 E5/0.5 E5/0.5', '30/0.5 44/0.5 30/0.5 44/0.5 40/0.5 40/0.5 42/0.5 42/0.5'],
]
const bells: Bar[] = [
  ['Em', '60 30 20 10 20 30'],
  ['Em', '60 30 20 10 20 30'],
]
const sandman: RiffBar[] = [
  ['E5/2 E5 E5', '60/1.5 52/0.5 42/0.5 51/0.5 50/0.5 52/0.5'],
  ['E5 E5 E5/1.5 E5/0.5', '60/1.5 52/0.5 42/0.5 51/0.5 50/0.5 52/0.5'],
]
const heavy: RiffBar = ['E5 E5/0.5 E5/0.5 G5/0.5 F#5/0.5 E5', '60 42/0.5 60/0.5 63/0.5 62/0.5 60']
const train: RiffBar[] = [
  ['F#5 F#5 D5 F#5', '62/0.5 62/0.5 54/0.5 62/0.5 40/0.5 62/0.5 54/0.5 62/0.5'],
  ['B5 A5 E5 E5', '52/0.5 50/0.5 64/0.5 50/0.5 52/0.5 50/0.5 64/0.5 60/0.5'],
]
const law: RiffBar[] = [
  ['A5 A5 A5/2', '50 52 53/2'],
  ['A5 A5 A5/2', '50 52 53/2'],
  ['A5 A5 C5 C5', '50 52 53/2'],
  ['F5 G5 A5/2', '61 63 50/2'],
  ['F5 G5 A5 A5', '61 63 50/2'],
  ['C5 C5 B5 B5', '53/2 52/2'],
  ['A5 A5 A5 A5', '50 50 53 52'],
  ['A5 A5 G5 G5', '50/2 63/2'],
]

const arrangements: Arrangement[] = [
  {
    title: 'Iron Man',
    credit: 'Black Sabbath',
    key: 'B minor',
    bpm: 77,
    meter: 4,
    groove: 'riff',
    rhythmLevel: 'Intermediate',
    bars: [
      ...iron,
      ...iron,
      ['B5 B5 D5 D5', '52/2 40 40'],
      ['E5 E5 G5 E5', '42/2 30 42'],
      ['B5 B5 D5 D5', '52/2 40 40'],
      ['E5 E5 D5 E5', '42/2 40 42'],
      ...iron,
      iron[0],
      ['G5 F#5 D5 B5', '30 44 40 52'],
    ],
    lead: [
      'Play the main riff across three strings without shifting out of first position.',
      'Use your middle finger at A fret 2 for B. Cross to open D, then press D fret 2 for E.',
      'Loop bar two. Alternate open G and D fret 4 with your little finger, then return to open D.',
    ],
    rhythm: [
      'Move a three-string power chord from B5 to D5 and land on open E5.',
      'Set the index on A fret 2, ring on D fret 4 and little finger on G fret 4. Slide the whole shape up three frets for D5.',
      'Lift off for E5. Play the three thickest strings only. Move G5 down one fret for F♯5 in the second bar.',
    ],
  },
  {
    title: 'Nothing Else Matters',
    credit: 'Metallica',
    key: 'E minor',
    bpm: 48,
    meter: 6,
    groove: 'rocking',
    bars: [
      ...bells,
      ...bells,
      ['Em', '60 30 20 13 20 30'],
      ['Em', '60 30 20 12 10 20'],
      ['D', '40 32 23 12 23 32'],
      ['C', '53 30 21 10 21 30'],
      ...bells,
      ['D', '40 32 23 12 23 32'],
      ['C', '53 30 21 10 21 30'],
      ['G', '63 30 20 13 20 30'],
      ['B7', '52 32 20 12 20 32'],
      ...bells,
    ],
    lead: [
      'Learn the open-string introduction and carry its six-note pattern through the changes.',
      'Use your thumb for the bass. Assign index, middle and ring to G, B and high e. Come back down through B and G.',
      'Keep your picking hand still when the bass moves to D and A. Let the upper strings ring into one another.',
    ],
    rhythm: [
      'Give the clean opening a quiet 6/8 accompaniment.',
      'Play Em from low E and count ONE two three FOUR five six. Keep beats one and four slightly stronger.',
      'On D skip both thick strings. When moving from B7 to Em, keep your middle finger planted at A fret 2.',
    ],
  },
  {
    title: 'Enter Sandman',
    credit: 'Metallica',
    key: 'E minor',
    meter: 4,
    bpm: 123,
    groove: 'riff',
    leadLevel: 'Intermediate',
    rhythmLevel: 'Intermediate',
    bars: [
      ...sandman,
      ...sandman,
      heavy,
      heavy,
      heavy,
      ['F#5 F#5 G5 E5', '62 54 63 40'],
      ...sandman,
      heavy,
      heavy,
      heavy,
      ['F#5 F#5 G5 E5', '62 54 63 40'],
      heavy,
      ['G5 F#5 E5/2', '63 62 60/2'],
    ],
    lead: [
      'Connect the opening string skips to the descending low-string riff.',
      'Pick open low E. Use middle and ring at fret 2 on A and D. Move back to A fret 1 with the index, then play open A.',
      'In bar five, move from D fret 2 back to low E. Use ring and middle for low E frets 3 and 2 before releasing to open E.',
    ],
    rhythm: [
      'Alternate short E5 strokes with the G5 to F♯5 descent.',
      'Play E5 with open low E and two fingers at fret 2 on A and D. Rest the side of your picking hand lightly beside the bridge.',
      'For G5 put your index on low E fret 3 and ring and little fingers on A and D fret 5. Shift back one fret for F♯5.',
    ],
  },
  {
    title: 'Crazy Train',
    credit: 'Ozzy Osbourne',
    key: 'F♯ minor',
    meter: 4,
    bpm: 138,
    groove: 'riff',
    leadLevel: 'Intermediate',
    rhythmLevel: 'Intermediate',
    bars: [
      ...train,
      ...train,
      ...train,
      ...train,
      ['A5 A5 E5 E5', '50 50 52 54'],
      ['F#5 F#5 D5 D5', '62 54 40 54'],
      ['A5 A5 E5 E5', '50 50 52 54'],
      ['D5 D5 E5 E5', '40 54 52 60'],
      ...train,
      train[0],
      ['B5 A5 E5 F#5', '52 50 60 62'],
    ],
    lead: [
      'Keep the F♯ bass note steady under the moving eighth notes.',
      'Hold low E fret 2 with your middle finger. Reach A fret 4 with your little finger and use open D for the highest note.',
      'Alternate down and up picks. In bar two, cross from open A to low E fret 4, then return to A. Try half speed first.',
    ],
    rhythm: [
      'Keep a quarter-note pulse under the faster lead part.',
      'For F♯5 use index on low E fret 2, ring on A fret 4 and little finger on D fret 4. Keep the three thin strings quiet.',
      'Move the shape across one string to B5. Release the index and move the other fingers back two frets for A5.',
    ],
  },
  {
    title: 'Breaking the Law',
    credit: 'Judas Priest',
    key: 'A minor',
    meter: 4,
    bpm: 164,
    groove: 'riff',
    rhythmLevel: 'Intermediate',
    bars: [
      ...law,
      ...law,
      ['A5 A5 A5 A5', '50 50 53 52'],
      ['F5 F5 G5 G5', '61 61 63 63'],
      ['A5 A5 A5 A5', '50 50 53 52'],
      ['C5 C5 G5 G5', '53 53 63 63'],
      ['A5 A5 A5 A5', '50 50 53 52'],
      ['F5 F5 G5 G5', '61 61 63 63'],
      ['C5 C5 B5 B5', '53/2 52/2'],
      ['A5 A5 A5/2', '50 50 50/2'],
    ],
    lead: [
      'Play the opening three-note climb on the A string.',
      'Pick open A, press fret 2 with the middle finger and fret 3 with the ring finger. Let C last two beats.',
      'Use your index and ring on low E frets 1 and 3. Lift cleanly as you cross back to open A.',
    ],
    rhythm: [
      'Keep a steady downstroke while moving between the two bass strings.',
      'Start A5 on the open A string with D and G held at fret 2. Stop the pick before it touches B.',
      'Move from F5 to G5 by sliding the three-finger shape two frets. Lift pressure between attacks so each chord speaks clearly.',
    ],
  },
]

export const metalSongs = arrangements.flatMap((song) =>
  arrange(song).map((part) => ({
    ...part,
    artist: song.credit,
    genre: 'Metal',
    overdrive: song.groove === 'riff',
  })),
)
