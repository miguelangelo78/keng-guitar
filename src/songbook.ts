import type { Groove } from './rhythm'
import type { ShapeName } from './chords'
import type { LessonInfo } from './music'

// A measure pairs a tab phrase with its accompaniment. A pair of chords
// splits a bar evenly, except in 3/4 where the change falls on beat three.
export type Bar = [ShapeName | [ShapeName, ShapeName], string]
export type Arrangement = {
  title: string
  credit: string
  key: string
  meter: 3 | 4 | 6
  bpm: number
  pickup?: string
  lead: [string, string, string]
  rhythm: [string, string, string]
  leadLevel?: LessonInfo['level']
  rhythmLevel?: LessonInfo['level']
} & (
  | { groove: Exclude<Groove, 'riff'>; bars: Bar[] }
  | { groove: 'riff'; bars: [strokes: string, melody: string][] }
)

export function arrange(a: Arrangement): LessonInfo[] {
  const { title, bpm, meter } = a
  const composer = a.credit + ' · ' + a.key + ' · ' + (meter === 6 ? '6/8' : meter + '/4')
  const pickup = a.pickup?.split(' ').reduce((beats, t) => beats + Number(t.split('/')[1] ?? 1), 0) ?? 0
  const shared = { title, composer, bpm, meter }
  const change = Math.ceil(meter / 2)
  return [
    {
      ...shared,
      level: a.leadLevel ?? 'Beginner',
      songPart: 'Melody',
      pickup,
      goal: a.lead[0],
      tips: [a.lead[1], a.lead[2]],
      tab: [a.pickup ?? '', ...a.bars.map(([, phrase]) => phrase)].join(' ').trim(),
    },
    {
      ...shared,
      level: a.rhythmLevel ?? 'Beginner',
      songPart: 'Chords',
      groove: a.groove,
      goal: a.rhythm[0],
      tips: [a.rhythm[1], a.rhythm[2]],
      tab:
        a.groove === 'riff'
          ? a.bars.map(([strokes]) => strokes).join(' ')
          : a.bars
              .map(([harmony]) =>
                typeof harmony === 'string'
                  ? harmony + '/' + meter
                  : harmony[0] + '/' + change + ' ' + harmony[1] + '/' + (meter - change),
              )
              .join(' '),
    },
  ]
}

