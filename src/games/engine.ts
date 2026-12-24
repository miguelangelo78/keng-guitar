import { lessons, noteName, strings, tuning, type Chord } from '../music'
import { games, type Game } from './catalog'

export type Tone = number | Chord
export const nameOf = (t: Tone) => (typeof t === 'number' ? noteName(t) : t)
export function fingering(pitch: number) {
  const row = tuning.findIndex((m) => m <= pitch)
  const fret = pitch - tuning[row]
  return {
    row,
    fret,
    text:
      (row === 5 ? 'Low E' : row === 0 ? 'High e' : strings[row]) +
      ' · ' +
      (fret ? 'fret ' + fret : 'open'),
  }
}
export const open = [40, 45, 50, 55, 59, 64]
const scales = [
  [40, 45, 50, 55],
  [45, 50, 55, 59, 64],
  [40, 45, 50, 55, 59, 64],
  [40, 43, 45, 48, 50, 52, 55],
  [45, 47, 48, 50, 52, 53, 55, 57],
  [52, 54, 55, 57, 59, 60, 62, 64],
]
const chords: Chord[][] = [
  ['Em', 'Am', 'C'],
  ['Am', 'C', 'G', 'D'],
  ['G', 'D', 'Em', 'C', 'Am'],
  ['E5', 'G5', 'A5', 'D5', 'B5'],
  ['Em', 'C', 'G', 'D', 'Am', 'B7'],
  ['E5', 'F#5', 'G5', 'A5', 'B5', 'D5'],
]
export const gemColors = ['#60e9c1', '#ff91bf', '#ffd371', '#9388ff']
export const relics = {
  blade: ['Firebrand', '+1 strike damage'],
  shell: ['Stone skin', 'Block 1 damage each turn'],
  bloom: ['Bloodroot', 'Heal 2 after each victory'],
  spark: ['Storm glass', 'Start battles charged'],
  thorn: ['Briar ring', 'Guard deals 2 damage'],
  heart: ['Heartstone', 'Gain 5 health now and raise the limit by 5'],
}
export type Relic = keyof typeof relics
export type Route = 'Den' | 'Elite' | 'Spring' | 'Shrine' | 'Keeper'
export const routeText: Record<Route, string> = {
  Den: 'Fight a creature for one relic.',
  Elite: 'A stronger foe. Take two relics.',
  Spring: 'Restore 6 health and skip combat.',
  Shrine: 'Trade 2 health for a relic.',
  Keeper: 'Defeat the keeper to clear this depth.',
}
export type Edge = [number, number]
const paths = [
  [0, 1, 2, 3, 0],
  [0, 1, 2, 0, 3, 4, 0],
  [0, 1, 2, 3, 0, 2, 4, 3],
  [0, 2, 4, 1, 3, 0, 1, 2],
  [0, 1, 2, 0, 3, 4, 5, 3, 1, 4],
  [0, 1, 3, 5, 0, 2, 4, 1, 5, 2, 3, 4, 0],
]
const reefs = [
  ['...D.', '.#.#.', '...#.', '.#...', 'D..#X'],
  ['.#..D', '.#.#.', 'D..#.', '.#O..', '..D#X'],
  ['..#..D', '.#..#.', 'D#.O..', '...##.', '.#D..X'],
  ['..D#..', '.#.#D.', '.#...#', 'O..#..', '.#.#D.', 'D#...X'],
  ['.#..D.', '...##.', '##D..O', 'D..##.', '.#..D.', '..D#.X'],
  ['..#..D.', '.#.D##.', 'D#...O.', '..#.#.#', '.#D.#D.', '...#..X'],
]
export const directions = ['Up', 'Right', 'Down', 'Left']
export const vectors = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
]
export const gemHeight = 6
export function gateHeight(pitch: number, other: number) {
  return 230 - (pitch - 40) * 7 + (pitch > other ? -22 : 22)
}

