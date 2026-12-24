export async function attachTestMic(page) {
  await page.addInitScript(() => {
    window.AudioContext = class extends AudioContext {
      constructor(...args) {
        super(...args)
        window.ctx = this
      }
    }
    navigator.mediaDevices.getUserMedia = async () => {
      window.mic = ctx.createMediaStreamDestination()
      return mic.stream
    }
    window.inject = (midis, delay = 0, gap = midis.length === 2 ? 0 : 0.012) => {
      const t = ctx.currentTime + delay
      midis.forEach((m, i) => {
        const source = ctx.createOscillator(),
          gain = ctx.createGain(),
          at = t + i * gap
        source.frequency.value = 440 * 2 ** ((m - 69) / 12)
        source.type = 'triangle'
        gain.gain.setValueAtTime(0.055, at)
        gain.gain.exponentialRampToValueAtTime(0.004, at + 0.48)
        source.connect(gain).connect(mic)
        source.start(at)
        source.stop(at + 0.49)
      })
    }
  })
}
