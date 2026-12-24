import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { attachTestMic } from './testMic.mjs'
const browser = await chromium.launch({ channel: 'chrome' })
const page = await browser.newPage({ viewport: { width: 1280, height: 850 } })
const errors = []
page.on('pageerror', (e) => errors.push(e))
page.setDefaultTimeout(6000)
const click = (name) => page.getByRole('button', { name, exact: true }).click()
const open = (name) => page.locator('.arc-cover').filter({ hasText: name }).click()
const play = async (...notes) => {
  await page.evaluate((ns) => inject(ns), notes)
  await page.waitForTimeout(700)
}
const fit = async () => {
  await page
    .waitForFunction(() => document.documentElement.scrollWidth <= innerWidth, null, { timeout: 1000 })
    .catch(async () => {
      const layout = await page.evaluate(() => ({
        width: innerWidth,
        actual: document.documentElement.scrollWidth,
        overflow: Array.from(document.querySelectorAll('body *'))
          .filter((el) => el.getBoundingClientRect().right > innerWidth && !el.closest('svg'))
          .map((el) => el.tagName + '.' + el.className)
          .slice(0, 15),
      }))
      assert.fail('page overflow ' + JSON.stringify(layout))
    })
}
const shot = async (name) => {
  if (process.env.SHOTS) await page.screenshot({ path: '/tmp/' + name + '.png', fullPage: true })
}
try {
  await attachTestMic(page)
  await page.addInitScript(() => {
    window.sounds = { strings: 0, loops: 0 }
    const start = AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start = function (...args) {
      if (this.loop) sounds.loops++
      else if (this.buffer.numberOfChannels === 1) sounds.strings++
      return start.apply(this, args)
    }
  })
  await page.goto('http://127.0.0.1:5173/')
  await click('Games')
  await page.locator('.arc-cover').first().waitFor()
  await page.evaluate(() => document.fonts.ready)
  await shot('games')
  const titles = await page.locator('.arc-cover h3').allTextContents()
  assert.equal(titles.length, 10)
  for (const width of [900, 810, 700, 390, 320]) {
    await page.setViewportSize({ width, height: 800 })
    await fit()
    if (width === 390) await shot('games-mobile')
  }
  for (const title of titles) {
    console.log(title)
    await open(title.trim())
    assert.equal(await page.locator('.arc-level-list button:disabled').count(), 5)
    const loops = await page.evaluate(() => sounds.loops)
    await click('Try controls · unranked')
    await page.waitForFunction((previous) => sounds.loops > previous, loops)
    await page.locator('.arc-panel').waitFor()
    if (title.includes('Deepfall')) await page.locator('.arc-fork button').first().click()
    await fit()
    if (title.includes('Chord')) await shot('forge-mobile')
    await page.setViewportSize({ width: 1280, height: 850 })
    if (title.includes('Deepfall')) await shot('deep')
    const option = page.locator('.arc-option:enabled').first()
    await option.waitFor()
    const strings = await page.evaluate(() => sounds.strings)
    await option.click()
    assert.ok(
      await page.evaluate((before) => sounds.strings > before, strings),
      title + ' plays its guitar input',
    )
    await click('Pause')
    await click('Resume')
    await click('Levels')
    await click('All games')
    await page.setViewportSize({ width: 320, height: 745 })
  }
  assert.equal(await page.evaluate(() => localStorage.getItem('gw-arcade-1')), null)
  await page.setViewportSize({ width: 1280, height: 850 })
  await open('Constellation')
  await click('Play with guitar')
  await click('Enable microphone')
  await page.locator('.arc-options').waitFor()
  await play(45)
  await page.locator('.arc-options.retry').waitFor()
  for (const n of [55, 59, 64, 40]) await play(n)
  await page.getByText('Level clear', { exact: true }).waitFor()
  await shot('clear')
  await page.getByRole('button', { name: /Practice mistakes/ }).click()
  await play(55)
  await click('Next level')
  await click('Levels')
  assert.equal(await page.locator('.arc-level-list button:enabled').count(), 2)
  await click('Challenge')
  assert.equal(await page.locator('.arc-level-list button:enabled').count(), 1)
  await click('Guided')
  await click('All games')
  await open('Chord Forge')
  await click('Play with guitar')
  await play(40, 47, 52, 55, 59, 64)
  await page.getByText('1 / 8 sections').waitFor()
  await play(45, 52, 57, 60, 64)
  await page.getByText('2 / 8 sections').waitFor()
  await click('Levels')
  await click('All games')
  await open('Pulse Rider')
  await click('Play with guitar')
  await page.locator('.arc-pulse .rail-notes').waitFor()
  // Use the position on the actual rail as the timing reference.
  await page.waitForFunction(() => {
    const x = document.querySelector('.rail-notes').transform.baseVal[0]?.matrix.e
    return x > 7 && x < 14
  })
  await play(40)
  await page.getByText('1 / 12 required').waitFor()
  await click('Pause')
  const beat = await page.locator('.arc-badge').innerText()
  await page.waitForTimeout(1200)
  assert.equal(await page.locator('.arc-badge').innerText(), beat)
  await click('Resume')
  await click('Levels')
  await click('All games')
  await open('Echo Vault')
  const cueVolume = page.getByRole('slider', { name: 'Cue volume' })
  await cueVolume.fill('0.4')
  await click('Play with guitar')
  await page.getByText('Listen first').waitFor()
  await play(40)
  await page.getByText('Repeat the pattern').waitFor()
  assert.equal(await page.locator('.arc-options.retry').count(), 0)
  await page.getByText('0 / 2 tones').waitFor()
  assert.equal(await cueVolume.inputValue(), '0.4')
  await click('Pause')
  await click('Resume')
  await page.waitForTimeout(350)
  assert.equal(await page.getByText('Listen first').count(), 0)
  await click('Levels')
  await click('All games')
  await open('Deepfall')
  await click('Play with guitar')
  await page.locator('.arc-fork button').first().click()
  const guardNote = await page.locator('.arc-option strong').last().innerText()
  await play({ E2: 40, A2: 45, D3: 50, G3: 55 }[guardNote])
  await page.getByText('Charged strike', { exact: true }).waitFor()
  const enemy = await page.locator('.arc-badge').innerText()
  await page.reload()
  await click('Games')
  await open('Deepfall')
  await page.getByRole('button', { name: /Resume guided/ }).click()
  await click('Enable microphone')
  assert.equal(await page.locator('.arc-badge').innerText(), enemy)
  await page.getByText('Charged strike', { exact: true }).waitFor()
  await click('Levels')
  await click('All games')
  await open('Constellation')
  assert.equal(await page.locator('.arc-level-list button:enabled').count(), 2)
  assert.deepEqual(errors, [])
  console.log(
    'Ten game previews, guitar notes, chords, mistake review, level records and save/restore passed',
  )
} catch (e) {
  console.log((await page.locator('body').innerText()).slice(-650), errors)
  throw e
} finally {
  await browser.close()
}
