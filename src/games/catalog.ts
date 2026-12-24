export const games = {
  deep: {
    name: 'Deepfall',
    genre: 'Roguelike',
    skill: 'Notes & chords',
    hue: '#bda0ff',
    hook: 'Collect relics and defeat the dungeon keeper.',
    rules:
      'Pick a route at each fork. Enemy intent shows the damage coming after your move. Play a strike to deal damage, or guard to block and charge your next blow. Guarding commits you to a strike next turn. A killing blow prevents retaliation. Wraiths hide their next attack. Elite rooms give better loot. At zero health your run ends and the dungeon changes.',
    levels: [
      'Violet crypt',
      'Ash gallery',
      'Hollow tower',
      'Moonless keep',
      'Sunken court',
      'The last gate',
    ],
  },
  forge: {
    name: 'Chord Forge',
    genre: 'Crafting',
    skill: 'Chords',
    hue: '#ffae70',
    hook: 'Hammer a blade without overheating the steel.',
    rules:
      'Play the strike chord to forge one section. Heat above 8 cracks the blade. Use the cooling chord to lose 4 heat. A strike that lands on 6–8 heat adds a gold inlay and bonus points. Finish the blade before you run out of moves.',
    levels: ['Ember knife', 'Sun saber', 'Iron fang', 'Dusk rapier', 'Storm edge', 'Dragonsteel'],
  },
  flight: {
    name: 'Fret Flight',
    genre: 'Arcade',
    skill: 'Single notes',
    hue: '#75e4ff',
    hook: 'Pilot a glider between floating islands and collect suns.',
    rules:
      'Play either gate to fly through it. Suns cost fuel. Blue cells restore fuel. Watch the next gates and collect the required suns before the course ends. In Challenge, missing a gate costs fuel.',
    levels: ['Cloudbank', 'High winds', 'Dawn ridge', 'Jet stream', 'Ice peaks', 'Solar orbit'],
  },
  echo: {
    name: 'Echo Vault',
    genre: 'Memory',
    skill: 'Ear training',
    hue: '#ffc857',
    hook: 'Crack a vault by matching the pitches hidden in its locks.',
    rules:
      'Listen to the isolated guitar tones, then play them back in order. Each lock adds a tone. A wrong answer resets that lock. Replay the cue if needed. In Challenge the labels stay hidden during playback. Use headphones for a clear signal.',
    levels: ['Brass key', 'Gold seal', 'Mirror lock', 'Cipher wheel', 'Forgotten door', 'Master vault'],
  },
  pulse: {
    name: 'Pulse Rider',
    genre: 'Rhythm',
    skill: 'Timing',
    hue: '#ff8dd1',
    hook: 'Ride a neon rail. Hit the beats and coast through gaps.',
    rules:
      'Play when a note reaches the white line. Stay silent for hollow rings. Keep your streak to power up the rail. Hit at least 75% of the notes. Each broken rest cancels one hit. Guided uses a slower beat. The timing window follows your Settings.',
    levels: ['Night train', 'Coastline', 'Switchback', 'City lights', 'Midnight run', 'Overdrive'],
  },
  stars: {
    name: 'Constellation',
    genre: 'Path puzzle',
    skill: 'Arpeggios',
    hue: '#9baeff',
    hook: 'Connect the stars in a single unbroken trail.',
    rules:
      'Start at the glowing star. Pick the note of a connected star to draw a line. Use every line exactly once. You may revisit stars. If stranded, undo a step or start the pattern again. Earlier strings can keep ringing.',
    levels: ['The kite', 'The lyre', 'Twin sails', 'The heron', 'The sextant', 'The crown'],
  },
  siege: {
    name: 'Metal Siege',
    genre: 'Boss battle',
    skill: 'Riffs & power chords',
    hue: '#ff826e',
    hook: 'Crack the armor, break the shield, then land a finishing riff.',
    rules:
      'Play the armor notes, then strike the power chords. Finish with a passage from your song library. A clean streak charges a shield against a mistake. Challenge gives you three hearts and a deadline for every attack. Retry from the start of a failed phase.',
    levels: [
      'Iron Man',
      'Enter Sandman',
      'Breaking the Law',
      'Crazy Train',
      'Iron Man II',
      'Crazy Train II',
    ],
  },
  reef: {
    name: 'Reef Rescue',
    genre: 'Exploration',
    skill: 'String changes',
    hue: '#55edcc',
    hook: 'Navigate a submarine, rescue the divers and surface in time.',
    rules:
      'Each pitch moves the submarine one square. Collect every orange diver, then reach the striped buoy. Rocks block movement. Each move costs one oxygen. Blue bubbles refill three. Plan your route before you dive.',
    levels: ['The shallows', 'Coral bay', 'Wreck site', 'Kelp forest', 'Black lagoon', 'Hadal trench'],
  },
  signal: {
    name: 'Signal Shift',
    genre: 'Logic',
    skill: 'Chord recall',
    hue: '#bcf581',
    hook: 'Rewire a broken circuit by switching linked chord relays.',
    rules:
      'Strumming a chord flips its own lamp and every lamp directly linked to it. Light all lamps within the move budget. Each relay shows which lamps it flips. You can undo a move while solving.',
    levels: [
      'First contact',
      'Relay station',
      'Power grid',
      'Crossed wires',
      'Short circuit',
      'All systems',
    ],
  },
  gems: {
    name: 'Gem Cascade',
    genre: 'Strategy',
    skill: 'Note accuracy',
    hue: '#69c4ff',
    hook: 'Drop gems into columns and set off chain reactions.',
    rules:
      'Play a column’s note to drop the next gem. Groups of three or more of the same shape clear when touching side to side or vertically. Gravity can trigger another clear. Reach the goal before the board fills. Swap the next two gems with a limited reserve.',
    levels: ['Blue grotto', 'Quartz vein', 'Crystal fall', 'Opal seam', 'Prism cave', 'Diamond core'],
  },
}
export type Game = keyof typeof games
export const ids = Object.keys(games) as Game[]
export const levelCount = 6
