import { chords, type ShapeName } from './chords'
import type { LessonInfo } from './music'

// Each harmony covers one measure. The two parts share a key,
// tempo and form so either part can be learned first.
const saints = {
  title: 'When the Saints Go Marching In',
  composer: 'Traditional · G major · 4/4',
  bpm: 120,
  meter: 4,
  level: 'Beginner',
} as const
const grace = {
  title: 'Amazing Grace',
  composer: 'Traditional · G major · 3/4',
  bpm: 72,
  meter: 3,
  level: 'Beginner',
} as const
const house = {
  title: 'House of the Rising Sun',
  composer: 'Traditional · A minor · 6/8',
  bpm: 78,
  meter: 6,
  level: 'Intermediate',
} as const

const changes: ShapeName[] = [
  'Am',
  'C',
  'D',
  'F',
  'Am',
  'C',
  'E',
  'E',
  'Am',
  'C',
  'D',
  'F',
  'Am',
  'E',
  'Am',
  'Am',
]

function rhythm(keys: ShapeName[], beats: number) {
  return keys.map((k) => k + '/' + beats).join(' ')
}

export const songs: LessonInfo[] = [
  {
    ...saints,
    songPart: 'Melody',
    pickup: 3,
    goal: 'Pick the opening four notes on G and B, then play the whole tune.',
    tips: [
      'Start on open G, then play open B, fret 1 on B and fret 3 on B. Count the opening notes as two, three, four. Land on D on beat one and let it ring.',
      'Repeat that opening phrase three times. On the third pass, shorten the D and walk back down through B to G.',
      'Keep the index near B fret 1 and the ring finger near B fret 3. Use your middle finger on G fret 2 for A.',
    ],
    tab: [
      '30 20 21 23/5',
      '30 20 21 23/5',
      '30 20 21 23/3 20',
      '30/3 20',
      '32/5 20 20 32',
      '30/3 30',
      '20/2 23 23',
      '21/5 21 20 21',
      '23/3 20',
      '30/4',
      '32/4 30/4',
    ].join(' '),
  },
  {
    ...saints,
    songPart: 'Chords',
    groove: 'march',
    goal: 'Keep a steady march going with G, D7 and C.',
    tips: [
      'Count four beats per bar. Accent one and three, brush lightly on two and four, and add the upstroke after four in alternate bars.',
      'For D7, skip the two thickest strings. Place the index on B fret 1 and put the middle and ring fingers on either side at fret 2.',
      'For C, start on the A string. Loop the last four bars to practice G, D7 and the return to G.',
    ],
    tab: rhythm(['G', 'G', 'G', 'G', 'G', 'G', 'D7', 'D7', 'G', 'G', 'C', 'C', 'G', 'G', 'D7', 'G'], 4),
  },
  {
    ...grace,
    songPart: 'Melody',
    pickup: 1,
    goal: 'Lead into the first full bar with open D and feel the three-beat pulse.',
    tips: [
      'The first D is a pickup. Play it just before the first strong beat on open G. From there, count ONE two three.',
      'Hold G for two beats. Play the quick B and G on “three and”, then let B ring. Keep your fingers relaxed while alternating open strings.',
      'Reach fret 3 on B for the higher D. Loop the middle phrase slowly, then hold the final open G.',
    ],
    tab: [
      '40',
      '30/2 20/0.5 30/0.5',
      '20/2 32',
      '30/2 42',
      '40/2 40',
      '30/2 20/0.5 30/0.5',
      '20/2 32',
      '23/5 23',
      '20/1.5 23/0.5 20',
      '30/2 40',
      '42/2 30',
      '30/1.5 42/0.5 40',
      '40 30/2',
      '20/0.5 30/0.5 20 32',
      '30/6',
    ].join(' '),
  },
  {
    ...grace,
    songPart: 'Chords',
    groove: 'hymn',
    goal: 'Give G, C and D a gentle three-beat sway.',
    tips: [
      'Start on the first full bar, where the melody lands on G. Count ONE two three, with a stronger downstroke on ONE and two softer brushes. Follow the upstroke into the next bar.',
      'Keep the ring finger curved when moving to C. Aim for the A string with the pick and let the high e ring.',
      'On D, brush only the four thinnest strings. Use beat three to prepare each change. Return to G and let the last chord fade.',
    ],
    tab: rhythm(['G', 'G', 'C', 'G', 'G', 'G', 'D', 'D', 'G', 'G', 'C', 'G', 'G', 'D', 'G', 'G'], 3),
  },
  {
    ...house,
    songPart: 'Chords',
    groove: 'rocking',
    goal: 'Move through Am, C, D, F and E in a slow six-count pattern.',
    tips: [
      'Count ONE two three FOUR five six. The count-in gives six eighth notes. The metronome then marks ONE and FOUR. Accent ONE and FOUR. Brush up on three and follow the last arrow on six.',
      'Anchor the index on B fret 1 when changing from Am to C. For D, aim at the open D string.',
      'Loop D to F. Lay the index across fret 1 for F and add the other three fingers. Release the barre as you move back to Am.',
      'Use E major in the turnaround. Listen for G-sharp on the G string leading back to A minor.',
    ],
    tab: rhythm(changes, 6),
  },
  {
    ...house,
    songPart: 'Picking',
    grips: changes,
    goal: 'Pick through the verse one string at a time while holding each chord.',
    tips: [
      'Hold the shape shown in the finger guide for all six notes of each bar. Play the bass with your thumb, then G, B, high e, B and G.',
      'Use the index for G, middle for B and ring for high e on your picking hand. Lean gently on the bass and then on high e.',
      'The bass moves from A to A to D to low E in the opening four bars. Start at half speed. For clearer mic readings, lightly damp the previous string before the next pluck.',
    ],
    tab: changes
      .flatMap((key) => {
        const { tones } = chords[key]
        return [tones[0].row, 2, 1, 0, 1, 2].map(
          (row) => String(row + 1) + tones.find((t) => t.row === row)!.fret,
        )
      })
      .join(' '),
  },
]