type Deep = {
  kind: 'deep'
  room: number
  depth: number
  phase: 'route' | 'battle' | 'loot'
  routes: Route[]
  route: Route
  relics: Relic[]
  loot: Relic[]
  picks: number
  hp: number
  max: number
  foe: number
  total: number
  intent: number
  charged: boolean
  turn: number
  enemy: string
  pair: Tone[]
}
export type World =
  | Deep
  | {
      kind: 'forge'
      sections: number
      goal: number
      heat: number
      inlays: number
      budget: number
      pattern: Chord[]
    }
  | {
      kind: 'flight'
      gates: number
      goal: number
      fuel: number
      suns: number
      lane: number
      altitude: number
      course: { sun: number; cell: number; cost: number }[]
    }
  | { kind: 'echo'; sequence: number[]; size: number; lock: number; step: number; cue: number }
  | {
      kind: 'pulse'
      track: (Tone | null)[]
      slot: number
      tempo: number
      landed: number
      broken: number
      need: number
      history: boolean[]
    }
  | { kind: 'stars'; edges: Edge[]; trail: number[]; nodes: number[] }
  | { kind: 'siege'; phases: Tone[][]; phase: number; step: number; shield: boolean; charge: number }
  | {
      kind: 'reef'
      map: string[]
      pos: number
      divers: number[]
      air: number
      goal: number
      bubbles: number[]
    }
  | {
      kind: 'signal'
      links: number[][]
      lamps: boolean[]
      history: number[]
      budget: number
      keys: Chord[]
    }
  | {
      kind: 'gems'
      board: number[][]
      queue: number[]
      cleared: number
      goal: number
      swaps: number
      chain: number
      keys: number[]
    }
