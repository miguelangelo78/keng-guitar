import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { attachTestMic } from './testMic.mjs'
const browser = await chromium.launch({ channel: 'chrome' })
const page = await browser.newPage({ viewport: { width: 1280, height: 850 } })
const errors = []
page.on('pageerror', (e) => errors.push(e))
page.setDefaultTimeout(4000)
const click = (name) => page.getByRole('button', { name, exact: true }).click()
const slider = page.getByRole('slider', { name: 'Song position' })
const song = async (name) => {
  await click('Lessons')
  await click('Songs')
  const query = typeof name === 'string' ? name.split(' · ')[0] : name.source.split('.*')[0]
  await page.getByRole('searchbox', { name: 'Find a song' }).fill(query)
  await page.getByRole('button', { name }).click()
}
try {
  await attachTestMic(page)
  await page.goto('http://127.0.0.1:5173/')
  await click('Lessons')
  await click('Chords')
  for (const name of ['Major', 'Minor', 'Dominant 7', 'Major 7', 'Minor 7']) {
    await click(name)
    assert.equal(await page.locator('.shape-keys button').count(), 12)
  }
  await page.getByRole('button', { name: /Ebm7/ }).click()
  await page.getByText('Build Ebm7', { exact: true }).waitFor()
  assert.equal(await page.locator('.chord-board .wire span').last().innerText(), '8')
  await click('View lesson')
  await click('Hear strum')
  await click('Back to practice')
  await click('Settings')
  await page.getByRole('switch', { name: 'Four-beat count-in' }).click()
  await click('Close')
  await click('Lessons')
  await click('Songs')
  const titles = []
  for (let i = 0; i < 5; i++) {
    const visible = await page.locator('.song-row h3').allTextContents()
    assert.equal(visible.length, i === 4 ? 6 : 8)
    titles.push(...visible)
    if (i < 4) await click('Next page')
  }
  assert.equal(new Set(titles).size, 38)
  assert.equal(await page.getByRole('button', { name: 'Next page' }).isDisabled(), true)
  await click('Previous page')
  await click('Song page 5')
  const find = page.getByRole('searchbox', { name: 'Find a song' })
  await find.fill('metal')
  assert.equal(await page.locator('.song-row').count(), 5)
  await find.fill('metallica')
  assert.deepEqual(await page.locator('.song-row h3').allTextContents(), [
    'Nothing Else Matters',
    'Enter Sandman',
  ])
  await find.fill('fur elise')
  assert.deepEqual(await page.locator('.song-row h3').allTextContents(), ['Für Elise'])
  await find.fill('oh susanna')
  assert.deepEqual(await page.locator('.song-row h3').allTextContents(), ['Oh! Susanna'])
  await find.fill('no matches')
  await click('Show all songs')
  assert.equal(await page.locator('.song-parts button').count(), 16)
  for (const title of titles.slice(3)) {
    for (const part of ['Melody', 'Chords']) {
      await find.fill(title)
      await page.getByRole('button', { name: title + ' · ' + part }).click()
      assert.equal(await page.locator('h1').innerText(), title)
      assert.ok((await page.locator('.mini-event').count()) >= 8)
      await click('View lesson')
      await page
        .getByRole('button', { name: part === 'Chords' ? 'Hear strum' : 'Hear note', exact: true })
        .click()
      await click('Back to practice')
      await click('Play')
      await page.waitForTimeout(200)
      assert.ok(Number(await slider.inputValue()) > 0, title + ' ' + part)
      await click('Pause')
      await click('Lessons')
      await click('Songs')
    }
  }
  for (const [name, bpm, rate] of [
    [/Greensleeves.*Melody/, 64, 3.2],
    [/La Bamba.*Chords/, 128, 128 / 60],
    [/Saints.*Melody/, 120, 2],
    [/Amazing Grace.*Chords/, 72, 1.2],
    [/Rising Sun.*Picking/, 78, 3.9],
  ]) {
    await song(name)
    assert.equal(await page.locator('.bpm').innerText(), bpm + ' BPM')
    await click('Play')
    await page.waitForTimeout(300)
    const start = await page.evaluate(() => [
      ctx.currentTime,
      Number(document.querySelector('.overview input').value),
    ])
    await page.waitForTimeout(1750)
    const end = await page.evaluate(() => [
      ctx.currentTime,
      Number(document.querySelector('.overview input').value),
    ])
    await click('Pause')
    const measured = (end[1] - start[1]) / (end[0] - start[0])
    console.log(name, measured, 'tab steps per second')
    assert.ok(Math.abs(measured - rate) < 0.15)
  }
  await page.setViewportSize({ width: 375, height: 812 })
  await click('Playback speed')
  await click('0.5×')
  assert.equal(await page.locator('.bpm').innerText(), '39 BPM')
  await click('Playback speed')
  await page.getByRole('button', { name: /Full tempo/ }).click()
  await click('Loop section')
  assert.equal(
    await page.getByRole('button', { name: '100%', exact: true }).getAttribute('aria-pressed'),
    'true',
  )
  await click('Close')
  await song(/Canon in D.*Chords/)
  await click('Settings')
  const include = page.getByRole('switch', { name: 'Include melody with chords' })
  assert.equal(await include.getAttribute('aria-checked'), 'true')
  await include.click()
  await click('Close')
  await click('Lessons')
  await page.getByRole('button', { name: 'Song page 2' }).waitFor()
  assert.equal(
    await page.getByRole('button', { name: 'Song page 2' }).getAttribute('aria-current'),
    'page',
  )
  await click('Next')
  await click('Song page 4')
  assert.equal(await page.locator('.song-row').count(), 8)
  assert.equal(await page.evaluate(() => document.body.scrollWidth), 375)
  await song(/Saints.*Chords/)
  await click('Lessons')
  await click('Songs')
  assert.equal(await page.evaluate(() => document.body.scrollWidth), 375)
  await click('Single notes')
  await page.getByRole('button', { name: /Open Strings/ }).click()
  await click('Wait for me')
  await slider.press('ArrowRight')
  await click('Play')
  await click('Enable microphone')
  await page.getByText('Mic on').waitFor()
  await page.evaluate(() => inject([47]))
  await page
    .locator('.step-hint')
    .getByText(/Heard B2 · Try A2/)
    .waitFor()
  await page.waitForTimeout(600)
  await page.evaluate(() => inject([45]))
  await page
    .locator('.step-hint')
    .getByText(/Correct · A2/)
    .waitFor()
  assert.equal(await slider.inputValue(), '4')
  // Check both untimed parts of each song against independently specified
  // starting pitches and voicings, including low E pickups and split bars.
  const G = [43, 47, 50, 55, 59, 67],
    C = [48, 52, 55, 60, 64],
    Em = [40, 47, 52, 55, 59, 64],
    Am = [45, 52, 57, 60, 64],
    D = [50, 57, 62, 66]
  const starts = [
    ['Happy Birthday', 50, G],
    ['Jingle Bells', 59, G],
    ['Auld Lang Syne', 50, G],
    ['Silent Night', 55, C],
    ['Oh! Susanna', 48, C],
    ['Drunken Sailor', 59, Em],
    ['Bella Ciao', 40, Am],
    ['La Bamba', 48, C],
    ['Greensleeves', 57, Am],
    ['Canon in D', 50, D],
    ['Wellerman', 52, Am],
    ['Für Elise', 64, Am],
    ['Old MacDonald Had a Farm', 55, G],
    ['Korobeiniki', 59, [47, 51, 57, 59, 66]],
    ['Iron Man', 47, [47, 54, 59]],
    ['Nothing Else Matters', 40, Em],
    ['Enter Sandman', 40, [40, 47, 52]],
    ['Crazy Train', 42, [42, 49, 54]],
    ['Breaking the Law', 45, [45, 52, 57]],
  ]
  for (const [title, midi, shape] of starts) {
    for (const [part, pitches] of [
      ['Melody', [midi]],
      ['Chords', shape],
    ]) {
      await song(title + ' · ' + part)
      await page.getByRole('button', { name: 'Pause', exact: true }).waitFor()
      await page.waitForTimeout(200)
      assert.equal(await slider.inputValue(), '0')
      await page.evaluate((notes) => inject(notes), pitches)
      await page
        .locator('.step-hint')
        .getByText(/Correct ·/)
        .waitFor()
      assert.ok(Number(await slider.inputValue()) > 0, title + ' ' + part)
      await page.waitForTimeout(500)
    }
  }
  assert.deepEqual(errors, [])
  console.log('Chord library, songs, tempo, mobile and open A checks passed')
} finally {
  await browser.close()
}
