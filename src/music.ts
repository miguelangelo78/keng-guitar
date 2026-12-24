import { appName } from './brand'
import { moreSongs } from './moreSongs'
import { metalSongs } from './metalSongs'
import { strumPattern, type Groove, type Stroke } from './rhythm'
import { songbook } from './songbook'
import { songs } from './songs'
import { chords, powerChords, strings, tuning, fingers, type Chord, type ShapeName } from './chords'
export { chords, strings, tuning, fingers, type Chord } from './chords'
export const colors = ['#ff889e', '#c19afa', '#65e3bc', '#ffc274', '#79b7ff', '#fa9191']
export const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12)
export const midiFromHz = (f: number) => 69 + 12 * Math.log2(f / 440)
export function noteName(midi: number, octave = true) {
  const n = Math.round(midi)
  return (
    ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'][n % 12] +
    (octave ? Math.floor(n / 12) - 1 : '')
  )
}
export function nearestString(midi: number) {
  return tuning.reduce(
    (best, n, i) => (Math.abs(midi - n) < Math.abs(midi - tuning[best]) ? i : best),
    0,
  )
}

export type Note = {
  row: number
  fret: number
  midi: number
  beat: number
  length: number
  chord?: Chord
  grip?: ShapeName
  stroke?: Stroke
}
export function actionLabel(note: Note) {
  if (note.chord === 'A+D') return 'Pluck A and D together · Both at fret 2'
  if (note.chord && note.stroke)
    return (
      (note.stroke === 'u' ? 'Upstroke' : note.stroke === 'D' ? 'Accented downstroke' : 'Downstroke') +
      ' · ' +
      note.chord
    )
  if (note.chord) return 'Strum ' + note.chord + ' · ' + chords[note.chord].tones.length + ' strings'
  return (
    'Play ' +
    noteName(note.midi) +
    ' · ' +
    strings[note.row] +
    ' string · ' +
    (note.fret ? 'Fret ' + note.fret : 'Open')
  )
}
export const noteLabel = (note: Note) => note.chord ?? noteName(note.midi)
export const tonesFor = (note: Note) => (note.chord ? chords[note.chord].tones : [note])
export type LessonInfo = {
  title: string
  composer: string
  bpm: number
  goal: string
  tips: string[]
  tab: string
  hold?: ShapeName
  songPart?: 'Melody' | 'Chords' | 'Picking'
  artist?: string
  genre?: string
  overdrive?: boolean
  groove?: Groove
  meter?: number
  pickup?: number
  grips?: ShapeName[]
  level: 'Beginner' | 'Intermediate'
}

