import { test, expect, type Page } from '@playwright/test'
const btn = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const start = async (page: Page) => {
  await page.goto('/')
  await btn(page, 'EN').click()
  await page.locator('input[aria-label=Photo]').setInputFiles('public/art/amma.webp')
  await btn(page, 'Start my dishti').click()
  await expect(btn(page, 'Pause')).toBeVisible()
}
test('small phones, tablets, desktop, privacy and help in both languages', async ({ page }) => {
  await page.goto('/')
  for (const [width, height] of [
    [320, 610],
    [390, 844],
    [768, 1024],
    [870, 760],
    [1366, 768],
  ]) {
    await page.setViewportSize({ width, height })
    for (const lang of ['తెలుగు', 'EN']) {
      await btn(page, lang).click()
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
      for (const selector of ['.brand', '.languages', '.welcome', '.private', '.primary', '.extras', 'h1']) {
        const bounds = await page.locator(selector).boundingBox()
        expect(bounds!.x).toBeGreaterThanOrEqual(0)
        expect(bounds!.width + bounds!.x).toBeLessThanOrEqual(width + 0.5)
      }
      const action = page.locator('.primary')
      await expect(action).toBeInViewport()
    }
  }
  for (const panel of ['How it works', 'Privacy']) {
    await btn(page, panel).click()
    await expect(page.getByRole('dialog')).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog')).toHaveCount(0)
  }
})
test('no microphone or speech or video API still permits PNG and subtitles', async ({ page }) => {
  await page.addInitScript(() => {
    for (const k of ['speechSynthesis', 'AudioContext', 'MediaRecorder']) {
      Object.defineProperty(window, k, { value: undefined })
    }
  })
  await start(page)
  await expect(page.getByRole('status')).toContainText('unavailable')
  await expect(page.locator('.captions')).toContainText('రా కన్నా')
  for (let n = 0; n < 15; n++) await btn(page, 'Skip').click()
  await expect(btn(page, 'Certificate · PNG')).toBeVisible()
  await expect(btn(page, 'Create video')).toHaveCount(0)
  await btn(page, 'Remove').click()
  await expect(btn(page, 'Choose photo')).toBeVisible()
})
test('late Telugu voice discovery, cancellation, share adapter and video cancellation', async ({ page }) => {
  await page.addInitScript(() => {
    let voices = [{ lang: 'en-US', name: 'English' }]
    const synth = Object.assign(new EventTarget(), {
      getVoices: () => voices,
      speak: (u: SpeechSynthesisUtterance) => {
        document.body.dataset.spoken = u.voice!.lang
      },
      pause() {},
      resume() {},
      cancel() {
        document.body.dataset.canceled = 'yes'
      },
    })
    Object.defineProperty(window, 'speechSynthesis', { value: synth })
    Object.defineProperty(window, 'SpeechSynthesisUtterance', { value: class {} })
    document.addEventListener('insert-voice', () => {
      voices = [...voices, { lang: 'te-IN', name: 'Telugu' }]
      synth.dispatchEvent(new Event('voiceschanged'))
    })
    Object.defineProperty(navigator, 'canShare', { value: () => true })
    Object.defineProperty(navigator, 'share', {
      value: async ({ files }: ShareData) => {
        document.body.dataset.share = files![0].name
      },
    })
  })
  await page.route('**/voice/tray.mp3', (route) => route.fulfill({ status: 404 }))
  await start(page)
  await expect(page.locator('body')).not.toHaveAttribute('data-spoken', 'en-US')
  await page.evaluate(() => document.dispatchEvent(new Event('insert-voice')))
  await btn(page, 'Skip').click()
  await expect(page.locator('body')).toHaveAttribute('data-spoken', 'te-IN')
  for (let n = 1; n < 15; n++) await btn(page, 'Skip').click()
  await expect(page.locator('body')).toHaveAttribute('data-canceled', 'yes')
  await page.unroute('**/voice/tray.mp3')
  await start(page)
  await page.evaluate(() => document.dispatchEvent(new Event('insert-voice')))
  await btn(page, 'Skip').click()
  await expect(page.locator('body')).not.toHaveAttribute('data-spoken', 'te-IN')
  for (let n = 1; n < 15; n++) await btn(page, 'Skip').click()
  await btn(page, 'Share').click()
  await expect(page.locator('body')).toHaveAttribute('data-share', 'AmmaDishti.png')
  await btn(page, 'Create video').click()
  await btn(page, 'Cancel').click()
  await expect(btn(page, 'Create video')).toBeEnabled()
})