export type Run = {
  id: Game
  level: number
  hard: boolean
  seed: number
  world: World
  outcome: 'won' | 'lost' | null
  points: number
  hits: number
  misses: number
  streak: number
  best: number
  assists: number
  lives: number
  turn: number
  feedback: string
  bad: boolean
  errors: Tone[]
}
export type Option = { tone: Tone; label: string; value: number }
const pick = (tone: Tone, label: string, value: number): Option => ({ tone, label, value })
function rand(r: { seed: number }, n: number) {
  r.seed = (Math.imul(1664525, r.seed) + 1013904223) >>> 0
  return Math.floor((r.seed / 4294967296) * n)
}
function shuffle<T>(r: { seed: number }, items: T[]) {
  const list = items.slice()
  for (let i = list.length - 1; i > 0; i--) {
    const j = rand(r, i + 1)
    ;[list[i], list[j]] = [list[j], list[i]]
  }
  return list
}
export function start(
  id: Game,
  level = 1,
  hard = false,
  seed = Math.floor(Math.random() * 4294967296),
): Run {
  const random = { seed }
  const l = level - 1,
    n = scales[l],
    c = chords[l]
  function init(): World {
    switch (id) {
      case 'deep':
        return {
          kind: id,
          room: 1,
          depth: 5 + Math.floor(level / 2),
          phase: 'route',
          routes: ['Den', 'Elite'],
          route: 'Den',
          relics: [],
          loot: [],
          picks: 0,
          hp: hard ? 10 : 14,
          max: hard ? 10 : 14,
          foe: 0,
          total: 0,
          intent: 0,
          charged: false,
          turn: 0,
          enemy: '',
          pair: [],
        }
      case 'forge': {
        const goal = 8 + l * 2
        return {
          kind: id,
          goal,
          sections: 0,
          heat: 0,
          inlays: 0,
          budget: goal + Math.ceil((goal * 2.5) / 4) + 2,
          pattern: Array.from({ length: goal + 1 }, (_, i) => c[i % (level === 1 ? 2 : c.length)]),
        }
      }
      case 'flight': {
        const gates = 10 + l * 2
        return {
          kind: id,
          gates,
          goal: 6 + l,
          fuel: 6,
          suns: 0,
          lane: 1,
          altitude: 145,
          course: Array.from({ length: gates }, () => {
            const [sun, cell] = shuffle(random, n)
            return { sun, cell, cost: 1 + rand(random, level > 3 ? 3 : 2) }
          }),
        }
      }
      case 'echo':
        return {
          kind: id,
          sequence: Array.from({ length: 4 + l }, () => n[rand(random, n.length)]),
          size: 2 + l,
          lock: 1,
          step: 0,
          cue: 1,
        }
      case 'pulse': {
        const track = Array.from({ length: 16 + 4 * l }, (_, i) =>
          l > 0 && (i + 1) % (l > 2 ? 5 : 4) === 0
            ? null
            : l >= 4
              ? c[Math.floor(i / 4) % c.length]
              : n[Math.floor(i / 4) % level],
        )
        return {
          kind: id,
          track,
          tempo: [60, 72, 84, 96, 76, 92][l],
          slot: 0,
          landed: 0,
          broken: 0,
          need: Math.ceil(track.filter((x) => x !== null).length * 0.75),
          history: [],
        }
      }
      case 'stars': {
        const path = paths[l]
        return {
          kind: id,
          edges: path.slice(1).map((v, i) => [path[i], v]),
          trail: [0],
          nodes: (level === 1 ? [40, 55, 59, 64] : n).slice(0, Math.max(...path) + 1),
        }
      }
      case 'siege': {
        const song = lessons.find(
          (s) => s.title === games.siege.levels[l].replace(' II', '') && s.songPart === 'Melody',
        )!
        const offset = l >= 4 ? 16 : 0
        const riff = song.notes.slice(offset, offset + 8 + 2 * l).map((t) => t.midi)
        const pool: Chord[] = [
          ['B5', 'D5', 'E5', 'G5'],
          ['E5', 'G5', 'F#5', 'E5'],
          ['A5', 'F5', 'G5', 'C5'],
          ['F#5', 'D5', 'A5', 'E5'],
        ][l % 4] as Chord[]
        return {
          kind: id,
          phases: [riff.slice(0, 8), [...pool, ...pool.slice(0, l)], riff],
          phase: 0,
          step: 0,
          shield: false,
          charge: 0,
        }
      }
      case 'reef': {
        const map = reefs[l],
          cells = [...map.join('')]
        const find = (token: string) => cells.flatMap((x, i) => (x === token ? [i] : []))
        const divers = find('D')
        return {
          kind: id,
          map,
          pos: 0,
          divers,
          air: [22, 20, 23, 25, 27, 26][l] - (hard ? 3 : 0),
          goal: divers.length,
          bubbles: find('O'),
        }
      }
      case 'signal': {
        const keys = c.slice(0, [3, 4, 5, 5, 6, 6][l])
        // Each new layout is a reversible scramble. Avoid short solutions
        // by using a full-rank switch layout for each circuit.
        const extra = [[], [], ['04'], ['03', '14'], ['02', '05'], ['03', '05', '14']][l]
        const links = keys.map((_, i) =>
          keys.flatMap((_, j) =>
            Math.abs(i - j) <= 1 || extra.includes('' + Math.min(i, j) + Math.max(i, j)) ? [j] : [],
          ),
        )
        const lamps = keys.map(() => true)
        const moves = shuffle(
          random,
          keys.map((_, i) => i),
        ).slice(0, [2, 2, 3, 3, 4, 5][l])
        for (const i of moves) for (const j of links[i]) lamps[j] = !lamps[j]
        return { kind: id, links, lamps, keys, budget: moves.length + (hard ? 1 : 4), history: [] }
      }
      case 'gems': {
        const keys = open.slice(0, 4 + Math.floor(l / 2))
        const board: number[][] = []
        for (let i = 0; i < keys.length; i++) {
          const column: number[] = []
          for (let y = 0; y < 2; y++) {
            const choices = [0, 1, 2].filter(
              (color) => color !== column[0] && color !== board[i - 1]?.[y],
            )
            column.push(choices[rand(random, choices.length)])
          }
          board.push(column)
        }
        return {
          kind: id,
          board,
          queue: shuffle(random, [0, 1, 2, 0, 1, 2]),
          cleared: 0,
          goal: 9 + 3 * l,
          swaps: hard ? 1 : 3,
          chain: 0,
          keys,
        }
      }
    }
  }
  const world = init()
  return {
    id,
    level,
    hard,
    seed: random.seed,
    world,
    outcome: null,
    points: 0,
    hits: 0,
    misses: 0,
    streak: 0,
    best: 0,
    assists: 0,
    lives: 3,
    turn: 0,
    feedback: '',
    bad: false,
    errors: [],
  }
}