// Each token is a string number, a fret, and optionally a duration in beats.
function lesson(info: LessonInfo) {
  let beats = 0
  const notes = info.tab
    .trim()
    .split(/\s+/)
    .map((token) => {
      const [digits, duration] = token.split('/')
      const chord = Object.prototype.hasOwnProperty.call(chords, digits) ? (digits as Chord) : undefined
      const bass = chord && chords[chord].tones[0]
      const row = bass?.row ?? +digits[0] - 1,
        fret = bass?.fret ?? +digits.slice(1)
      const note: Note = {
        row,
        fret,
        chord,
        grip: info.grips?.[Math.floor(beats / (info.meter ?? 4))],
        midi: tuning[row] + fret,
        beat: beats,
        length: Number(duration ?? 1),
      }
      beats += note.length
      return note
    })
  // In 6/8 the tab advances in eighth notes, three to a metronome beat.
  const stepsPerPulse = info.meter === 6 ? 3 : 1
  return {
    ...info,
    notes: info.groove ? strumPattern(notes, info.meter!, info.groove) : notes,
    beats,
    stepsPerPulse,
    secondsPerStep: 60 / info.bpm / stepsPerPulse,
    backing: [] as Note[],
  }
}
export type Lesson = ReturnType<typeof lesson>
function chordLesson(key: ShapeName) {
  const shape = chords[key]
  const { tones, positions } = shape
  const bass = strings[tones[0].row]
  const barre = positions.some((p) => p.barre)
  const placement = positions
    .map((p) => fingers[p.finger] + ' on ' + p.strings + ' at fret ' + p.fret)
    .join('. ')
  const check = tones.map((t) => String(t.row + 1) + t.fret + '/2')
  return lesson({
    title: 'Build ' + key,
    composer: `${appName} · ${shape.name}`,
    hold: key,
    level: barre || positions.length > 3 ? 'Intermediate' : 'Beginner',
    bpm: 60,
    goal: shape.name + ' · Check each string, then strum from ' + bass + '.',
    tips: [
      placement + '. Keep these fingers down throughout the exercise.',
      shape.tip,
      'Pick each of the ' +
        tones.length +
        ' strings in turn, starting on ' +
        bass +
        '. If a string buzzes, bring your fingertip closer to the fret wire. Skip any strings marked ×.',
      'At each stack, brush from ' +
        bass +
        ' through high e. Strum twice slowly, then twice with a shorter gap. Finish by letting the last chord ring.',
    ],
    tab: [...check, key + '/4', key + '/4', key + '/2', key + '/2', key + '/4'].join(' '),
  })
}
const odeA = '42 42 43 30 30 43 42 40 53 53 40 42'
const odeB = odeA + ' 40/1.5 53/0.5 53/2'
const twinkle = '53 53 30 30 32 32 30/2 43 43 42 42 40 40 53/2'
const bridge = '30 30 43 43 42 42 40/2'
const bells = '53 40 42 53'
const rush = '30/0.5 32/0.5 30/0.5 43/0.5 42 53'
export const lessons: Lesson[] = [
  lesson({
    title: 'Open Strings',
    composer: appName,
    level: 'Beginner',
    bpm: 60,
    goal: 'Find all six strings and pick one at a time.',
    tips: [
      'Sit tall with the guitar resting on your picking-side thigh. Tilt the neck slightly up and relax your shoulders. Leave your fretting hand off the strings.',
      'Hold a pick between your thumb and the side of your index finger. Use a short downstroke on the thickest string, low E. Stop before you strike the next string.',
      'Move toward the thinnest string, high e, then back. Touch the previous string lightly to stop it ringing. Each new circle needs a fresh pluck.',
    ],
    tab: '60/2 50/2 40/2 30/2 20/2 10/2 10/2 20/2 30/2 40/2 50/2 60/2',
  }),
  lesson({
    title: 'First Frets',
    composer: appName,
    level: 'Beginner',
    bpm: 64,
    goal: 'Use three fingertips to play a short phrase on the D string.',
    tips: [
      'Count four strings from the thinnest string to find D. Rest your thumb behind the neck, opposite your middle finger. Keep your wrist relaxed.',
      'Press with the tip of your index finger just before the first metal fret, on the headstock side. Pick once. If it buzzes, shift closer to the wire before adding pressure.',
      'Use your middle finger for fret 2, ring finger for fret 3. Keep them curved and close to the string. Lift them for 0.',
    ],
    tab: '40/2 41/2 42/2 43/2 43 42 41 40 40 42 43 42 40/4',
  }),
  lesson({
    title: 'Ode to Joy',
    composer: 'Ludwig van Beethoven',
    level: 'Beginner',
    bpm: 80,
    goal: 'Play a familiar melody across the A, D and G strings.',
    tips: [
      'Start on the fourth string, D. Put your middle fingertip just behind the second fret. Pick twice, then add your ring finger at fret 3.',
      'For the open G, lift the pressure on D to silence it and pick the next thinner string. Move back to D for fret 3, then fret 2 and open D.',
      'Reach your ring finger to fret 3 of the thicker A string for C. Slow down for the short notes at the ends of phrases. Let the long notes ring.',
    ],
    tab:
      odeA +
      ' 42/1.5 40/0.5 40/2 ' +
      odeB +
      ' 40 40 42 53 40 42/0.5 43/0.5 42 53 40 42/0.5 43/0.5 42 40 53 40 30/2 ' +
      odeB,
  }),
  lesson({
    title: 'Twinkle, Twinkle, Little Star',
    composer: 'Traditional',
    level: 'Beginner',
    bpm: 88,
    goal: 'Skip over a string without striking it.',
    tips: [
      'Start with your ring finger at fret 3 on A. Pick twice. Lift the pick clear of the strings, pass over D and land on open G.',
      'Place your middle fingertip at fret 2 on G for A. Keep your thumb behind the neck so you can return to D without moving your whole hand.',
      'Listen for two beats at the end of each line. Count the second beat quietly before you pick again.',
    ],
    tab: [twinkle, bridge, bridge, twinkle].join(' '),
  }),
  lesson({
    title: 'Frère Jacques',
    composer: 'Traditional',
    level: 'Intermediate',
    bpm: 100,
    goal: 'Alternate downstrokes and upstrokes through a faster passage.',
    tips: [
      'Keep your ring finger near fret 3 of the A string and middle finger over fret 2 of D. Move from your wrist in small strokes.',
      'In the quick passage play open G with a downstroke, fret 2 with an upstroke, then open G down. Cross to fret 3 of D on the upstroke.',
      'Count “one and two and” for the four quick notes. Start at half speed and increase only when each note rings clearly. Finish by alternating fret 3 on A and fret 3 on low E.',
    ],
    tab: [bells, bells, '42 43 30/2 42 43 30/2', rush, rush, '53 63 53/2 53 63 53/2'].join(' '),
  }),

  lesson({
    title: 'Build an Em chord',
    composer: `${appName} · Chord shapes`,
    bpm: 60,
    level: 'Beginner',
    hold: 'Em',
    goal: 'Hold Em, pluck A and D together, then strum all six strings.',
    tips: [
      'Hold both fingers down throughout. Put your middle finger on the A string at fret 2 and your ring finger on D at fret 2. Pick A once, then D once.',
      'At A+D, pluck both strings together with your picking thumb and index finger. Repeat at the next stack. You should hear B and E ringing together.',
      'Check the six strings one at a time, from low E to high e. Curve your ring finger so the open G rings clearly. G is what gives this chord its minor sound.',
      'At each Em stack, brush across all six strings in one downstroke starting on low E. Let the whole chord ring before the second strum.',
    ],
    tab: '52/2 42/2 A+D/2 A+D/2 60 52 42 30 20 10/3 Em/4 Em/4',
  }),
  lesson({
    title: 'Strum Em',
    composer: `${appName} · Open chords`,
    bpm: 60,
    level: 'Beginner',
    goal: 'Brush all six strings in one smooth E minor downstroke.',
    tips: [
      'Hold the Em shape from the previous lesson. Keep your middle and ring fingers curved at fret 2, with the other strings open.',
      'Relax your picking wrist. Let just the tip of the pick brush across all six strings from thick to thin in one motion.',
      'Count one, two, three, four. Start with one strum on beat one, then play on one and three. Finish with four even downstrokes. Let the strings ring between strokes.',
    ],
    tab: 'Em/4 Em/4 Em/2 Em/2 Em/2 Em/2 Em Em Em Em Em/4',
  }),
  lesson({
    title: 'Em to Am',
    composer: `${appName} · Chord changes`,
    bpm: 64,
    level: 'Beginner',
    goal: 'Move two fingers together and skip low E for A minor.',
    tips: [
      'Start with Em. Move your middle and ring fingers together one string toward the floor to D and G at fret 2.',
      'Add your index finger to B at fret 1. Keep high e open. Start the Am downstroke on A, skipping the thickest string.',
      'On beat four, prepare the move back. Lift your index and shift the pair up one string. Play all six for Em.',
    ],
    tab: 'Em/4 Am/4 Em/4 Am/4 Em/2 Em/2 Am/2 Am/2 Em/2 Am/2 Em/4',
  }),
  lesson({
    title: 'Am to C',
    composer: `${appName} · Chord changes`,
    bpm: 68,
    level: 'Beginner',
    goal: 'Keep two fingers planted as you move into C major.',
    tips: [
      'Hold Am. Leave the index on B at fret 1 and the middle finger on D at fret 2.',
      'Reach your ring finger from G at fret 2 to A at fret 3. The G string must now ring open. Try each string separately if it sounds dull.',
      'Begin both downstrokes on A. Keep the low E quiet. Try changing only the ring finger between strums.',
    ],
    tab: 'Am/4 C/4 Am/4 C/4 Am/2 C/2 Am/2 C/2 C C C C Am/4',
  }),
  lesson({
    title: 'G to D',
    composer: `${appName} · Chord changes`,
    bpm: 68,
    level: 'Beginner',
    goal: 'Learn two major chords and change the starting string.',
    tips: [
      'For G, put your middle finger on low E at fret 3, index on A at fret 2 and ring finger on high e at fret 3. Strum all six.',
      'For D, form a triangle. Index on G at fret 2, ring on B at fret 3 and middle on high e at fret 2. Start on open D.',
      'Watch the picking hand as you change. Skip the two thickest strings for D. Return to low E for G.',
    ],
    tab: 'G/4 G/4 D/4 D/4 G/4 D/4 G/2 G/2 D/2 D/2 G/4',
  }),
  lesson({
    title: 'Sunday Morning',
    composer: `${appName} · Four-chord song`,
    bpm: 80,
    level: 'Intermediate',
    goal: 'Play a complete G, D, Em and C accompaniment.',
    tips: [
      'Start with one downstroke per bar. Count four beats out loud and name the next chord on beat four.',
      'When the rhythm doubles, strum on beats one and three. Start on low E for G and Em, on D for D, and on A for C.',
      'Loop the change that slows you down. Finish with four downstrokes per bar, giving beat one a little more weight.',
    ],
    tab: 'G/4 D/4 Em/4 C/4 G/2 G/2 D/2 D/2 Em/2 Em/2 C/2 C/2 G G G G D D D D Em Em Em Em C C C C G/4',
  }),
  lesson({
    title: 'Mary Had a Little Lamb',
    composer: 'Traditional',
    bpm: 76,
    level: 'Beginner',
    goal: 'Play a three-string melody with repeated notes and rests between phrases.',
    tips: [
      'Start with your middle finger on D at fret 2. Lift to open D, then move your ring finger to A at fret 3.',
      'For repeated notes, keep your fingertip planted and pick again each time the number arrives.',
      'Play the first line slowly. Leave space for the two-beat notes, then put the two lines together.',
    ],
    tab: '42 40 53 40 42 42 42/2 40 40 40/2 42 30 30/2 42 40 53 40 42 42 42 42 40 40 42 40 53/4',
  }),
  lesson({
    title: 'C major scale',
    composer: `${appName} · Technique`,
    bpm: 84,
    level: 'Beginner',
    goal: 'Connect five strings in the open position and return to C.',
    tips: [
      'Start on the A string at fret 3 with your ring finger. Play open D, then middle at fret 2 and ring at fret 3.',
      'Play open G, then middle at fret 2. Move to open B and put your index on B at fret 1 for the higher C.',
      'Continue to D and high e, then reverse the path. Alternate down and up strokes. Slow the loop until your hands move together.',
    ],
    tab: '53 40 42 43 30 32 20 21 23 10/2 23 21 20 32 30 43 42 40 53/4',
  }),
  ...songs.map(lesson),
  ...Object.keys(chords)
    .filter(
      (k): k is ShapeName =>
        k !== 'A+D' && k !== 'Em' && !Object.prototype.hasOwnProperty.call(powerChords, k),
    )
    .map(chordLesson),
  // Append tracks to preserve lesson numbers and saved scores.
  ...songbook.map(lesson),
  ...moreSongs.map(lesson),
  ...metalSongs.map(lesson),
]

