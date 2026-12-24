import test from 'node:test'
import assert from 'node:assert/strict'
import { games, ids, levelCount } from '../src/games/catalog'
import {
  start,
  choosePath,
  getOptions,
  resolve,
  utility,
  grade,
  expected,
  interval,
  type Run,
  type Tone,
} from '../src/games/engine'
import { chords } from '../src/music'

function dungeon(s: Run) {
  const w = s.world
  if (w.kind !== 'deep') throw Error()
  if (w.phase === 'route') return choosePath(s, w.routes[1] === 'Spring' && w.hp < w.max - 3 ? 1 : 0)
  if (w.phase === 'loot') {
    for (const item of ['shell', 'thorn', 'spark', 'bloom', 'heart', 'blade'] as const)
      if (w.loot.includes(item)) return choosePath(s, w.loot.indexOf(item))
  }
  const options = getOptions(s)
  const lethal = w.foe <= 2 + Number(w.relics.includes('blade'))
  const guard =
    options.length > 1 && !lethal && (w.intent >= 1 || w.relics.includes('thorn') || w.foe > 4)
  return resolve(s, options[guard ? 1 : 0].tone)
}
// Find solutions using only the legal moves on the current board.
function solve(initial: Run) {
  const queue = [initial],
    seen = new Set<string>()
  for (let i = 0; i < queue.length; i++) {
    const s = queue[i],
      w = s.world
    if (s.outcome === 'won') return s
    if (s.outcome) continue
    const key =
      w.kind === 'reef'
        ? [w.pos, w.divers.join(','), w.bubbles.join(',')].join(':')
        : w.kind === 'signal'
          ? w.lamps.join(',')
          : w.kind === 'stars'
            ? w.trail.join(',')
            : ''
    if (seen.has(key)) continue
    seen.add(key)
    for (const o of getOptions(s)) queue.push(resolve(s, o.tone))
  }
  return initial
}
function win(s: Run) {
  for (let i = 0; i < 120 && !s.outcome; i++) {
    const w = s.world,
      options = getOptions(s)
    assert.equal(options.length, new Set(options.map((o) => o.tone)).size)
    for (const { tone } of options) {
      if (typeof tone === 'string') assert.ok(chords[tone])
      else assert.ok(Number.isInteger(tone) && tone >= 40)
    }
    let tone: Tone | null
    switch (w.kind) {
      case 'deep':
        s = dungeon(s)
        continue
      case 'reef':
      case 'stars':
      case 'signal':
        return solve(s)
      case 'pulse':
        tone = w.track[w.slot]
        break
      case 'flight':
        tone = options[w.fuel >= w.course[w.lane - 1].cost ? 0 : 1].tone
        break
      case 'gems':
        tone = options.find((o) => o.value === w.queue[0])!.tone
        break
      default:
        tone = expected(s)!
    }
    s = resolve(s, tone)
  }
  return s
}
for (const id of ids)
  test(id + ' has six playable stages in each mode', () => {
    assert.equal(games[id].levels.length, levelCount)
    for (const hard of [false, true])
      for (let i = 1; i <= levelCount; i++) {
        const initial = start(id, i, hard, 53)
        const result = win(initial)
        assert.equal(result.outcome, 'won', id + ' ' + i + ' ' + hard + ' ' + result.feedback)
        assert.deepEqual(grade(result), { stars: 3, accuracy: 100 })
        assert.ok(result.points > 0)
        assert.equal(initial.turn, 0)
        assert.deepEqual(getOptions(result), [])
        assert.equal(resolve(result, null), result)
      }
  })
