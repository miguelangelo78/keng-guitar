import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { attachTestMic } from './testMic.mjs'
const browser = await chromium.launch({ channel: 'chrome' })
const page = await browser.newPage({ viewport: { width: 1280, height: 850 } })
const errors = []
page.on('pageerror', (err) => errors.push(err))
page.setDefaultTimeout(5000)
const click = (name) => page.getByRole('button', { name, exact: true }).click()
const slider = page.getByRole('slider', { name: 'Song position' })
const position = async (expected) => assert.equal(Number(await slider.inputValue()), expected)
const listening = () => page.getByRole('button', { name: 'Pause', exact: true }).waitFor()
async function checkRetry(red) {
  const target = page.locator('.moving-notes .current')
  const frets = await target
    .locator('.fret')
    .evaluateAll((nodes) =>
      nodes.map((node) => [node.textContent, getComputedStyle(node).backgroundColor]),
    )
  assert.ok(frets.length > 0)
  for (const [fret, color] of frets) {
    assert.match(fret, /^\d+$/, 'the player still needs to see the fret number')
    assert.equal(color === 'rgb(255, 96, 107)', red)
  }
  if (red && (await target.locator('strong').count())) {
    assert.equal(
      await target.locator('strong').evaluate((node) => getComputedStyle(node).backgroundColor),
      'rgb(255, 96, 107)',
    )
  }
}
const play = async (...notes) => {
  await page.evaluate((notes) => inject(notes), notes)
  await page.waitForTimeout(650)
}
// Sample the actual drawing, independently of the already advanced song position.
async function checkSlide(notes) {
  const frames = await page.evaluate(async (notes) => {
    const slider = document.querySelector('.overview input')
    const start = slider.value
    const frames = []
    inject(notes)
    const until = performance.now() + 1700
    while (performance.now() < until) {
      const time = await new Promise(requestAnimationFrame)
      if (slider.value === start) continue
      const x = document.querySelector('.moving-notes .current').getBoundingClientRect().x
      const marker = document.querySelector('.playhead').getBoundingClientRect()
      const head = marker.x + marker.width / 2
      const mini = document.querySelector('.mini-head').getBoundingClientRect().x
      const grid = [...document.querySelectorAll('.beat-line')].some(
        (line) => Math.abs(line.getBoundingClientRect().x - x) < 0.1,
      )
      frames.push({ time, distance: x - head, grid, mini, wrap: Number(slider.value) < Number(start) })
      if (time - frames[0].time > 800) break
    }
    return frames
  }, notes)
  assert.ok(frames.length, 'expected the target to advance')
  assert.ok(Math.abs(frames.at(-1).distance) < 0.1)
  assert.ok(
    frames.every((frame) => frame.grid),
    'the beat grid should move with the target',
  )
  const moving = frames.filter((frame) => frame.distance > 1)
  assert.ok(new Set(moving.map((frame) => frame.distance)).size >= 10)
  assert.ok(moving.at(-1).time - moving[0].time > 300)
  assert.ok(moving.every((frame, i) => !i || frame.distance <= moving[i - 1].distance))
  if (!frames[0].wrap) {
    const travel = frames.at(-1).mini - frames[0].mini
    assert.ok(travel > 0)
    for (const frame of moving) {
      const progress = (frame.mini - frames[0].mini) / travel
      assert.ok(Math.abs(progress + frame.distance / moving[0].distance - 1) < 0.15)
    }
  }
}
try {
  await attachTestMic(page)
  await page.goto('http://127.0.0.1:5173/')
  await click('Settings')
  const grace = page.getByRole('slider', { name: 'Chord grace' })
  assert.equal(await grace.inputValue(), '300')
  await grace.press('End')
  await click('Close')
  await page.reload()
  await click('Settings')
  assert.equal(await grace.inputValue(), '450')
  await click('Close')
  await click('Wait for me')
  const total = await page.locator('.mini-event').count()
  assert.ok(total > 55)
  const rect = await slider.boundingBox()
  await page.mouse.move(rect.x + 1, rect.y + 12)
  await page.mouse.down()
  await page.mouse.move(rect.x + rect.width * 0.505, rect.y + 12, { steps: 8 })
  await page.mouse.up()
  await position(32)
  await slider.press('ArrowRight')
  await position(33)
  await click('Restart')
  await click('Lessons')
  await click('Practice')
  await click('Close')
  await page.getByRole('button', { name: 'Play', exact: true }).waitFor()
  await click('Tuner')
  await click('Practice')
  await click('Enable microphone')
  await listening()
  await page.waitForTimeout(1700)
  await position(0)
  await play(53)
  await position(0)
  assert.match(await page.locator('.step-hint').innerText(), /Try E3/)
  await checkRetry(true)
  await checkSlide([52])
  await position(1)
  await checkRetry(false)
  await click('Tuner')
  await click('Practice')
  await listening()
  await position(1)
  await click('Lessons')
  await click('Practice')
  await listening()
  await position(1)
  await click('Settings')
  await click('Close')
  await listening()
  await page.waitForTimeout(850)
  await position(1)
  // The track must still slide for notes, loop wraps and chords with OS animations off.
  await page.emulateMedia({ reducedMotion: 'reduce' })
  assert.ok(await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches))
  await checkSlide([52])
  await position(2)
  await click('Pause')
  await play(53)
  await position(2)
  await click('Play')
  await play(53)
  await position(3)
  await click('Loop section')
  await page.getByLabel('Loop start').selectOption('2')
  await page.getByLabel('Loop end').selectOption('3')
  await page.getByRole('switch', { name: 'Stop after a perfect pass' }).click()
  await click('Start loop')
  assert.equal(await page.locator('.mini-event').count(), total)
  assert.equal(await page.locator('.mini-event:not(.outside)').count(), 2)
  await position(2)
  await play(52)
  await position(2)
  await play(53)
  await position(3)
  await checkSlide([55])
  await position(2)
  await page.getByText(/Pass 2 · Last/).waitFor()
  await play(53)
  await play(55)
  await page.getByText('Perfect pass', { exact: true }).waitFor()
  await page.locator('dialog').getByRole('button', { name: 'Exit loop' }).click()
  await click('Lessons')
  await page.getByRole('button', { name: /Build an Em chord/ }).click()
  await click('View lesson')
  await click('Hear A+D')
  await click('Back to practice')
  await listening()
  await play(47)
  await position(2)
  await play(52)
  await position(4)
  await play(47)
  await position(4)
  assert.match(await page.locator('.step-hint').innerText(), /Let both strings ring together/)
  await checkRetry(true)
  await page.evaluate(() => inject([47, 52], 0, 0.37))
  await page.waitForTimeout(740)
  await position(6)
  await checkRetry(false)
  await play(47, 52)
  await position(8)
  for (const midi of [40, 47, 52, 55, 59, 64]) await play(midi)
  await position(16)
  await play(47, 52)
  await position(16)
  await page.evaluate(() => inject([40, 47, 52, 55, 59, 64], 0, 0.085))
  await page.waitForTimeout(800)
  await position(20)
  await play(40, 47, 52, 55, 59, 64)
  await page.getByText('Practice complete').waitFor()
  assert.match(await page.locator('dialog').innerText(), /12\/12/)
  await click('Practice again')
  await listening()
  await position(0)
  await slider.press('End')
  await play(40, 47, 52, 55, 59, 64)
  await page.getByText('Practice complete').waitFor()
  await click('Browse lessons')
  await page.getByRole('button', { name: /Em to Am/ }).click()
  await listening()
  await play(40)
  await position(0)
  await play(45, 52, 57, 60, 64)
  await position(0)
  await checkRetry(true)
  await checkSlide([40, 47, 52, 55, 59, 64])
  await position(4)
  await checkRetry(false)
  await page.setViewportSize({ width: 375, height: 812 })
  assert.equal(await page.evaluate(() => document.body.scrollWidth), 375)
  await play(45, 52, 57, 60, 64)
  await position(8)
  await slider.press('End')
  await play(40, 47, 52, 55, 59, 64)
  await page.getByText('Practice complete').waitFor()
  assert.equal(await page.evaluate(() => localStorage.getItem('gw-best')), null)
  await click('Switch to Play along')
  await position(0)
  await click('Play')
  await page.locator('.count').waitFor()
  assert.deepEqual(errors, [])
  console.log(
    'Wait for me: seeking, repeated notes, retries, looping, chords and returning to timed practice passed',
  )
} finally {
  await browser.close()
}
