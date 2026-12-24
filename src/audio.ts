import type { Stroke } from './rhythm'
import { Detector, matchesPlayback } from './analysis'
import { chords, tonesFor, type Chord, type Lesson, type Note } from './music'
import { StrumDetector } from './chordDetection'
import { renderClick, renderString, sampleRate } from './guitar'

function voiceKey(midi: number, row: number, variation: number) {
  return [midi, row, variation].join('/')
}

export class Studio {
  private context?: AudioContext
  private master?: GainNode
  private guitar?: GainNode
  private amp?: BiquadFilterNode
  private overdrive = false
  private input?: MediaStreamAudioSourceNode
  private stream?: MediaStream
  private analyser?: AnalyserNode
  private speakerTap?: AnalyserNode
  private output = new Float32Array(16384)
  private samples = new Float32Array(4096)
  private detector = new Detector()
  private strums = new StrumDetector()
  private chordSamples = new Float32Array(16384)
  private wrapped = false
  private voices = new Map<AudioBufferSourceNode, GainNode>()
  private bank = new Map<string, AudioBuffer | Float32Array>()

  // Keep worker output as samples until the first playback gesture creates
  // the context. This also works on TVs without a standalone AudioBuffer constructor.
  private buffer(key: string, render: () => Float32Array) {
    const cached = this.bank.get(key)
    if (cached && !(cached instanceof Float32Array)) return cached
    const samples = cached ?? render()
    const buffer = this.context!.createBuffer(1, samples.length, sampleRate)
    buffer.getChannelData(0).set(samples)
    this.bank.set(key, buffer)
    return buffer
  }
  private stringBuffer(midi: number, row: number, variation: number) {
    return this.buffer(voiceKey(midi, row, variation), () => renderString(midi, row, variation))
  }
  private request = 0
  private nextBeat = 0
  private nextNote = 0
  private nextLead = 0
  startTime = 0