export function used(w: Extract<World, { kind: 'stars' }>, a: number, b: number) {
  return w.trail.some(
    (v, i) => i > 0 && ((v === a && w.trail[i - 1] === b) || (v === b && w.trail[i - 1] === a)),
  )
}
export function getOptions(r: Run): Option[] {
  const w = r.world
  if (r.outcome) return []
  switch (w.kind) {
    case 'deep':
      if (w.phase !== 'battle') return []
      return [
        pick(w.pair[0], 'Strike · ' + damage(w) + ' dmg', 0),
        ...(w.charged ? [] : [pick(w.pair[1], 'Guard · block 4', 1)]),
      ]
    case 'forge': {
      const strike = w.pattern[w.sections],
        cool = w.pattern[w.sections + 1]
      const add = 2 + ((w.sections + r.level) % 2)
      return [
        pick(strike, 'Strike · +' + add + ' heat', add),
        ...(w.heat && cool !== strike ? [pick(cool, 'Quench · −4 heat', -4)] : []),
      ]
    }
    case 'flight': {
      const g = w.course[w.lane - 1]
      return [pick(g.sun, 'Sun · −' + g.cost + ' fuel', 0), pick(g.cell, 'Refuel · +3', 1)]
    }
    case 'echo':
      return scales[r.level - 1].map((t, i) => pick(t, 'Key ' + (i + 1), i))
    case 'pulse': {
      const t = w.track[w.slot]
      return t === null ? [] : [pick(t, 'On the beat', 0)]
    }
    case 'stars': {
      const last = w.trail[w.trail.length - 1]!
      return w.edges.flatMap(([a, b]) => {
        if ((a !== last && b !== last) || used(w, a, b)) return []
        const next = last === a ? b : a
        return [pick(w.nodes[next], 'Star ' + (next + 1), next)]
      })
    }
    case 'siege':
      return [
        pick(w.phases[w.phase][w.step], ['Break armor', 'Shatter shield', 'Finish riff'][w.phase], 0),
      ]
    case 'reef': {
      const width = w.map[0].length
      return vectors.flatMap(([dx, dy], i) => {
        const x = (w.pos % width) + dx,
          y = Math.floor(w.pos / width) + dy
        if (!w.map[y]?.[x] || w.map[y][x] === '#') return []
        return [pick(scales[r.level - 1][i], directions[i], x + y * width)]
      })
    }
    case 'signal':
      return w.keys.map((c, i) => pick(c, 'Flip ' + w.links[i].map((x) => x + 1).join('·'), i))
    case 'gems':
      return w.keys.flatMap((t, i) =>
        w.board[i].length < gemHeight ? [pick(t, 'Column ' + (i + 1), i)] : [],
      )
  }
}
export function expected(r: Run): Tone | undefined {
  const w = r.world
  if (w.kind === 'echo') return w.sequence[w.step]
  if (w.kind === 'forge') return getOptions(r).find((x) => x.value + w.heat <= 8)?.tone
  const options = getOptions(r)
  return options.length === 1 ? options[0].tone : undefined
}
export function interval(r: Run) {
  const w = r.world
  if (w.kind === 'pulse') return 60 / (w.tempo * (r.hard ? 1.25 : 1))
  if (!r.hard) return 0
  if ((w.kind === 'deep' && w.phase !== 'battle') || (w.kind === 'stars' && !getOptions(r).length))
    return 0
  const base = {
    deep: 7,
    flight: 4,
    forge: 6,
    echo: 5,
    stars: 8,
    siege: 4,
    reef: 7,
    signal: 10,
    gems: 6,
  }[w.kind]
  return base * (1 - (r.level - 1) * 0.095)
}
function damage(w: Deep) {
  return (w.charged ? 5 : 2) + (w.relics.includes('blade') ? 1 : 0)
}
function encounter(r: Run, w: Deep, route: Route) {
  w.route = route
  w.phase = 'battle'
  w.foe = w.total = route === 'Keeper' ? 12 + 2 * r.level : route === 'Elite' ? 8 + r.level : 4 + r.level
  w.enemy =
    route === 'Keeper'
      ? 'The keeper'
      : (route === 'Elite' ? 'Elder ' : '') + ['Wraith', 'Mimic', 'Stone bat', 'Watcher'][rand(r, 4)]
  w.charged = w.relics.includes('spark')
  w.turn = 0
  intent(r, w)
}
export function forecast(w: Deep, level: number, offset: number) {
  const pattern = w.enemy.endsWith('Watcher')
    ? [0, 1, 4]
    : w.enemy.endsWith('Mimic')
      ? [3, 0]
      : w.enemy.endsWith('Stone bat')
        ? [1, 2, 1]
        : w.route === 'Keeper'
          ? [3, 1, 2, 3]
          : null
  if (!pattern) return undefined
  return pattern[(w.turn + offset) % pattern.length] + (w.route === 'Den' ? 0 : 1) + (level >= 5 ? 1 : 0)
}
function intent(r: Run, w: Deep) {
  w.intent = forecast(w, r.level, 0) ?? rand(r, 4) + (w.route === 'Den' ? 0 : 1) + (r.level >= 5 ? 1 : 0)
  const pool = w.room % 2 === 0 || w.route === 'Keeper' ? chords[r.level - 1] : scales[r.level - 1]
  w.pair = shuffle<Tone>(r, pool).slice(0, 2)
}
function loot(r: Run, w: Deep, count: number) {
  const available = shuffle(
    r,
    (Object.keys(relics) as Relic[]).filter((k) => !w.relics.includes(k)),
  )
  w.loot = available.slice(0, 3)
  w.picks = Math.min(count, available.length)
  if (w.picks) w.phase = 'loot'
  else advanceRoom(r, w)
}
function advanceRoom(r: Run, w: Deep) {
  w.room++
  if (w.room === w.depth) encounter(r, w, 'Keeper')
  else {
    w.phase = 'route'
    w.routes = ['Den', shuffle<Route>(r, ['Elite', 'Spring', 'Shrine'])[0]]
  }
}
// Runs contain only serializable game state, including in saved games.
function copyRun(run: Run): Run {
  return typeof structuredClone === 'function' ? structuredClone(run) : JSON.parse(JSON.stringify(run))
}
export function choosePath(r: Run, index: number): Run {
  const s = copyRun(r),
    w = s.world
  if (w.kind !== 'deep' || s.outcome) return r
  if (w.phase === 'loot') {
    const item = w.loot[index]
    if (!item) return r
    w.relics.push(item)
    w.loot.splice(index, 1)
    if (item === 'heart') {
      w.max += 5
      w.hp += 5
    }
    s.feedback = 'Equipped ' + relics[item][0]
    if (!--w.picks) advanceRoom(s, w)
  } else if (w.phase === 'route') {
    const route = w.routes[index]
    if (!route) return r
    if (route === 'Spring') {
      w.hp = Math.min(w.max, w.hp + 6)
      advanceRoom(s, w)
    } else if (route === 'Shrine') {
      if (w.hp <= 2) return r
      w.hp -= 2
      loot(s, w, 1)
    } else encounter(s, w, route)
    s.feedback = route === 'Spring' ? 'Restored health' : route + ' entered'
  } else return r
  s.turn++
  s.bad = false
  return s
}

