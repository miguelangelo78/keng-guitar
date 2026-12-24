// Route a delayed, attenuated copy of the speaker mix to a synthetic microphone.
// No other input is connected, so any detected hit or wrong note is a bug.
import { chromium } from 'playwright'
import assert from 'node:assert/strict'

const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage()
  page.setDefaultTimeout(5000)
  await page.addInitScript(() => {
    // Simulate a user who previously had the guide enabled.
    localStorage.setItem('gw-guide', 'true')
    const connect = AudioNode.prototype.connect
    AudioNode.prototype.connect = function (target, ...args) {
      if (target === this.context.destination) {
        window.master = this
      }
      return connect.call(this, target, ...args)
    }
    navigator.mediaDevices.getUserMedia = async () => {
      const ctx = master.context,
        mic = ctx.createMediaStreamDestination()
      const delay = ctx.createDelay(),
        gain = ctx.createGain()
      delay.delayTime.value = 0.064
      gain.gain.value = 0.18
      master.connect(delay).connect(gain).connect(mic)
      return mic.stream
    }
  })
  const click = (name) => page.getByRole('button', { name, exact: true }).click()
  await page.goto('http://127.0.0.1:5173/')
  await click('Mic off')
  await click('Enable microphone')
  await page.getByText('Mic on').waitFor()
  await click('Settings')
  await page.getByRole('switch', { name: 'Four-beat count-in' }).click()
  await click('Close')
  await click('Metronome')
  for (const mode of ['default', 'headphones']) {
    if (mode === 'headphones') {
      await click('Restart')
      await click('Settings')
      const guide = page.getByRole('switch', { name: 'Guide through headphones' })
      assert.equal(await guide.getAttribute('aria-checked'), 'false')
      await guide.click()
      await click('Close')
    }
    await click('Play')
    await page.waitForTimeout(4150)
    await click('Pause')
    const feedback = await page.locator('.feedback').innerText()
    console.log(mode, feedback)
    assert.match(feedback, /Score\s+0\b/)
    assert.match(feedback, /Missed/)
    assert.equal(await page.locator('.token.wrong, .token.hit').count(), 0)
  }
  await click('Lessons')
  await page.getByRole('button', { name: /Strum Em/ }).click()
  await click('Play')
  await page.getByText('Missed · Em').waitFor()
  await click('Pause')
  assert.match(await page.locator('.feedback').innerText(), /Score\s+0\b/)
  console.log('Chord playback earned no points')
  await click('Lessons')
  await click('Songs')
  await page.getByRole('searchbox', { name: 'Find a song' }).fill('La Bamba')
  await page.getByRole('button', { name: /La Bamba.*Chords/ }).click()
  await click('Play')
  await page.waitForTimeout(4200)
  await click('Pause')
  assert.match(await page.locator('.feedback').innerText(), /Score\s+0\b/)
  assert.equal(await page.locator('.stack.hit, .stack.wrong').count(), 0)
  console.log('Full-tempo chords and melody earned no points')
  await click('Lessons')
  await page.getByRole('searchbox', { name: 'Find a song' }).fill('metal')
  await page.getByRole('button', { name: /Enter Sandman.*Chords/ }).click()
  await click('Play')
  await page.waitForTimeout(4400)
  await click('Pause')
  assert.match(await page.locator('.feedback').innerText(), /Score\s+0\b/)
  assert.equal(await page.locator('.stack.hit, .stack.wrong').count(), 0)
  console.log('Overdriven riff and power chords earned no points')
} finally {
  await browser.close()
}
