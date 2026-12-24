import assert from 'node:assert/strict'
import test from 'node:test'
import { actionLabel, lessons } from '../src/music'
import { games, ids, levelCount } from '../src/games/catalog'
import { choosePath, describe, getOptions, start } from '../src/games/engine'
import { translateThai as th } from '../src/th/translate'

const thai = /[ก-๙]/
test('all lesson goals, tips and playing instructions are available in Thai', () => {
  const actions = new Set<string>()
  for (const lesson of lessons) {
    for (const line of [lesson.goal, ...lesson.tips]) {
      assert.match(th(line), thai, line)
      assert.doesNotMatch(th(line), /\b[A-Za-z]{4,}\b/, line)
    }
    if (lesson.title.startsWith('Build ')) assert.match(th(lesson.title), thai)
    for (const note of lesson.notes) actions.add(actionLabel(note))
  }
  for (const action of actions) {
    assert.match(th(action), thai, action)
    assert.doesNotMatch(th(action), /\b(play|strum|pluck|open|fret|strings?|upstroke|downstroke)\b/i)
  }
})
test('Thai game instructions, level names and moves cover every game', () => {
  for (const id of ids) {
    const game = games[id]
    for (const field of [game.genre, game.hook, game.skill, game.rules])
      assert.match(th(field), thai, field)
    for (let level = 1; level <= levelCount; level++) {
      if (id !== 'siege') assert.match(th(game.levels[level - 1]), thai)
      let run = start(id, level, false, 18)
      if (id === 'deep') run = choosePath(run, 0)
      for (const text of [...describe(run), ...getOptions(run).map((o) => o.label)]) {
        assert.doesNotMatch(th(text), /[a-z]{3,}/, text)
      }
    }
  }
})
test('Thai feedback keeps pitches, chord symbols, song titles and units intact', () => {
  assert.equal(th('Heard A2 · 109.4 Hz · -9 cents'), 'ได้ยิน A2 · 109.4 Hz · -9 เซนต์')
  assert.equal(th('Heard Em · Try Am'), 'ได้ยิน Em · ลอง Am')
  assert.equal(th('E string, fret 2 wrong'), 'สาย E เฟรต 2 ผิด')
  for (const { title, songPart } of lessons) if (songPart) assert.equal(th(title), title)
})