test('A charged guard must be spent. The dungeon and relics survive a JSON roundtrip, death ends the run', () => {
  const s = choosePath(start('deep', 1, false, 42), 1)
  const charged = resolve(s, getOptions(s)[1].tone)
  assert.equal(getOptions(charged).length, 1)
  assert.match(getOptions(charged)[0].label, /5 dmg/)
  let won = charged
  while (won.world.kind === 'deep' && won.world.phase === 'battle' && !won.outcome) won = dungeon(won)
  assert.ok(won.world.kind === 'deep' && won.world.picks === 2)
  const looted = choosePath(choosePath(won, 0), 0)
  assert.ok(looted.world.kind === 'deep' && looted.world.relics.length === 2)
  assert.deepEqual(win(JSON.parse(JSON.stringify(looted))), win(looted))
  let dead = s
  for (let i = 0; i < 14; i++) dead = resolve(dead, 99)
  assert.equal(dead.outcome, 'lost')
  assert.equal(choosePath(dead, 0), dead)
  assert.notDeepEqual(start('deep', 1, false, 2).seed, s.seed)
})
test('Solving via undo, replaying and failed strikes affect medals and points', () => {
  const s = start('stars')
  const undo = utility(resolve(s, getOptions(s)[0].tone))
  assert.equal(undo.points, 0)
  assert.equal(grade(win(undo)).stars, 2)
  const forge = start('forge')
  const retry = resolve(forge, 'E')
  assert.deepEqual(retry.errors, ['Em'])
  assert.equal(retry.bad, true)
  assert.equal(retry.hits, 0)
  const echo = start('echo')
  const replay = utility(resolve(echo, expected(echo)!))
  assert.equal(replay.points, 0)
  assert.equal(replay.assists, 1)
  assert.equal(grade(win(replay)).stars, 2)
})
test('Strategy errors can lose a round even with accurate playing', () => {
  for (const id of ['forge', 'flight', 'reef', 'signal'] as const) {
    let s = start(id)
    for (let i = 0; i < 60 && !s.outcome; i++) s = resolve(s, getOptions(s)[0].tone)
    assert.equal(s.outcome, 'lost', id)
    assert.equal(s.misses, 0)
    assert.equal(grade(s).stars, 0)
  }
})
test('Guided waits and challenge enforces limits, with rhythm timed in both modes', () => {
  for (const id of ids) {
    let s = start(id, 1, true)
    if (id === 'deep') s = choosePath(s, 0)
    assert.ok(interval(s) > 0)
    assert.equal(interval(start(id)), id === 'pulse' ? 1 : 0)
    for (let i = 0; i < 60 && !s.outcome; i++) s = resolve(s, null)
    assert.equal(s.outcome, 'lost', id)
  }
})
test('Gravity creates a double clear and score multiplier', () => {
  const r = start('gems')
  assert.ok(r.world.kind === 'gems')
  r.world.board = [[1, 0, 1], [0], [], []]
  r.world.queue[0] = 0
  const s = resolve(r, getOptions(r)[1].tone)
  assert.ok(s.world.kind === 'gems')
  assert.equal(s.world.cleared, 3)
  // A third matching gem settles next to the two survivors above a second group.
  r.world.board = [[1, 0, 1], [1, 0], [], []]
  const combo = resolve(r, getOptions(r)[1].tone)
  assert.ok(combo.world.kind === 'gems' && combo.world.chain === 2)
  assert.equal(combo.world.cleared, 6)
  assert.ok(combo.points > s.points * 2)
})
test('Pulse penalizes playing through rests and Metal Siege spends its shield', () => {
  let s = start('pulse', 2)
  for (let i = 0; i < 4; i++) s = resolve(s, 40)
  assert.ok(s.world.kind === 'pulse' && s.world.broken === 1)
  let boss = start('siege', 1, true)
  for (let i = 0; i < 5; i++) boss = resolve(boss, expected(boss)!)
  assert.ok(boss.world.kind === 'siege' && boss.world.shield)
  boss = resolve(boss, null)
  assert.equal(boss.lives, 3)
  boss = resolve(boss, null)
  assert.equal(boss.lives, 2)
})
test('Randomized circuit puzzles keep the planned solution lengths', () => {
  for (let i = 1; i <= levelCount; i++)
    for (const seed of [0, 23, 97, 211]) {
      const solved = solve(start('signal', i, true, seed))
      assert.equal(solved.turn, [2, 2, 3, 3, 4, 5][i - 1])
    }
})