function cascade(w: Extract<World, { kind: 'gems' }>) {
  w.chain = 0
  let count = 0
  for (;;) {
    const seen = new Set<number>(),
      clear = new Set<number>()
    w.board.forEach((column, x) =>
      column.forEach((gem, y) => {
        const group: number[] = []
        function visit(i: number, j: number) {
          const key = i * gemHeight + j
          if (w.board[i]?.[j] !== gem || seen.has(key)) return
          seen.add(key)
          group.push(key)
          for (const [dx, dy] of vectors) visit(i + dx, j + dy)
        }
        visit(x, y)
        if (group.length >= 3) for (const key of group) clear.add(key)
      }),
    )
    if (!clear.size) break
    w.board = w.board.map((col, i) => col.filter((_, j) => !clear.has(i * gemHeight + j)))
    w.chain++
    count += clear.size
  }
  w.cleared += count
  return count
}
export function utility(r: Run): Run {
  const s = copyRun(r),
    w = s.world
  if (s.outcome) return r
  if (w.kind === 'signal' && w.history.length) {
    const i = w.history.pop()!
    for (const j of w.links[i]) w.lamps[j] = !w.lamps[j]
    s.points = 100 * w.lamps.filter(Boolean).length
  } else if (w.kind === 'stars' && w.trail.length > 1) {
    w.trail.pop()
    s.points -= 100
  } else if (w.kind === 'gems' && w.swaps) {
    w.swaps--
    ;[w.queue[0], w.queue[1]] = [w.queue[1], w.queue[0]]
  } else if (w.kind === 'echo') {
    w.cue++
    w.step = 0
    s.points = (w.lock - 1) * 500
  } else return r
  if (w.kind !== 'gems') {
    s.assists++
    s.streak = 0
  }
  s.turn++
  s.feedback = ''
  s.bad = false
  return s
}
export function grade(r: Run) {
  const accuracy = Math.round((100 * r.hits) / Math.max(1, r.hits + r.misses))
  const stars = r.outcome !== 'won' ? 0 : !r.assists && !r.misses ? 3 : accuracy >= 90 ? 2 : 1
  return { accuracy, stars }
}
export function resolve(r: Run, tone: Tone | null): Run {
  if (r.outcome) return r
  const options = getOptions(r)
  if (!options.length && r.world.kind !== 'pulse') return r
  const s = copyRun(r),
    w = s.world
  const option = options.find((o) => o.tone === tone)
  const rest = w.kind === 'pulse' && w.track[w.slot] === null
  const ok = rest ? tone === null : !!option && (w.kind !== 'echo' || tone === w.sequence[w.step])
  s.turn++
  s.bad = !ok
  if (!ok) {
    s.streak = 0
    s.misses++
    const target = expected(r) ?? options[0]?.tone
    if (target !== undefined && !s.errors.includes(target)) s.errors.push(target)
    s.feedback = rest
      ? 'Coast through the hollow beat'
      : (tone === null
          ? 'Time up'
          : tone === -1
            ? 'Check tuning'
            : tone === -2
              ? 'Unclear chord'
              : 'Heard ' + nameOf(tone)) +
        ' · ' +
        (options.length === 1 ? 'Play ' + nameOf(target!) : 'Try again')
    if (w.kind === 'echo') {
      w.step = 0
      s.points = (w.lock - 1) * 500
    }
    if (w.kind === 'deep') {
      const hurt = Math.max(1, w.intent - (w.relics.includes('shell') ? 1 : 0))
      w.hp -= hurt
      s.feedback += ' · Lost ' + hurt + ' HP'
      if (w.hp <= 0) s.outcome = 'lost'
      return s
    }
    if (w.kind === 'flight' && s.hard) {
      w.fuel--
      w.lane++
      if (w.fuel < 0 || w.lane > w.gates) {
        s.outcome = w.fuel >= 0 && w.suns >= w.goal ? 'won' : 'lost'
        if (s.outcome === 'lost') s.feedback = w.fuel < 0 ? 'Out of fuel' : 'Too few suns'
      }
      return s
    }
    if (w.kind === 'siege') w.charge = 0
    if (w.kind !== 'pulse') {
      if (w.kind === 'siege' && w.shield) {
        w.shield = false
        s.feedback += ' · Shield absorbed'
      } else if (s.hard && --s.lives === 0) s.outcome = 'lost'
      return s
    }
  } else {
    if (!rest) {
      s.hits++
      s.streak++
      s.best = Math.max(s.best, s.streak) // Reversible puzzles score progress instead of rewarding repeated inputs.
      if (!['stars', 'signal', 'reef', 'echo', 'gems', 'forge'].includes(w.kind))
        s.points += 100 + Math.min(10, s.streak - 1) * 10
    }
    s.feedback = rest ? 'Clean rest' : 'Correct · ' + nameOf(tone!)
  }
  const action = option?.value ?? 0
  switch (w.kind) {
    case 'deep': {
      const guarding = action === 1
      const hit = guarding ? (w.relics.includes('thorn') ? 2 : 0) : damage(w)
      w.foe = Math.max(0, w.foe - hit)
      w.charged = guarding
      w.turn++
      if (w.foe === 0) {
        s.points += w.route === 'Elite' ? 500 : 200
        s.feedback = w.enemy + ' defeated'
        if (w.route === 'Keeper') s.outcome = 'won'
        else {
          if (w.relics.includes('bloom')) w.hp = Math.min(w.max, w.hp + 2)
          loot(s, w, w.route === 'Elite' ? 2 : 1)
        }
      } else {
        const hurt = Math.max(0, w.intent - (guarding ? 4 : 0) - (w.relics.includes('shell') ? 1 : 0))
        w.hp -= hurt
        s.feedback =
          (guarding ? 'Charged strike ready' : 'Dealt ' + hit) +
          (hurt ? ' · Lost ' + hurt + ' HP' : ' · No damage taken')
        if (w.hp <= 0) s.outcome = 'lost'
        else intent(s, w)
      }
      break
    }
    case 'forge':
      w.heat = Math.max(0, w.heat + action)
      w.budget--
      if (w.heat > 8) {
        s.outcome = 'lost'
        s.feedback = 'Overheated · the steel cracked'
        break
      }
      if (action > 0) {
        w.sections++
        s.points += 100
        if (w.heat >= 6) {
          w.inlays++
          s.points += 200
          s.feedback = 'Gold inlay · +200'
        }
      } else s.feedback = 'Quenched · cooled the metal'
      if (w.sections === w.goal) s.outcome = 'won'
      else if (!w.budget) {
        s.outcome = 'lost'
        s.feedback = 'Out of moves'
      }
      break
    case 'flight': {
      const g = w.course[w.lane - 1]
      w.altitude = action === 0 ? gateHeight(g.sun, g.cell) : gateHeight(g.cell, g.sun)
      if (action === 0) {
        w.fuel -= g.cost
        w.suns++
        s.points += 100
      } else w.fuel = Math.min(9, w.fuel + 3)
      w.lane++
      if (w.fuel < 0) {
        s.outcome = 'lost'
        s.feedback = 'Out of fuel'
      } else if (w.lane > w.gates) {
        s.outcome = w.suns >= w.goal ? 'won' : 'lost'
        if (s.outcome === 'lost') s.feedback = 'Too few suns'
      }
      break
    }
    case 'echo':
      s.points = (w.lock - 1) * 500 + Math.round((500 * (w.step + 1)) / w.size)
      if (++w.step === w.size) {
        if (w.lock === 3) s.outcome = 'won'
        else {
          w.lock++
          w.step = 0
          w.size++
          w.cue++
          s.feedback = 'Lock opened'
        }
      }
      break
    case 'pulse':
      w.history.push(ok)
      if (ok && !rest) w.landed++
      if (rest && !ok) w.broken++
      if (++w.slot === w.track.length) {
        s.outcome = w.landed - w.broken >= w.need ? 'won' : 'lost'
        if (s.outcome === 'lost') s.feedback = 'Track ended · ' + w.broken + ' broken rests'
      }
      break
    case 'stars':
      w.trail.push(action)
      s.points += 100
      if (w.trail.length === w.edges.length + 1) s.outcome = 'won'
      else if (!getOptions(s).length) {
        s.feedback = 'Dead end · undo a step'
        s.bad = true
      }
      break
    case 'siege':
      if (++w.charge === 5) {
        w.shield = true
        w.charge = 0
      }
      if (++w.step === w.phases[w.phase].length) {
        if (w.phase === 2) s.outcome = 'won'
        else {
          w.phase++
          w.step = 0
          s.feedback = w.phase === 1 ? 'Armor destroyed' : 'Shield shattered'
        }
      }
      break
    case 'reef':
      w.pos = action
      w.air--
      if (w.divers.includes(action)) {
        w.divers = w.divers.filter((n) => n !== action)
        s.points += 250
        s.feedback = 'Diver rescued'
      }
      if (w.bubbles.includes(action)) {
        w.bubbles = w.bubbles.filter((n) => n !== action)
        w.air += 3
        s.feedback = 'Air tank · +3'
      }
      if (!w.divers.length && action === w.map.join('').indexOf('X')) s.outcome = 'won'
      else if (!w.air) {
        s.outcome = 'lost'
        s.feedback = 'Oxygen depleted'
      }
      break
    case 'signal':
      for (const j of w.links[action]) w.lamps[j] = !w.lamps[j]
      w.history.push(action)
      s.points = 100 * w.lamps.filter(Boolean).length
      if (w.lamps.every(Boolean)) s.outcome = 'won'
      else if (w.history.length >= w.budget) {
        s.outcome = 'lost'
        s.feedback = 'Move limit reached'
      }
      break
    case 'gems': {
      w.board[action].push(w.queue.shift()!)
      w.queue.push(rand(s, s.level > 3 ? 4 : 3))
      const count = cascade(w)
      if (count) {
        s.points += count * 100 * w.chain
        s.feedback = count + ' cleared' + (w.chain > 1 ? ' · ' + w.chain + '× chain' : '')
      }
      if (w.cleared >= w.goal) s.outcome = 'won'
      else if (w.board.every((col) => col.length === gemHeight)) {
        s.outcome = 'lost'
        s.feedback = 'Board full'
      }
      break
    }
  }
  if (s.outcome === 'won') {
    if (w.kind === 'reef') s.points += 50 * w.air
    if (w.kind === 'signal') s.points += 100 * (w.budget - w.history.length)
    if (w.kind === 'forge') s.points += 50 * w.budget
    if (w.kind === 'deep') s.points += 100 * w.hp
    s.points = Math.max(1, s.points - 25 * (s.assists + s.misses))
  }
  return s
}

