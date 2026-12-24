import { attachTestMic } from './testMic.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'

const browser = await chromium.launch({ channel: 'chrome' })
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
page.setDefaultTimeout(6500)
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
const url = process.env.APP_URL ?? 'http://127.0.0.1:5173/'
const click = (name) => page.getByRole('button', { name, exact: true }).click()
const shot = async (name) => {
  if (process.env.SHOTS) await page.screenshot({ path: '/tmp/tv-' + name + '.png' })
}
const sizes = [
  [640, 360],
  [800, 450],
  [960, 540],
  [1024, 768],
  [1280, 650],
  [1280, 720],
  [1366, 768],
  [1920, 1080],
  [3840, 2160],
]
async function layout(label) {
  for (const [width, height] of sizes) {
    await page.setViewportSize({ width, height })
    await page.waitForFunction(
      () =>
        Math.abs(
          parseFloat(document.querySelector('.app').style.getPropertyValue('--practice-scale')) -
            Math.min(document.documentElement.clientWidth / 1220, innerHeight / 800),
        ) < 0.001,
    )
    const problem = await page.evaluate(() => {
      const root = document.documentElement
      const bounds = (s) => document.querySelector(s).getBoundingClientRect()
      if (document.querySelector('.tuner'))
        return root.scrollHeight > innerHeight ? ['tuner overflow', root.scrollHeight] : []
      const controls = bounds('.controls')
      const stage = bounds('.stage')
      const issues = []
      if (root.scrollWidth > innerWidth || root.scrollHeight > innerHeight)
        issues.push(['overflow', root.scrollWidth, root.scrollHeight])
      if (stage.top < 4 || controls.bottom > innerHeight - 5) issues.push('outside safe area')
      if (bounds('.title').right >= bounds('.mode-tabs').left) issues.push('overlap')
      if (bounds('.primary').right > bounds('.sound-toggle').left) issues.push('controls')
      const tab = bounds('.highway')
      for (const el of document.querySelectorAll('.stack strong,.token .fret')) {
        const rect = el.getBoundingClientRect()
        if (rect.y < tab.y - 1 || rect.bottom > tab.bottom + 1) issues.push('clipped note')
      }
      return issues
    })
    if (width === 1280 && height === 720) await shot(label)
    if (problem.length) errors.push({ label, width, height, problem })
  }
}
try {
  await attachTestMic(page)
  await page.addInitScript(() => {
    delete Array.prototype.findLast
    delete Array.prototype.findLastIndex
    delete Array.prototype.at
    delete Object.hasOwn
    delete window.AudioBuffer
    window.frame = requestAnimationFrame.bind(window)
    // Simulate a TV delivering only a few JS animation frames per second.
    window.requestAnimationFrame = (cb) =>
      frame((now) => {
        if (window.slowFrames) setTimeout(() => cb(performance.now()), 280)
        else cb(now)
      })
    const connect = GainNode.prototype.connect
    GainNode.prototype.connect = function (out, ...args) {
      if (out === this.context.destination) {
        window.meter = this.context.createAnalyser()
        connect.call(this, meter)
      }
      return connect.call(this, out, ...args)
    }
    window.starts = []
    const start = AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start = function (...args) {
      starts.push(args[0])
      return start.apply(this, args)
    }
  })
  await page.goto(url)
  await page.locator('.stage').waitFor()
  await page.evaluate(() => document.fonts.ready)
  await layout('practice')
  await page.setViewportSize({ width: 1280, height: 720 })
  await click('Settings')
  await page.getByRole('switch', { name: 'Four-beat count-in' }).click()
  await click('Close')
  await page.evaluate(() => {
    window.slowFrames = true
  })
  await click('Play')
  const sample = await page.evaluate(async () => {
    const samples = new Float32Array(meter.fftSize)
    const peak = () => {
      meter.getFloatTimeDomainData(samples)
      return Math.max(...samples)
    }
    const position = () => document.querySelector('.moving-notes .slide-layer').getBoundingClientRect().x
    let level = 0,
      frames = 0,
      moved = 0,
      x = position()
    const until = performance.now() + 1800
    while (performance.now() < until) {
      await new Promise(frame)
      const next = position()
      if (next < x - 0.1) moved++
      frames++
      x = next
      level = Math.max(level, peak())
    }
    return { level, frames, moved, starts: starts.map((t) => t - starts[0]) }
  })
  console.log('Slow animation frame test', sample)
  assert.ok(sample.level > 0.005)
  assert.ok(sample.moved > sample.frames * 0.7)
  assert.ok(sample.starts.length >= 3)
  assert.ok(Math.abs(sample.starts[2] - 1.5) < 0.08)
  await page.evaluate(() => {
    window.slowFrames = false
  })
  await click('Pause')
  await click('Restart')
  await click('Lesson guitar')
  assert.equal(await page.locator('.sound-toggle').getAttribute('aria-pressed'), 'false')
  await click('Play')
  await page.waitForTimeout(300)
  await click('Lesson guitar')
  await page.waitForFunction(() => starts.length > 3)
  await click('Pause')
  await click('Mic off')
  await click('Enable microphone')
  await page.locator('.mic.online').waitFor()
  assert.equal(await page.locator('.sound-toggle').getAttribute('aria-pressed'), 'false')
  await page.evaluate(() => {
    starts.length = 0
  })
  await click('Play')
  await page.waitForTimeout(400)
  assert.equal(await page.evaluate(() => starts.length), 0)
  await click('Guide through headphones')
  await page.waitForFunction(() => starts.length > 0)
  await click('Pause')
  await click('Wait for me')
  await click('Play')
  await click('Hear note')
  await page.getByRole('button', { name: 'Play', exact: true }).waitFor()
  assert.ok(await page.evaluate(() => starts.length >= 2))
  await page.evaluate(() => {
    localStorage.setItem('gw-lesson', '14')
    localStorage.setItem('gw-language', 'th')
  })
  await page.reload()
  await page.getByText('When the Saints Go Marching In', { exact: true }).first().waitFor()
  await layout('chords')
  await page.locator('nav').getByText('ตั้งสาย').click()
  await layout('tuner')
  await page.locator('nav').getByText('ฝึกเล่น').click()
  await click('รอฉันเล่น')
  await layout('wait')
  await page.locator('.expand').click()
  await layout('focus')
  await page.locator('.expand').click()
  await click('วนซ้ำบางช่วง')
  await click('เริ่มวนซ้ำ')
  await page.locator('dialog[open]').waitFor()
  await click('ปิด')
  await page.locator('.loop-strip').waitFor()
  await layout('loop')
  assert.deepEqual(errors, [])
  console.log('TV layouts, Thai, focus mode, browser compatibility, playback and animation passed')
} finally {
  await browser.close()
}
