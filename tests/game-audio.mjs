import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { attachTestMic } from './testMic.mjs'
const browser = await chromium.launch({ channel: 'chrome' })
const page = await browser.newPage({ viewport: { width: 390, height: 820 } })
const errors = []
page.on('pageerror', (error) => errors.push(error))
page.setDefaultTimeout(7000)
const click = (name) => page.getByRole('button', { name, exact: true }).click()
const choose = async (name) => {
  await page.locator('.arc-cover').filter({ hasText: name }).click()
}
const launch = async (name) => {
  await choose(name)
  await click('Try controls · unranked')
  await page.locator('.arc-panel').waitFor()
}
const adjust = (name, value) => page.getByRole('slider', { name, exact: true }).fill(String(value))
const back = async () => {
  await click('Levels')
  await click('All games')
}
const quiet = async () => {
  await page.waitForTimeout(350)
  assert.ok(await page.evaluate(() => rms() < 0.00001), 'expected silence')
}
const audible = () => page.waitForFunction(() => rms() > 0.0005)
try {
  await attachTestMic(page)
  await page.addInitScript(() => {
    const connect = AudioNode.prototype.connect
    AudioNode.prototype.connect = function (to, ...args) {
      if (to === this.context.destination) {
        window.output = this
        const meter = this.context.createAnalyser()
        meter.fftSize = 4096
        this.connect(meter)
        const data = new Float32Array(meter.fftSize)
        window.rms = () => {
          meter.getFloatTimeDomainData(data)
          return Math.sqrt(data.reduce((s, v) => s + v * v, 0) / data.length)
        }
      }
      return connect.call(this, to, ...args)
    }
    window.starts = []
    const start = AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start = function (when, offset, duration) {
      starts.push({
        loop: this.loop,
        at: when,
        offset,
        duration,
        channels: this.buffer.numberOfChannels,
      })
      return start.apply(this, arguments)
    }
  })
  await page.goto('http://127.0.0.1:5173/')
  await click('Games')
  await launch('Chord Forge')
  await audible()
  await page.locator('.arc-mix summary').click()
  await adjust('Music', 0)
  await adjust('Effects', 0)
  await quiet()
  await page.keyboard.press('1')
  await audible()
  const strum = await page.evaluate(() => starts.filter((s) => s.channels === 1))
  assert.equal(strum.length, 6)
  assert.ok(strum[5].at - strum[0].at > 0.04)
  await adjust('Guitar', 0)
  await quiet()
  await adjust('Effects', 1)
  await page.locator('.arc-option').first().click()
  await audible()
  assert.ok(await page.evaluate(() => starts.some((s) => s.offset === 4)), 'hammer effect')
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  await adjust('Music', 0.6)
  await click('Pause')
  await quiet()
  await click('Resume')
  await audible()
  await back()
  await quiet()
  await launch('Reef Rescue')
  await page.locator('.arc-mix summary').click()
  assert.equal(await page.getByRole('slider', { name: 'Music', exact: true }).inputValue(), '0.6')
  await adjust('Music', 0)
  await adjust('Guitar', 1)
  await adjust('Effects', 0)
  await quiet()
  await page.locator('.arc-option').first().click()
  await audible()
  await adjust('Effects', 0.55)
  await adjust('Music', 0.34)
  await back()
  await quiet()
  // Feed the actual master output back into the detector through a delayed speaker path.
  await choose('Chord Forge')
  await click('Play with guitar')
  await click('Enable microphone')
  await page.locator('.arc-panel').waitFor()
  await page.evaluate(() => {
    const delay = ctx.createDelay(),
      gain = ctx.createGain()
    delay.delayTime.value = 0.064
    gain.gain.value = 0.22
    output.connect(delay).connect(gain).connect(mic)
  })
  await audible()
  await page.waitForTimeout(1700)
  await page.getByText('0 / 8 sections').waitFor()
  assert.equal(await page.locator('.arc-options.retry').count(), 0)
  await page.evaluate(() => inject([40, 47, 52, 55, 59, 64]))
  await page.getByText('1 / 8 sections').waitFor()
  await page.waitForTimeout(1250)
  await page.getByText('1 / 8 sections').waitFor()
  assert.equal(await page.locator('.arc-options.retry').count(), 0)
  await back()
  await choose('Constellation')
  await click('Play with guitar')
  await audible()
  await page.waitForTimeout(1800)
  await page.getByText('0 / 4 lines').waitFor()
  assert.equal(await page.locator('.arc-options.retry').count(), 0)
  await click('Lessons')
  await quiet()
  assert.deepEqual(errors, [])
  console.log(
    'Verified music, keyboard strum, mouse pluck, effects, gain controls, pause, exit and speaker leakage.',
  )
} catch (e) {
  console.log((await page.locator('body').innerText()).slice(-500), errors)
  throw e
} finally {
  await browser.close()
}
