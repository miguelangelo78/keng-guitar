import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { attachTestMic } from './testMic.mjs'

const browser = await chromium.launch({ channel: 'chrome' })
const page = await browser.newPage()
page.setDefaultTimeout(4500)
const click = (name) => page.getByRole('button', { name, exact: true }).click()
const toggle = (name) => page.getByRole('switch', { name }).click()
try {
  await attachTestMic(page)
  await page.addInitScript(() => {
    const start = AudioBufferSourceNode.prototype.start
    window.starts = []
    AudioBufferSourceNode.prototype.start = function (...args) {
      starts.push(args[0])
      return start.apply(this, args)
    }
  })
  await page.goto('http://127.0.0.1:5173/')
  await click('Lessons')
  await click('Songs')
  await page.getByRole('button', { name: /Oh! Susanna.*Chords/ }).click()
  await click('Settings')
  await toggle('Four-beat count-in')
  await click('Close')
  // Four C strums (five strings each) plus three on-beat melody notes.
  const period = 60 / 112
  for (const lead of [true, false]) {
    if (!lead) {
      await click('Settings')
      await toggle('Include melody with chords')
      await click('Close')
    }
    await page.evaluate(() => (starts.length = 0))
    await click('Play')
    await page.waitForFunction(() => Number(document.querySelector('.overview input').value) >= 2.3)
    await click('Pause')
    const times = await page.evaluate(() => starts.map((t) => t - starts[0]))
    for (const beat of [0, 1, 1.5, 2]) {
      const voices = times.filter((time) => Math.abs(time - beat * period) < 0.075)
      assert.equal(voices.length, lead && beat !== 1.5 ? 6 : 5, JSON.stringify(times))
    }
    await page.getByRole('slider', { name: 'Song position' }).press('Home')
  }
  await click('Mic off')
  await click('Enable microphone')
  await page.getByText('Mic on').waitFor()
  await click('Loop section')
  await page.getByLabel('Loop start').selectOption('0')
  await page.getByLabel('Loop end').selectOption('3')
  await toggle('Stop after a perfect pass')
  await page.evaluate(() => (starts.length = 0))
  await click('Start loop')
  await page.evaluate((seconds) => {
    const C = [48, 52, 55, 60, 64]
    for (const beat of [0, 1, 1.5, 2]) inject(beat === 1.5 ? [...C].reverse() : C, beat * seconds)
  }, period)
  await page.getByText('Perfect pass', { exact: true }).waitFor()
  assert.match(await page.locator('dialog').innerText(), /4 correct · 0 wrong · 0 missed/)
  assert.equal(await page.evaluate(() => starts.length), 0)
  console.log('Layered preview, isolated chords, muted guide and timed strumming passed')
} finally {
  await browser.close()
}
