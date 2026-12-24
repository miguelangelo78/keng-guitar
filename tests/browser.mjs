// Run with a local dev server and Google Chrome. The simulated mic is a real
// Web Audio MediaStream, so no OS mic permission or audio hardware is needed.
import { chromium } from 'playwright'
import assert from 'node:assert/strict'

const browser = await chromium.launch({ channel: 'chrome' })
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
const errors = []
page.on('pageerror', (e) => errors.push(e))
page.setDefaultTimeout(4500)
const button = (name) => page.getByRole('button', { name, exact: true })
const click = (name) => button(name).click()
try {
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
    window.inject = (midi, start = 0, duration = 0.42) => {
      const source = ctx.createOscillator(),
        gain = ctx.createGain(),
        t = ctx.currentTime + start
      source.frequency.value = 440 * 2 ** ((midi - 69) / 12)
      source.type = 'triangle'
      gain.gain.setValueAtTime(0.14, t)
      gain.gain.exponentialRampToValueAtTime(0.02, t + duration)
      source.connect(gain).connect(mic)
      source.start(t)
      source.stop(t + duration)
    }
  })
  await page.goto('http://127.0.0.1:5173/')
  await click('Settings')
  const timing = page.getByRole('slider', { name: 'Timing window' })
  assert.equal(await timing.inputValue(), '45')
  await timing.press('Home')
  await click('Close')
  const tight = await page.locator('.hit-window').boundingBox()
  await click('Settings')
  await timing.press('End')
  await click('Close')
  const relaxed = await page.locator('.hit-window').boundingBox()
  assert.ok(Math.abs(relaxed.width - tight.width * 2) < 0.1)
  await page.reload()
  await click('Settings')
  assert.equal(await timing.inputValue(), '50')
  await click('Close')
  await click('View lesson')
  await click('Hear note')
  await click('Back to practice')
  await click('Tuner')
  await click('Enable microphone')
  await page.locator('dialog').getByRole('button', { name: 'Enable microphone' }).click()
  await button('Mic on').waitFor()
  await page.evaluate(() => inject(40, 0, 1))
  await page.getByText('In tune', { exact: true }).waitFor()
  assert.equal(await page.locator('.tune-note').textContent(), 'E2')
  await page.getByRole('button', { name: /String 5/ }).click()
  await page.evaluate(() => inject(45.24, 1, 1))
  await page.getByText('Sharp · Tune down').waitFor()
  await page.getByText('Waiting for a note').waitFor()
  await click('Lessons')
  await page.getByRole('button', { name: /First Frets/ }).click()
  await click('Settings')
  await page.getByRole('switch', { name: 'Four-beat count-in' }).click()
  // Headphones isolate the simulated guitarist from the guide. The same
  // pitches, played independently, should still earn points.
  await page.getByRole('switch', { name: 'Guide through headphones' }).click()
  await click('Close')
  await click('Playback speed')
  await click('1.25×')
  await click('Play')
  await button('Pause').waitFor()
  await page.evaluate(() => {
    // First Frets at 80 BPM. Intentionally play fret 3 for fret 1, skip fret 2.
    ;[50, 53, null, 53, 53, 52, 51, 50, 50, 52, 53, 52, 50].forEach((m, i) => {
      // Include one late and one early pluck outside the former 220 ms limit.
      const offset = i === 3 ? 0.265 : i === 4 ? -0.3 : 0
      if (m) inject(m, [0, 2, 4, 6, 8, 9, 10, 11, 12, 13, 14, 15, 16][i] * 0.75 + offset)
    })
  })
  await page.getByText('Correct · D3').waitFor()
  await page.getByText('Heard F3 · Try D♯3').waitFor()
  await page.getByText('Missed · E3').waitFor()
  await page.getByText('Session complete').waitFor({ timeout: 17000 })
  const results = await page.locator('dialog').innerText()
  console.log(results)
  assert.match(results, /11 correct · 1 wrong · 1 missed/)
  await click('Practice again')
  await click('Mic on')
  await click('Turn off microphone')
  await click('Play')
  await page.waitForTimeout(400)
  await click('Pause')
  await click('Restart')
  await page.reload()
  await click('Lessons')
  await page.getByText('Best 85%').waitFor()
  await page.setViewportSize({ width: 375, height: 812 })
  await click('Practice')
  await click('Play')
  await page.locator('.count').waitFor()
  await page.waitForFunction(() => Number.parseFloat(document.querySelector('.token')?.style.left) < 280)
  await click('Pause')
  await click('Restart')
  await page.evaluate(() => {
    navigator.mediaDevices.getUserMedia = async () => {
      throw new DOMException('Denied', 'NotAllowedError')
    }
  })
  await click('Mic off')
  await click('Enable microphone')
  await page.getByText(/permission was denied/).waitFor()
  await page.locator('dialog .action').click()
  assert.equal(await page.evaluate(() => document.body.scrollWidth), 375)
  assert.deepEqual(errors, [])
  console.log('Browser flow passed')
} finally {
  await browser.close()
}