  prepare(song: Lesson) {
    // Pre-render each articulation once, in playback order. If Play is pressed
    // immediately, pluck() can still render the first missing note locally.
    const jobs = new Map<string, { key: string; midi: number; row: number; variation: number }>()
    for (const part of [song.notes, song.backing])
      part.forEach((note, i) => {
        for (const { midi, row } of tonesFor(note)) {
          const variation = i % 3
          const key = voiceKey(midi, row, variation)
          if (!this.bank.has(key)) jobs.set(key, { key, midi, row, variation })
        }
      })
    if (!jobs.size || typeof Worker === 'undefined') return
    let worker: Worker
    try {
      worker = new Worker(new URL('./guitar.worker.ts', import.meta.url), { type: 'module' })
    } catch {
      // Some embedded browsers disable workers. pluck() fills the cache on demand.
      return
    }
    worker.onerror = () => worker.terminate()
    worker.onmessage = ({ data: { key, samples } }) => {
      if (!this.bank.has(key)) this.bank.set(key, samples)
      jobs.delete(key)
      if (!jobs.size) worker.terminate()
    }
    jobs.forEach((job) => worker.postMessage(job))
    return () => worker.terminate()
  }
  get now() {
    return this.context?.currentTime ?? 0
  }
  async wake(volume: number) {
    if (!this.context) {
      this.context = new AudioContext({ latencyHint: 'interactive' })
      this.master = this.context.createGain()
      this.master.connect(this.context.destination)
      this.guitar = this.context.createGain()
      this.guitar.connect(this.master)
    }
    this.volume(volume)
    // A blocked audio output can leave resume() pending indefinitely on a TV.
    if (this.context.state !== 'running') {
      let timer = 0
      try {
        await Promise.race([
          this.context.resume(),
          new Promise<never>((_, reject) => {
            timer = window.setTimeout(
              () => reject(new Error('Please enable audio playback in this browser.')),
              3500,
            )
          }),
        ])
      } finally {
        window.clearTimeout(timer)
      }
    }
    if (this.context.state !== 'running')
      throw new Error('Please enable audio playback in this browser.')
  }
  volume(value: number) {
    this.master?.gain.setTargetAtTime(value, this.now, 0.01)
  }
  guitarVolume(value: number) {
    this.guitar?.gain.setTargetAtTime(value, this.now, 0.006)
  }
  // Keep game assets on the same output that the mic bleed detector samples.
  get playbackOutput() {
    if (!this.master) throw new Error('Audio must be awake before playback')
    return this.master
  }
  async listen(ended: () => void) {
    this.disconnect()
    const id = this.request
    if (!navigator.mediaDevices?.getUserMedia)
      throw new Error('Microphone access needs HTTPS or localhost in a supported browser.')
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        channelCount: 1,
        noiseSuppression: false,
        echoCancellation: false,
        autoGainControl: false,
      },
    })
    if (id !== this.request) {
      stream.getTracks().forEach((track) => track.stop())
      return false
    }
    this.stream = stream
    stream.getAudioTracks()[0].onended = ended
    this.analyser = this.context!.createAnalyser()
    this.speakerTap = this.context!.createAnalyser()
    if (this.context!.sampleRate > 42000) this.output = new Float32Array(32768)
    this.speakerTap.fftSize = this.output.length
    this.master!.connect(this.speakerTap)
    this.chordSamples = new Float32Array(this.context!.sampleRate > 80000 ? 32768 : 16384)
    this.analyser.fftSize = this.chordSamples.length
    this.samples = this.chordSamples.subarray(-Math.ceil(this.context!.sampleRate * 0.09))
    this.strums = new StrumDetector()
    this.input = this.context!.createMediaStreamSource(stream)
    this.input.connect(this.analyser)
    this.detector = new Detector()
    return true
  }
  disconnect() {
    this.request++
    if (this.speakerTap) this.master?.disconnect(this.speakerTap)
    this.speakerTap = undefined
    this.input?.disconnect()
    this.stream?.getTracks().forEach((track) => track.stop())
    this.stream = this.input = this.analyser = undefined
  }
  read() {
    if (!this.analyser) return null
    this.analyser.getFloatTimeDomainData(this.chordSamples)
    const rate = this.context!.sampleRate
    const pitch = this.detector.read(this.samples, rate, this.now)
    if (pitch?.attack && this.speakerTap) {
      this.speakerTap.getFloatTimeDomainData(this.output)
      if (matchesPlayback(this.samples, this.output, rate)) pitch.attack = false
    }
    return pitch
  }
  get pendingPluck() {
    return this.detector.pendingOnset
  }
  get pendingStrum() {
    return this.strums.pendingOnset
  }
  resetStrum() {
    this.strums = new StrumDetector()
  }
  readChord(graceMs: number, spacing?: number) {
    if (!this.analyser) return null
    this.analyser.getFloatTimeDomainData(this.chordSamples)
    const rate = this.context!.sampleRate
    const strum = this.strums.read(this.chordSamples, rate, this.now, graceMs, spacing)
    if (strum && this.speakerTap) {
      this.speakerTap.getFloatTimeDomainData(this.output)
      if (matchesPlayback(this.chordSamples, this.output, rate)) return null
    }
    return strum
  }
  silence() {
    this.overdrive = false
    const now = this.now
    for (const [voice, gain] of this.voices) {
      // Fade live notes and cancel any future starts on pause, seek or restart.
      gain.gain.cancelScheduledValues(now)
      gain.gain.setTargetAtTime(0, now, 0.002)
      voice.stop(now + 0.012)
    }
    this.voices.clear()
  }

  // Roll off bass before soft clipping and tame the high harmonics after it.
  // The metronome, microphone and tuner stay outside this signal path.
  private ampInput() {
    if (!this.amp) {
      const ctx = this.context!
      const input = ctx.createBiquadFilter()
      input.type = 'highpass'
      input.frequency.value = 85
      const drive = ctx.createWaveShaper()
      drive.curve = Float32Array.from({ length: 4097 }, (_, i) => 0.33 * Math.tanh(7 * (i / 2048 - 1)))
      drive.oversample = '2x'
      const cabinet = ctx.createBiquadFilter()
      cabinet.type = 'lowpass'
      cabinet.frequency.value = 3700
      input.connect(drive).connect(cabinet).connect(this.master!)
      this.amp = input
    }
    return this.amp
  }
  private playBuffer(
    buffer: AudioBuffer,
    at: number,
    level: number,
    duration = buffer.duration,
    output: AudioNode = this.master!,
  ) {
    const ctx = this.context!
    const voice = ctx.createBufferSource()
    voice.buffer = buffer
    const gain = ctx.createGain()
    voice.connect(gain).connect(output)
    this.voices.set(voice, gain)
    voice.onended = () => this.voices.delete(voice)
    const start = Math.max(at, this.now)
    gain.gain.setValueAtTime(level, start)
    // Let the string decay at its natural rate. Only damp it when moving
    // to another note. Short strokes still get a full pick attack.
    const release = Math.min(duration * 0.12, 0.03)
    const end = start + Math.min(buffer.duration, duration + 0.122)
    gain.gain.setValueAtTime(level, start + Math.min(duration, buffer.duration) - release)
    gain.gain.exponentialRampToValueAtTime(0.0001, end)
    voice.start(start)
    voice.stop(end)
  }
  pluck(midi: number, row: number, at = this.now, duration = 3, variation = 0, level = 1) {
    this.playBuffer(
      this.stringBuffer(midi, row, variation),
      at,
      level,
      duration,
      this.overdrive ? this.ampInput() : this.guitar!,
    )
  }
  strum(
    chord: Chord,
    at = this.now,
    duration = 3,
    variation = 0,
    level = 1,
    spread = 0.013,
    stroke?: Stroke,
  ) {
    const tones = stroke === 'u' ? [...chords[chord].tones].reverse() : chords[chord].tones
    const paired = chord === 'A+D' && spread < 0.05
    const gap = paired ? 0 : spread
    // Fill missing buffers before starting so first-time synthesis doesn't
    // change the spacing of the individual strings.
    for (const { midi, row } of tones) this.stringBuffer(midi, row, variation)
    const start = Math.max(at, this.now)
    tones.forEach(({ midi, row }, i) =>
      this.pluck(
        midi,
        row,
        start + i * gap,
        duration - i * gap,
        variation,
        level * (spread > 0.05 ? 0.65 : paired ? 0.53 : 0.33),
      ),
    )
  }
  private playEvent(n: Note, index: number, at: number, seconds: number, song: Lesson) {
    const level = (n.beat - (song.pickup ?? 0)) % (song.meter ?? 4) === 0 ? 1 : n.length < 1 ? 0.78 : 0.9
    if (n.chord && n.stroke) {
      const up = n.stroke === 'u'
      const weight = n.stroke === 'D' ? 1 : up ? 0.58 : 0.76
      const length = n.length * seconds
      this.strum(
        n.chord,
        at,
        length * (song.groove === 'riff' && n.length <= 1 ? 0.65 : up ? 0.79 : 0.97),
        index % 3,
        weight,
        up ? 0.006 : 0.009,
        n.stroke,
      )
    } else if (n.chord) this.strum(n.chord, at, n.length * seconds, index % 3, level)
    else this.pluck(n.midi, n.row, at, n.length * seconds, index % 3, level)
  }
  private click(at: number, accent: boolean) {
    const key = accent ? 'accent' : 'click'
    this.playBuffer(
      this.buffer(key, () => renderClick(accent)),
      at,
      0.68,
    )
  }
  begin(beat: number, seconds: number, song: Lesson) {
    this.silence()
    this.overdrive = !!song.overdrive
    this.wrapped = false
    this.startTime = this.now - beat * seconds
    this.nextBeat = Math.ceil(beat)
    this.nextLead = song.backing.findIndex((n) => n.beat >= beat)
    if (this.nextLead < 0) this.nextLead = song.backing.length
    this.nextNote = song.notes.findIndex((n) => n.beat >= beat)
    if (this.nextNote < 0) this.nextNote = song.notes.length
  }
  // Queue the next downbeat on the audio clock before the animation frame
  // crosses the boundary, then advance the clock without another count-in.
  wrap(song: Lesson, seconds: number) {
    this.startTime += song.beats * seconds
    this.nextLead = this.wrapped && song.backing[0]?.beat === 0 ? 1 : 0
    this.nextNote = this.wrapped ? 1 : 0
    this.nextBeat = this.wrapped ? 1 : 0
    this.wrapped = false
  }
  schedule(
    song: Lesson,
    seconds: number,
    guide: boolean,
    click: boolean,
    loop = false,
    includeLead = true,
  ) {
    const ahead = (this.now + 0.32 - this.startTime) / seconds
    while (this.nextBeat <= ahead && this.nextBeat < song.beats) {
      const beat = this.nextBeat++,
        at = this.startTime + beat * seconds
      if (((click && beat % song.stepsPerPulse === 0) || beat < 0) && at > this.now - 0.12)
        this.click(
          Math.max(at, this.now),
          (beat - (beat < 0 ? 0 : (song.pickup ?? 0))) % (song.meter ?? 4) === 0,
        )
    }
    while (this.nextNote < song.notes.length && song.notes[this.nextNote].beat <= ahead) {
      const index = this.nextNote++
      const n = song.notes[index],
        at = this.startTime + n.beat * seconds
      if (guide && at > this.now - 0.12) this.playEvent(n, index, at, seconds, song)
    }
    // Only the strums are scored. Both guitar parts share this clock and
    // the same speaker isolation rules, including at loop boundaries.
    const lead = (i: number, at: number) => {
      const n = song.backing[i]
      if (guide && includeLead && at > this.now - 0.12)
        this.pluck(n.midi, n.row, at, n.length * seconds, i % 3, 0.6)
    }
    while (this.nextLead < song.backing.length && song.backing[this.nextLead].beat <= ahead) {
      const i = this.nextLead++
      lead(i, this.startTime + song.backing[i].beat * seconds)
    }
    if (loop && !this.wrapped && ahead >= song.beats) {
      const at = this.startTime + song.beats * seconds
      if (guide) this.playEvent(song.notes[0], 0, at, seconds, song)
      if (song.backing[0]?.beat === 0) lead(0, at)
      if (click) this.click(at, true)
      this.wrapped = true
    }
  }
}
