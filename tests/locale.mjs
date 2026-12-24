import assert from 'node:assert/strict'
import { attachTestMic } from './testMic.mjs'
import { chromium } from 'playwright'

const browser = await chromium.launch({ channel: 'chrome' })
const page = await browser.newPage({ viewport: { width: 1280, height: 850 } })
const errors = []
page.on('pageerror', (e) => errors.push(e))
page.setDefaultTimeout(4500)
const click = (name) => page.getByRole('button', { name, exact: true }).click()
const toggle = async (lang) => {
  await page.locator('.language-button').click()
  await page.locator('html[lang=' + lang + ']').waitFor()
}
const fit = async (width) => {
  await page.setViewportSize({ width, height: 830 })
  const { scroll, overlap } = await page.evaluate(() => {
    const bounds = Array.from(document.querySelectorAll('.brand, nav, .tools')).map((el) =>
      el.getBoundingClientRect(),
    )
    const overlap = bounds.some((a, i) =>
      bounds
        .slice(i + 1)
        .some(
          (b) =>
            a.right > b.left + 1 && b.right > a.left + 1 && a.bottom > b.top + 1 && b.bottom > a.top + 1,
        ),
    )
    return { scroll: document.documentElement.scrollWidth, overlap }
  })
  assert.ok(scroll <= width && !overlap, JSON.stringify({ width, scroll, overlap }))
}
const inspect = async (name) => {
  if (!process.env.SHOTS) return
  await page.screenshot({ path: '/tmp/kg-' + name + '.png' })
  const lines = (await page.locator('body').innerText())
    .split('\n')
    .filter((line) => /[a-z]{3}/i.test(line))
  console.log(name, lines.join(' | ').slice(0, 350))
}
try {
  await attachTestMic(page)
  await page.addInitScript(() => {
    if (!localStorage.getItem('gw-best')) {
      localStorage.setItem('gw-lesson', '0')
      localStorage.setItem('gw-best', '{"0":95}')
      localStorage.setItem('gw-volume', '0.37')
    }
  })
  await page.goto(process.env.APP_URL ?? 'http://127.0.0.1:5173/')
  await page.getByText('Open Strings', { exact: true }).first().waitFor()
  await page.evaluate(() => document.fonts.ready)
  const widths = [320, 360, 390, 430, 680, 681, 760, 800, 801, 950, 1024, 1280]
  for (const width of widths) await fit(width)
  await toggle('th')
  await page.getByText('สายเปล่า', { exact: true }).first().waitFor()
  await inspect('practice')
  for (const width of widths) {
    await fit(width)
    if (width === 360) await inspect('mobile')
  }
  await click('รอฉันเล่น')
  await toggle('en')
  assert.equal(
    await page.getByRole('button', { name: 'Wait for me' }).getAttribute('aria-pressed'),
    'true',
  )
  await toggle('th')
  await page.reload()
  await page.locator('html[lang=th]').waitFor()
  for (const [name, key] of [
    ['ตั้งค่า', 'settings'],
    ['ดูบทเรียน', 'guide'],
    ['วนซ้ำบางช่วง', 'loop'],
  ]) {
    await click(name)
    await page.locator('dialog[open]').waitFor()
    await inspect(key)
    await click('ปิด')
  }
  for (const [label, key] of [
    ['บทเรียน', 'lessons'],
    ['ตั้งสาย', 'tuner'],
    ['เกม', 'games'],
  ]) {
    await page.locator('nav').getByText(label, { exact: true }).click()
    await inspect(key)
    await fit(320)
    await fit(1280)
    if (key === 'lessons') {
      await page.locator('.filters').first().getByText('เพลง', { exact: true }).click()
      await page.getByLabel('ค้นหาเพลง').fill('เมทัล')
      assert.equal(await page.locator('.song-row').count(), 5)
    }
    if (key === 'tuner') {
      await click('เปิดไมโครโฟน')
      await page.locator('dialog .action').click()
      await page.locator('.mic.online').waitFor()
      await page.evaluate(() => inject([45]))
      await page.getByText('เสียงตรงแล้ว', { exact: true }).waitFor()
      await toggle('en')
      await page.locator('.mic.online').waitFor()
      await toggle('th')
      await page.locator('.mic.online').click()
      await click('ปิดไมโครโฟน')
    }
  }
  await page.locator('.arc-cover').filter({ hasText: 'Deepfall' }).click()
  await inspect('cover')
  await click('ลองเล่น · ไม่เก็บคะแนน')
  await page.locator('.arc-fork button').first().click()
  await page
    .getByText(/โจมตี ·/)
    .first()
    .waitFor()
  await inspect('run')
  await fit(360)
  await inspect('runmobile')
  await toggle('en')
  await page
    .getByText(/Strike ·/)
    .first()
    .waitFor()
  assert.deepEqual(
    await page.evaluate(() =>
      ['gw-language', 'gw-lesson', 'gw-best', 'gw-volume'].map((k) => localStorage.getItem(k)),
    ),
    ['en', '0', '{"0":95}', '0.37'],
  )
  await page.reload()
  await toggle('th')
  await page.locator('nav').getByText('บทเรียน').click()
  await click('ไมเนอร์')
  await page.locator('.shape-keys button').filter({ hasText: /^Em/ }).click()
  await page.getByText('ฝึกจับคอร์ด Em', { exact: true }).first().waitFor()
  await click('ดูบทเรียน')
  const chord = await page.locator('dialog').innerText()
  assert.match(chord, /เฟรต 2/)
  assert.doesNotMatch(chord, /finger|fret|strum|strings/i)
  await inspect('chord')
  assert.deepEqual(errors, [])
  console.log('English and Thai navigation, layout, practice state, game state and persistence passed')
} finally {
  await browser.close()
}