export function describe(r: Run): [string, string, string] {
  const w = r.world
  switch (w.kind) {
    case 'forge':
      return [
        'Heat ' +
          w.heat +
          ' / 8 · ' +
          (w.heat + 2 + ((w.sections + r.level) % 2) > 8 ? 'Quench now' : 'Forge the blade'),
        w.sections + ' / ' + w.goal + ' sections',
        w.budget + ' moves · ' + w.inlays + ' inlays',
      ]
    case 'flight':
      return [
        'Choose a gate · collect ' + w.goal + ' suns',
        'Gate ' + Math.min(w.lane, w.gates) + ' / ' + w.gates,
        w.suns + ' suns · ' + w.fuel + ' fuel',
      ]
    case 'echo':
      return ['Repeat the pattern', 'Lock ' + w.lock + ' / 3', w.step + ' / ' + w.size + ' tones']
    case 'pulse':
      return [
        w.track[w.slot] === null ? 'Rest · stay silent' : 'Hit the white line',
        Math.round(w.tempo * (r.hard ? 1.25 : 1)) + ' BPM',
        Math.max(0, w.landed - w.broken) + ' / ' + w.need + ' required',
      ]
    case 'stars':
      return [
        'Trace every line once',
        w.trail.length - 1 + ' / ' + w.edges.length + ' lines',
        'Star ' + (w.trail[w.trail.length - 1]! + 1),
      ]
    case 'siege':
      return [
        ['Break the armor', 'Shatter the shield', 'Play the finishing riff'][w.phase],
        'Phase ' + (1 + w.phase) + ' / 3',
        w.shield ? 'Shield ready' : w.charge + ' / 5 charge',
      ]
    case 'reef':
      return [
        w.divers.length ? 'Save the orange divers' : 'Return to the striped buoy',
        w.goal - w.divers.length + ' / ' + w.goal + ' saved',
        w.air + ' oxygen',
      ]
    case 'gems':
      return [
        'Connect three matching gems',
        w.cleared + ' / ' + w.goal + ' cleared',
        w.swaps + ' swaps left',
      ]
    case 'signal':
      return [
        'Turn every lamp on',
        w.lamps.filter(Boolean).length + ' / ' + w.lamps.length + ' lit',
        w.budget - w.history.length + ' moves',
      ]
    case 'deep':
      return [
        w.phase === 'loot' ? 'Choose a relic' : w.phase === 'route' ? 'Choose your path' : w.enemy,
        'Room ' + w.room + ' / ' + w.depth,
        Math.max(0, w.hp) + ' / ' + w.max + ' HP',
      ]
  }
}
