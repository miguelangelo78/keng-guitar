import assert from 'node:assert/strict'
import test from 'node:test'
import { roots, families, type ShapeName } from '../src/chords'
import { chords, lessons, tonesFor, sectionOf } from '../src/music'

test('each of the 60 shapes has a playable finger guide, individual checks and full strums', () => {
  const intervals = {
    '': [0, 4, 7],
    m: [0, 3, 7],
    '7': [0, 4, 7, 10],
    maj7: [0, 4, 7, 11],
    m7: [0, 3, 7, 10],
  }
  for (const family of families)
    roots.forEach((root, i) => {
      const key = (root + family) as ShapeName
      const { tones, offset, positions } = chords[key]
      const chordLesson = lessons.filter((s) => s.hold === key)
      assert.equal(chordLesson.length, 1, key)
      const { notes } = chordLesson[0]
      assert.equal(tones[0].midi % 12, i, key)
      const pitches = [...new Set(tones.map((t) => (t.midi + 12 - i) % 12))].sort((a, b) => a - b)
      assert.deepEqual(pitches, key === 'C7' ? [0, 4, 10] : intervals[family], key)
      for (const t of tones) {
        assert.ok(
          notes.some((n) => !n.chord && n.row === t.row && n.fret === t.fret),
          key,
        )
        if (!t.fret) assert.equal(t.finger, 0, key)
        else {
          assert.ok(t.fret > offset && t.fret <= offset + 4, key)
          assert.ok(
            positions.some((p) => p.finger === t.finger && p.fret === t.fret),
            key,
          )
        }
      }
      assert.ok(
        notes.slice(-2).every((n) => n.chord === key),
        key,
      )
    })
})

test('song parts match in key, bar count, and performance tempo after pickups', () => {
  const forms: Record<string, number[]> = {
    'When the Saints Go Marching In': [16, 120],
    'Amazing Grace': [16, 72],
    'House of the Rising Sun': [16, 78],
    'Happy Birthday': [8, 108],
    'Jingle Bells': [16, 120],
    'Auld Lang Syne': [16, 88],
    'Silent Night': [24, 78],
    'Oh! Susanna': [16, 112],
    'Drunken Sailor': [16, 112],
    'Bella Ciao': [12, 116],
    'La Bamba': [16, 128],
    Greensleeves: [16, 64],
    'Canon in D': [13, 76],
    'London Bridge': [8, 104],
    'Yankee Doodle': [16, 116],
    'Old MacDonald Had a Farm': [16, 104],
    'Row, Row, Row Your Boat': [8, 66],
    'Skip to My Lou': [16, 108],
    'Oh My Darling, Clementine': [16, 102],
    'She’ll Be Coming Round the Mountain': [16, 112],
    'Camptown Races': [16, 116],
    Wellerman: [16, 100],
    'The Water Is Wide': [16, 76],
    'We Wish You a Merry Christmas': [8, 120],
    'Joy to the World': [16, 108],
    'Deck the Halls': [16, 108],
    'O Christmas Tree': [24, 90],
    'God Rest Ye Merry, Gentlemen': [16, 100],
    'Brahms’ Lullaby': [16, 72],
    'Für Elise': [8, 108],
    'Minuet in G': [16, 104],
    'Can-Can': [16, 124],
    Korobeiniki: [16, 112],
    'Iron Man': [12, 77],
    'Nothing Else Matters': [16, 48],
    'Enter Sandman': [16, 123],
    'Crazy Train': [16, 138],
    'Breaking the Law': [24, 164],
  }
  const parts = lessons.filter((s) => s.songPart)
  assert.equal(parts.length, 76)
  assert.equal(lessons[137].title, 'Korobeiniki')
  assert.equal(lessons[19].hold, 'C')
  assert.equal(lessons[97].title, 'Canon in D')
  for (const title of Object.keys(forms)) {
    const pair = parts.filter((s) => s.title === title)
    assert.equal(pair.length, 2, title)
    assert.ok(pair.some((s) => s.songPart === 'Chords'))
    assert.ok(pair.some((s) => s.songPart === 'Melody' || s.songPart === 'Picking'))
    assert.equal(pair[0].composer, pair[1].composer)
    assert.equal(pair[0].meter, pair[1].meter)
    const changes = pair.find((s) => s.songPart === 'Chords')!
    const lead = pair.find((s) => s !== changes)!
    if (changes.genre === 'Metal') {
      assert.ok(changes.artist)
      for (const part of pair) {
        let beat = 0
        for (const n of part.notes) {
          assert.equal(n.beat, beat, title)
          beat += n.length
          assert.ok(Number.isFinite(n.midi), title)
          if (part.groove === 'riff') {
            const tones = tonesFor(n)
            assert.deepEqual(
              tones.map((t) => t.midi - n.midi),
              [0, 7, 12],
            )
          }
        }
        assert.equal(beat, part.beats)
      }
    }
    assert.deepEqual(
      changes.backing,
      lead.notes.map((n) => ({ ...n, beat: n.beat - (lead.pickup ?? 0) })),
    )
    assert.equal(lead.backing.length, 0)
    assert.ok(changes.notes.length >= forms[title][0] * 3, title)
    assert.ok(changes.notes.some((n) => n.stroke === 'D'))
    assert.ok(changes.notes.some((n) => n.stroke === 'd' || n.stroke === 'u'))
    const section = sectionOf(changes, { first: 1, last: 5 })
    assert.ok(section.backing.every((n) => n.beat >= 0 && n.beat + n.length <= section.beats))
    for (const n of changes.notes) {
      assert.ok(n.stroke)
      assert.ok(n.chord && chords[n.chord])
      assert.ok((n.beat % changes.meter!) + n.length <= changes.meter!)
    }
  }
  for (const song of parts) {
    const measure = song.meter!
    assert.equal(song.beats - (song.pickup ?? 0), measure * forms[song.title][0], song.title)
    const pulses = measure === 6 ? 2 : measure
    assert.equal(song.bpm, forms[song.title][1])
    assert.ok(Math.abs(song.secondsPerStep * measure - (pulses * 60) / song.bpm) < 1e-10)
    assert.ok(song.tips.length >= 2)
    for (const n of song.notes) {
      assert.ok(n.length >= 0.5)
      if (song.songPart === 'Melody') assert.ok(!n.chord && n.fret >= 0 && n.fret <= 4)

      if (n.grip) assert.ok(chords[n.grip].tones.some((t) => t.row === n.row && t.fret === n.fret))
      assert.ok(tonesFor(n).every((t) => Number.isFinite(t.midi)))
    }
  }
})
