import { renderString } from './guitar'

// Keep synthesis off the animation and microphone analysis thread.
self.onmessage = ({ data: { key, midi, row, variation } }) => {
  const samples = renderString(midi, row, variation)
  self.postMessage({ key, samples }, { transfer: [samples.buffer] })
}
