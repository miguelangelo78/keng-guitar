import type { Studio } from '../audio'
import type { Game } from './catalog'
import { fingering, type Run, type Tone } from './engine'

export type Mix = { guitar: number; effects: number; music: number }
export const defaultMix: Mix = { guitar: 0.9, effects: 0.55, music: 0.34 }

export function playGuitar(studio: Studio, tone: Tone, variation: number, short: boolean) {
  const at = studio.now
  if (typeof tone === 'number')
    studio.pluck(tone, fingering(tone).row, at, short ? 0.42 : 1.35, variation)
  else studio.strum(tone, at, short ? 0.45 : 1.55, variation, 1, 0.012)
}

export const effects = [
  'slash',
  'block',
  'forge',
  'steam',
  'wind',
  'bubbles',
  'switch',
  'gem',
  'lock',
  'miss',
  'win',
  'loss',
] as const
type Effect = (typeof effects)[number]

export function feedback(before: Run, after: Run, tone: Tone | null): Effect | undefined {
  const w = before.world,
    next = after.world
  if (after.outcome) return after.outcome === 'won' ? 'win' : 'loss'
  if (after.bad) return 'miss'
  switch (w.kind) {
    case 'deep':
      if (w.phase === 'loot') return 'gem'
      if (w.phase === 'route') return 'lock'
      return tone === w.pair[1] ? 'block' : 'slash'
    case 'forge':
      return tone === w.pattern[w.sections] ? 'forge' : 'steam'
    case 'flight':
      return tone === w.course[w.lane - 1].sun ? 'wind' : 'gem'
    case 'echo':
      return next.kind === 'echo' && next.lock > w.lock ? 'lock' : undefined
    case 'pulse':
      return tone === null ? undefined : 'switch'
    case 'stars':
      return 'gem'
    case 'siege':
      return next.kind === 'siege' && next.phase !== w.phase ? 'block' : 'slash'
    case 'reef':
      return next.kind === 'reef' && next.divers.length < w.divers.length ? 'gem' : 'bubbles'
    case 'signal':
      return 'switch'
    case 'gems':
      return next.kind === 'gems' && next.chain ? 'gem' : 'switch'
  }
}

export function theme(game: Game) {
  return game === 'deep' || game === 'forge' || game === 'siege' ? 'dungeon' : 'arcade'
}

type Asset = ReturnType<typeof theme> | 'effects'
const cache = new Map<Asset, Promise<AudioBuffer>>()
function asset(ctx: BaseAudioContext, name: Asset) {
  let promise = cache.get(name)
  if (!promise) {
    promise = fetch('/games/' + name + '.mp3')
      .then((response) => {
        if (!response.ok) throw Error(name + ' audio is unavailable')
        return response.arrayBuffer()
      })
      .then((data) => ctx.decodeAudioData(data))
      .catch((error) => {
        cache.delete(name)
        throw error
      })
    cache.set(name, promise)
  }
  return promise
}

// A round owns its own buses. A late decode can never start an abandoned round.
export class GameAudio {
  private epoch = 0
  private loop?: AudioBufferSourceNode
  private music?: GainNode
  private effects?: GainNode
  private clips?: Promise<AudioBuffer>
  private sources = new Set<AudioBufferSourceNode>()
  private mix = defaultMix
  private ducked = false
  private preview = false
  private variation = 0
  constructor(
    private studio: Studio,
    private warn: (text: string) => void,
  ) {}
  setMix(mix: Mix, ducked = this.ducked) {
    this.mix = mix
    this.ducked = ducked
    const now = this.studio.now
    const scale = this.preview ? 1 : 0.48
    this.music?.gain.setTargetAtTime(mix.music * 0.52 * scale * (ducked ? 0.12 : 1), now, 0.035)
    this.effects?.gain.setTargetAtTime(mix.effects * 0.65 * scale, now, 0.012)
    if (this.music) this.studio.guitarVolume(mix.guitar)
  }
  start(run: Run, preview: boolean, mix: Mix, beat = 0) {
    this.stop()
    this.preview = preview
    const output = this.studio.playbackOutput
    const ctx = output.context
    const epoch = this.epoch
    const music = (this.music = ctx.createGain())
    const fx = (this.effects = ctx.createGain())
    fx.gain.value = music.gain.value = 0
    music.connect(output)
    fx.connect(output)
    this.setMix(mix, run.id === 'echo')
    const start = ctx.currentTime
    this.clips = asset(ctx, 'effects')
    this.clips.catch(() => {
      if (epoch === this.epoch) this.warn('Effects could not load. Reload to try again.')
    })
    asset(ctx, theme(run.id))
      .then((buffer) => {
        if (epoch !== this.epoch || music !== this.music) return
        const source = ctx.createBufferSource()
        source.buffer = buffer
        source.loop = true
        // Pulse Rider's theme is a 120 BPM recording. Match the closest
        // half-time or regular beat, retaining phase even after a slow fetch.
        const rate = beat ? (beat >= 0.7 ? 1 : 0.5) / beat : 1
        source.playbackRate.value = rate
        source.connect(music)
        const at = ctx.currentTime + 0.015
        source.start(at, ((at - start) * rate) % buffer.duration)
        this.loop = source
      })
      .catch(() => {
        if (epoch === this.epoch) this.warn('Music could not load. Reload to try again.')
      })
  }
  play(tone: Tone, short: boolean) {
    playGuitar(this.studio, tone, this.variation++ % 3, short)
  }
  effect(name?: Effect) {
    const bus = this.effects
    if (!name || !bus || !this.clips || !this.mix.effects) return
    const at = bus.context.currentTime
    this.clips
      .then((buffer) => {
        if (this.effects !== bus || bus.context.currentTime - at > 0.35) return
        const src = bus.context.createBufferSource()
        src.buffer = buffer
        src.connect(bus)
        this.sources.add(src)
        src.onended = () => this.sources.delete(src)
        // Each Sound effect occupies an isolated two-second slot.
        src.start(0, effects.indexOf(name) * 2, 1.92)
      })
      .catch(() => {}) // The loading warning is reported once by start().
  }
  finish() {
    const now = this.studio.now
    this.music?.gain.setTargetAtTime(0, now, 0.025)
    this.loop?.stop(now + 0.15)
    this.music = undefined
    this.loop = undefined
  }
  stop() {
    this.epoch++
    const now = this.studio.now
    this.music?.gain.setTargetAtTime(0, now, 0.003)
    this.loop?.stop(now + 0.018)
    this.loop = undefined
    this.music = undefined
    this.effects?.gain.setTargetAtTime(0, now, 0.003)
    for (const source of this.sources) source.stop(now + 0.018)
    this.sources.clear()
    this.effects = undefined
    this.clips = undefined
  }
}