// The melody is a listening guide only. Align its first full bar with
// beat zero of the accompaniment without introducing extra scored events.
for (const song of lessons) {
  if (song.songPart !== 'Chords') continue
  const lead = lessons.find((other) => other.title === song.title && other !== song)!
  song.backing = lead.notes.map((n) => ({ ...n, beat: n.beat - (lead.pickup ?? 0) }))
}

export type Section = { first: number; last: number }
export function sectionOf(song: Lesson, range: Section | null): Lesson {
  if (!range) return song
  const { first, last } = range
  if (
    !Number.isInteger(first) ||
    !Number.isInteger(last) ||
    first < 0 ||
    last < first ||
    last >= song.notes.length
  )
    throw new RangeError('Invalid section')
  const offset = song.notes[first].beat
  const notes = song.notes.slice(first, last + 1).map((n) => ({ ...n, beat: n.beat - offset }))
  const end = notes[notes.length - 1]
  const backing = song.backing
    .filter((n) => n.beat >= offset && n.beat < end.beat + end.length)
    .map((n) => ({
      ...n,
      beat: n.beat - offset,
      length: Math.min(n.length, end.beat + end.length - n.beat),
    }))
  return { ...song, notes, backing, pickup: (song.pickup ?? 0) - offset, beats: end.beat + end.length }
}

// In untimed practice, selecting any part of a held note goes to its onset.
export function noteAt(song: Lesson, beat: number) {
  let low = 0,
    high = song.notes.length
  while (low < high) {
    const mid = (low + high) >>> 1
    if (song.notes[mid].beat <= beat) low = mid + 1
    else high = mid
  }
  return Math.max(0, low - 1)
}