const jingleOpening: Bar[] = [
  ['G', '20 20 20/2'],
  ['G', '20 20 20/2'],
  ['G', '20 23 30 32'],
  ['G', '20/4'],
  ['C', '21 21 21 21'],
  ['G', '21 20 20 20'],
]
const auldEnding: Bar[] = [
  ['G', '23/1.5 20/0.5 20 30'],
  ['C', '32/1.5 30/0.5 32 20'],
  [['G', 'D7'], '30/1.5 42/0.5 42 40'],
]
const silentOpening: Bar[] = [
  ['C', '30/1.5 32/0.5 30'],
  ['C', '42/3'],
]
const silentBridge: Bar[] = [
  ['F', '32/2 32'],
  ['F', '21/1.5 20/0.5 32'],
  ['C', '30/1.5 32/0.5 30'],
  ['C', '42/3'],
]
const susanna: Bar[] = [
  ['C', '42 30 30 32'],
  ['C', '30 42 53 40'],
  ['C', '42 42 40 53'],
  ['G7', '40/3 53/0.5 40/0.5'],
  ['C', '42 30 30 32'],
  ['C', '30 42 53 40'],
  [['C', 'G7'], '42 42 40 40'],
  ['C', '53/4'],
]
const sailor: Bar[] = [
  ['Em', '20/0.5 20/0.5 20/0.5 20/0.5 20 20'],
  ['Em', '42 30 20/2'],
  ['D', '32/0.5 32/0.5 32/0.5 32/0.5 32 32'],
  ['D', '40 44 32/2'],
  ['Em', '20/0.5 20/0.5 20/0.5 20/0.5 20 20'],
  ['Em', '21 23 10/2'],
  ['D', '23 20 32 44'],
  ['Em', '42/4'],
]
const greensleeves: Bar[] = [
  ['Am', '21/2 23 10 11 10'],
  ['G', '23/2 20 30 32 20'],
  ['Am', '21/2 32 32 31 32'],
  ['E', '20/2 31 42/2 32'],
  ['Am', '21/2 23 10 11 10'],
  ['G', '23/2 20 30 32 20'],
  [['Am', 'E'], '21 20 32 31 44 31'],
  ['Am', '32/6'],
  ['C', '13/3 13 11 10'],
  ['G', '23/2 20 30 32 20'],
  ['Am', '21/2 32 32 31 32'],
  ['E', '20/2 31 42/3'],
  ['C', '13/3 13 11 10'],
  ['G', '23/2 20 30 32 20'],
  [['Am', 'E'], '21 20 32 31 44 31'],
  ['Am', '32/6'],
]
const bamba: Bar[] = [
  [['C', 'F'], '53 42/0.5 30/0.5 43 32/0.5 30/0.5'],
  ['G', '30/2 60/0.5 61/0.5 63'],
]
const canonBass: Bar[] = [
  [['D', 'A'], '40/2 50/2'],
  [['Bm', 'F#m'], '52/2 62/2'],
  [['G', 'D'], '63/2 40/2'],
  [['G', 'A'], '63/2 50/2'],
]
const newArrangements: Arrangement[] = [
  {
    title: 'Happy Birthday',
    groove: 'waltz',
    credit: 'Hill sisters',
    key: 'G major',
    meter: 3,
    bpm: 108,
    pickup: '40/0.5 40/0.5',
    bars: [
      ['G', '42 40 30'],
      ['D', '44/2 40/0.5 40/0.5'],
      ['D', '42 40 32'],
      ['G', '30/2 40/0.5 40/0.5'],
      ['G', '23 20 30'],
      ['C', '44 42 21/0.5 21/0.5'],
      [['G', 'D'], '20 30 32'],
      ['G', '30/3'],
    ],
    lead: [
      'Use a two-note pickup to lead into a three-beat tune.',
      'Play open D twice on “three and”. Land on fret 2 of D with your middle finger as you count one. Reach fret 4 with your little finger.',
      'For the high D in the third phrase, cross to fret 3 of B. Come back via open B and open G.',
    ],
    rhythm: [
      'Practice G, D and C in a short waltz.',
      'Start with G on the first full bar after the pickup. Play three downstrokes per bar with a heavier first beat.',
      'In the next-to-last bar, play G on one and D on three. Move straight back to G for the final downstroke.',
    ],
  },
  {
    title: 'Jingle Bells',
    groove: 'march',
    credit: 'J. Pierpont',
    key: 'G major',
    meter: 4,
    bpm: 120,
    bars: [
      ...jingleOpening,
      ['D7', '20 32 32 20'],
      ['D7', '32/2 23/2'],
      ...jingleOpening,
      ['D7', '23 23 21 32'],
      ['G', '30/4'],
    ],
    lead: [
      'Play the chorus with repeated notes on the B string.',
      'Use three separate strokes on open B. Hold the third for two beats. Repeat, then reach to fret 3 of B with your ring finger.',
      'Keep the index close to fret 1 of B for the four Cs. In the second ending, play D twice and finish on open G.',
    ],
    rhythm: [
      'Use G, C and D7 to play the chorus.',
      'Accent one and three, and add the last upstroke where shown. Keep counting even when the shape stays the same. The first change to C lands on bar five.',
      'For D7, start on the D string. The first ending stays on D7, while the second resolves to G.',
    ],
  },
  {
    title: 'Auld Lang Syne',
    groove: 'shuffle',
    credit: 'Traditional',
    key: 'G major',
    meter: 4,
    bpm: 88,
    pickup: '40',
    bars: [
      ['G', '30/1.5 30/0.5 30 20'],
      ['D7', '32/1.5 30/0.5 32 20'],
      ['G', '30/1.5 30/0.5 20 23'],
      ['C', '10/3 10'],
      ...auldEnding,
      ['G', '30/3 23'],
      ['Em', '10/1.5 23/0.5 20 20'],
      ['C', '30/1.5 30/0.5 32 20'],
      ['G', '30/1.5 30/0.5 20 23'],
      ['C', '10/3 10'],
      ...auldEnding,
      ['G', '30/4'],
    ],
    lead: [
      'Make the long and short notes swing across four strings.',
      'Start with open D as a pickup. Hold the first G through “one and two”, then pick G again on the “and” before three.',
      'Reach from B fret 3 to open high e with a small pick movement. Let the high note ring for three counts.',
    ],
    rhythm: [
      'Learn a four-chord accompaniment with two short turnarounds.',
      'Use G and D7 for the first two bars. Move to C when the melody rises to high e. Let the open strings sound clearly.',
      'In bars seven and fifteen switch from G to D7 on beat three. Begin the second half with Em, holding A and D at fret 2.',
    ],
  },
  {
    title: 'Silent Night',
    groove: 'hymn',
    credit: 'F. Gruber',
    key: 'C major',
    meter: 3,
    bpm: 78,
    rhythmLevel: 'Intermediate',
    bars: [
      ...silentOpening,
      ...silentOpening,
      ['G7', '23/2 23'],
      ['G7', '20/3'],
      ['C', '21/2 21'],
      ['C', '30/3'],
      ...silentBridge,
      ...silentBridge,
      ['G7', '23/2 23'],
      ['G7', '11/1.5 23/0.5 20'],
      ['C', '21/3'],
      ['C', '10/3'],
      ['C', '21 30 42'],
      ['G7', '30/1.5 43/0.5 40'],
      ['C', '53/3'],
      ['C', '53/3'],
    ],
    lead: [
      'Sustain the opening G and move gently through the high notes.',
      'Count “one and two and three and”. Pick open G on one, fret 2 of G on the second “and”, then open G on three.',
      'Use the index for high e fret 1 and the ring finger for B fret 3 in the high phrase. End on C at fret 3 of A.',
    ],
    rhythm: [
      'Move from C to G7 and practice a clean F barre.',
      'Brush C from the A string. For G7, reach your ring finger to low E fret 3 and your index to high e fret 1.',
      'Loop bars nine through twelve. Lay the index across fret 1 for F, then release the barre and keep B fret 1 down for C.',
    ],
  },
  {
    title: 'Oh! Susanna',
    groove: 'drive',
    credit: 'S. Foster',
    key: 'C major',
    meter: 4,
    bpm: 112,
    pickup: '53/0.5 40/0.5',
    bars: [
      ...susanna,
      ['Fmaj7', '43/2 43/2'],
      ['Fmaj7', '32 32 32/2'],
      ['C', '30 42 53 40'],
      ['G7', '40/3 53/0.5 40/0.5'],
      ...susanna.slice(4),
    ],
    lead: [
      'Practice the quick pickup from C to open D.',
      'Start on A fret 3, then pick open D with an upstroke. Place your middle finger at D fret 2 for the first strong beat.',
      'The chorus starts with two longer notes at fret 3 of D. Jump to G fret 2, then return to the familiar ending.',
    ],
    rhythm: [
      'Play the verse and refrain with C, G7 and Fmaj7.',
      'Follow each down and up arrow. In bars seven and fifteen, change to G7 on beat three. Keep high e fret 1 sounding.',
      'For Fmaj7, place three fingertips in a diagonal from D to B. Keep the thinnest string open and skip low E and A.',
    ],
  },
  {
    title: 'Drunken Sailor',
    groove: 'march',
    credit: 'Traditional',
    key: 'E minor',
    meter: 4,
    bpm: 112,
    leadLevel: 'Intermediate',
    bars: [
      ...sailor,
      ['Em', '20/2 20/2'],
      ['Em', '42 30 20/2'],
      ['D', '32/2 32/2'],
      ['D', '40 44 32/2'],
      ['Em', '20/2 20/2'],
      ...sailor.slice(5),
    ],
    lead: [
      'Alternate downstrokes and upstrokes on a repeated B.',
      'Count “one and two and three four” on the open B string. Keep the motion small, then move to fret 2 of D with your middle finger.',
      'Use the little finger for D fret 4. In the second half, replace the quick repeated strokes with two long notes.',
    ],
    rhythm: [
      'Learn a two-chord sea shanty with Em and D.',
      'Play Em from the thickest string. Accent one and three and keep the lighter strokes moving.',
      'For D, move your picking hand to the fourth string. Loop the last two bars of either half to practice changing back to Em.',
    ],
  },
  {
    title: 'Bella Ciao',
    groove: 'drive',
    credit: 'Traditional',
    key: 'A minor',
    meter: 4,
    bpm: 116,
    leadLevel: 'Intermediate',
    pickup: '60 50 52',
    bars: [
      ['Am', '53/2 50 60'],
      ['Am', '50 52 53 50'],
      ['Am', '60 50 52 53'],
      ['Am', '52/0.5 50/0.5 53 52/0.5 50/0.5 42'],
      ['Dm', '42 42 40 40'],
      ['Dm', '40/2 43 40'],
      ['Am', '42 42 42 53'],
      [['E7', 'Am'], '52 50 53 50'],
      ['Dm', '42 42 40 40'],
      ['Dm', '40/2 43 40'],
      ['Am', '42 42 42 53'],
      [['E7', 'Am'], '52 50 53 50'],
    ],
    lead: [
      'Play a low-register tune across the three bass strings.',
      'Start with low E, open A and A fret 2. Land on C at A fret 3. Keep your middle and ring fingers close to frets 2 and 3.',
      'Loop the fourth bar for the two quick B-to-A moves. On each A, lift your middle finger without pulling the string sideways.',
    ],
    rhythm: [
      'Use Am, Dm and E7 to shape the repeating refrain.',
      'Begin on the open A string for Am. When moving to Dm, shift the index to high e fret 1 and start the downstroke on D.',
      'In bars eight and twelve, play E7 on one and Am on three. Keep the open high e of Am clear by curving your fingertips.',
    ],
  },
  {
    title: 'La Bamba',
    groove: 'latin',
    credit: 'Traditional',
    key: 'C major',
    meter: 4,
    bpm: 128,
    leadLevel: 'Intermediate',
    rhythmLevel: 'Intermediate',
    bars: [
      ...bamba,
      ...bamba,
      [['C', 'F'], '53 42/0.5 30/0.5 43 32/0.5 30/0.5'],
      ['G', '30 32 30 42'],
      ...bamba,
      ...bamba,
      ...bamba,
      [['C', 'F'], '53 42/0.5 30/0.5 43 32/0.5 30/0.5'],
      ['G', '30 32 30 42'],
      [['C', 'F'], '53 42/0.5 30/0.5 43 32/0.5 30/0.5'],
      [['G', 'C'], '30 42 53/2'],
    ],
    lead: [
      'Pick a repeating C–F–G riff and two turnaround variations.',
      'Start with the ring finger at A fret 3. Move to D fret 2 with your middle finger and cross to open G on an upstroke.',
      'Use index then ring on low E frets 1 and 3 to lead back to C. Learn the first two bars slowly before trying the variations.',
    ],
    rhythm: [
      'Change between C and F halfway through a bar, then land on G.',
      'Count “one two three four”. Strum C on one and F on three. Keep your index close to fret 1 as you flatten it for the barre.',
      'Move to G on the next one and keep the down-up rhythm moving. In the final bar, come back to C on three.',
    ],
  },
  {
    title: 'Greensleeves',
    groove: 'lilting',
    credit: 'Traditional',
    key: 'A minor',
    meter: 6,
    bpm: 64,
    pickup: '32',
    bars: greensleeves,
    leadLevel: 'Intermediate',
    lead: [
      'Feel two groups of three while moving between G and G-sharp.',
      'Play A at G fret 2 just before the first full bar. Count ONE two three FOUR five six. Use the index for B fret 1 and ring finger for B fret 3.',
      'Use the index for G-sharp at G fret 1 before returning to A. Reach D fret 4 with the little finger. The second half starts on high e fret 3.',
    ],
    rhythm: [
      'Follow the two main pulses of a 6/8 tune in A minor.',
      'Count the six opening clicks, then listen for the metronome on one and four. Accent one and four, keeping the other brushes light.',
      'Switch from Am to E on count four in bars seven and fifteen. Move the shape one string toward the ceiling for E.',
    ],
  },
  {
    title: 'Canon in D',
    groove: 'folk',
    credit: 'J. Pachelbel',
    key: 'D major',
    meter: 4,
    bpm: 76,
    rhythmLevel: 'Intermediate',
    bars: [
      ...canonBass,
      [['D', 'A'], '12/2 10/2'],
      [['Bm', 'F#m'], '23/2 22/2'],
      [['G', 'D'], '20/2 32/2'],
      [['G', 'A'], '20/2 22/2'],
      [['D', 'A'], '23/2 22/2'],
      [['Bm', 'F#m'], '20/2 32/2'],
      [['G', 'D'], '30/2 44/2'],
      [['G', 'A'], '30/2 42/2'],
      ['D', '40/4'],
    ],
    lead: [
      'Play the bass pattern and two variations above it.',
      'Start on open D. Use the middle finger for fret 2 on A and low E, then the ring finger for fret 3 of low E. Count two beats per note.',
      'Jump to high e fret 2 for the first variation. Keep the middle finger ready for B fret 2. Use the little finger for fret 4 on D in the lower variation.',
    ],
    rhythm: [
      'Connect D, A, Bm, F#m and G in a repeating progression.',
      'Change shapes on beats one and three while following the arrows between them. For Bm, barre from the A string at fret 2. For F#m, extend the barre across all six strings at the same fret.',
      'Loop the first four bars until each change lands on the click. Repeat under each variation, then hold the final D for four beats.',
    ],
  },
]

export const songbook = newArrangements.flatMap(arrange)
