import { test, expect, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
declare global {
  interface Window {
    audibleClips: number
  }
}

const btn = (p: Page, name: string) => p.getByRole('button', { name, exact: true })
const photo = (p: Page) => p.locator('input[aria-label="Photo"]')
const errors: string[] = []
test.beforeEach(async ({ page }) => {
  errors.length = 0
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  page.on('request', (req) => {
    if (!/^(http:\/\/127\.0\.0\.1:4173\/|data:|blob:)/.test(req.url()) || req.method() !== 'GET')
      errors.push(req.method() + ' ' + req.url().slice(0, 60))
  })
  await page.goto('/')
  await expect(page.locator('html')).toHaveAttribute('lang', 'te')
  await btn(page, 'EN').click()
})
test.afterEach(() => {
  expect(errors).toEqual([])
})
async function start(p: Page) {
  await photo(p).setInputFiles('public/art/amma.webp')
  await btn(p, 'Start my dishti').click()
  await expect(btn(p, 'Pause')).toBeVisible()
}
test('real-time 15 line playback and audio/video download', async ({ page }, testInfo) => {
  test.setTimeout(180000)
  await page.evaluate(() => {
    const original = AudioBufferSourceNode.prototype.start
    Object.assign(window, { audibleClips: 0 })
    AudioBufferSourceNode.prototype.start = function (...args) {
      if (this.buffer?.getChannelData(0).some((sample) => sample > 0.05)) window.audibleClips++
      return original.apply(this, args)
    }
  })
  await start(page)
  for (let i = 1; i <= 15; i++) {
    await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow', String(i), {
      timeout: 11000,
    })
    if (i === 8) {
      await page.waitForTimeout(1400)
      await page.screenshot({ path: testInfo.outputPath('ritual.jpg') })
    }
  }
  await expect(btn(page, 'Certificate · PNG')).toBeVisible({ timeout: 10000 })
  expect(await page.evaluate(() => window.audibleClips)).toBe(15)
  await page.screenshot({ path: testInfo.outputPath('final.jpg') })
  const png = page.waitForEvent('download')
  await btn(page, 'Certificate · PNG').click()
  const cert = await png
  const bytes = await readFile(await cert.path())
  expect([bytes.readUInt32BE(16), bytes.readUInt32BE(20)]).toEqual([1080, 1350])
  await cert.saveAs(testInfo.outputPath('certificate.png'))
  await btn(page, 'Create video').click()
  await expect(page.locator('progress')).toBeVisible()
  await expect(btn(page, 'Download video')).toBeVisible({ timeout: 85000 })
  const video = page.waitForEvent('download')
  await btn(page, 'Download video').click()
  const movie = await video
  await movie.saveAs(testInfo.outputPath(movie.suggestedFilename()))
  expect((await readFile(await movie.path())).length).toBeGreaterThan(100000)
  await btn(page, 'Replay ritual').click()
  await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '1')
})
test('phone photo handling, crop, camera, settings and controls', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await photo(page).setInputFiles({
    name: 'broken.jpg',
    mimeType: 'image/jpeg',
    buffer: Buffer.from('broken'),
  })
  await expect(page.getByRole('alert')).toContainText('Couldn’t read')
  await btn(page, 'Take a photo').click()
  await btn(page, 'Capture').click()
  await expect(btn(page, 'Replace')).toBeVisible()
  for (const type of ['jpeg', 'png', 'webp']) {
    const data = await page.evaluate((mime) => {
      const el = document.createElement('canvas')
      el.width = 400
      el.height = 200
      const c = el.getContext('2d')!
      c.fillStyle = 'blue'
      c.fillRect(0, 0, 200, 200)
      c.fillStyle = 'red'
      c.fillRect(200, 0, 200, 200)
      return el.toDataURL('image/' + mime)
    }, type)
    await photo(page).setInputFiles({
      name: 'picture.' + type,
      mimeType: 'image/' + type,
      buffer: Buffer.from(data.split(',')[1], 'base64'),
    })
    await expect
      .poll(() =>
        page
          .locator('canvas')
          .evaluate((c: HTMLCanvasElement) => c.getContext('2d')!.getImageData(450, 300, 1, 1).data[0]),
      )
      .toBeGreaterThan(245)
    await page.getByRole('slider').fill('2')
    await page.locator('canvas').press('ArrowLeft')
    await btn(page, 'Remove').click()
  }
  await btn(page, 'Ritual settings').click()
  await btn(page, 'Funny').click()
  await btn(page, 'Harathi').click()
  await btn(page, 'Done').click()
  await start(page)
  await btn(page, 'Pause').click()
  const pixels = () => page.locator('canvas').evaluate((c: HTMLCanvasElement) => c.toDataURL().slice(-5000))
  const frozen = await pixels()
  await page.waitForTimeout(350)
  expect(await pixels()).toBe(frozen)
  await btn(page, 'Resume').click()
  await btn(page, 'Skip').click()
  await btn(page, 'Skip').click()
  await expect(page.locator('.captions')).toContainText('harathi')
  await btn(page, 'Mute').click()
  await btn(page, 'Unmute').click()
  await btn(page, 'Replay').click()
  await btn(page, 'Restart ritual').click()
  await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '1')
  await btn(page, 'Photo').click()
  await btn(page, 'Remove').click()
  await expect(btn(page, 'Choose photo')).toBeVisible()
})
test('custom voice consent, recording, preview, overwrite, skip and deletion', async ({ page }) => {
  await btn(page, 'Add mother’s voice').click()
  await expect(btn(page, 'Record')).toBeDisabled()
  await page.getByRole('checkbox').check()
  await btn(page, 'Record').click()
  await expect(page.getByText(/Stop ·/)).toBeVisible()
  await page.waitForTimeout(1200)
  await page.getByText(/Stop ·/).click()
  await expect(page.getByText('1/15 recorded')).toBeVisible()
  await page.getByRole('button', { name: /^\d+\.\d s$/ }).click()
  await expect(btn(page, 'Re-record')).toBeEnabled()
  const previousDuration = await page.getByRole('button', { name: /^\d+\.\d s$/ }).innerText()
  await page.locator('input[aria-label=Audio]').setInputFiles('public/voice/bye.mp3')
  await expect(page.getByRole('button', { name: /^\d+\.\d s$/ })).not.toHaveText(previousDuration)
  await btn(page, 'Next').click()
  await btn(page, 'Skip').click()
  await page.locator('input[aria-label=Audio]').setInputFiles('public/voice/light.mp3')
  await expect(page.getByText('2/15 recorded')).toBeVisible()
  await btn(page, 'Delete').click()
  await btn(page, 'Close').click()
  await btn(page, 'Mother’s voice · 1/15').click()
  await btn(page, 'Delete all recordings').click()
  await btn(page, 'Tap again to confirm').click()
  await expect(page.getByText('0/15 recorded')).toBeVisible()
})
