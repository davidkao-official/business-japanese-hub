import { expect, test } from '@playwright/test'

test.use({ reducedMotion: 'reduce' })

for (const viewport of [{ width: 375, height: 667 }, { width: 1440, height: 768 }]) {
  test(`SPI sample notice clears the sticky header at ${viewport.width}px`, async ({ page }) => {
    await page.setViewportSize(viewport)
    await page.goto('/practice/web-test/spi/verbal/semantic-relation?mode=untimed-learning')

    const header = page.locator('.site-header')
    const notice = page.getByRole('region', { name: '無料サンプル問題' })
    const noticeLink = notice.locator('summary')
    await expect(noticeLink).toBeVisible()
    await page.evaluate(() => document.fonts.ready.then(() => undefined))

    const { y, height } = (await header.boundingBox())!
    const headerBottom = y + height
    expect((await notice.boundingBox())!.y, 'on load').toBeGreaterThanOrEqual(headerBottom)

    // Leave the summary onscreen while the sticky header covers the notice heading.
    await page.locator('.web-test-hub__prompt').evaluate((heading) => {
      (heading as HTMLElement).focus({ preventScroll: true })
    })
    await notice.evaluate((element, bottom) => {
      window.scrollBy(0, element.getBoundingClientRect().top - bottom / 2)
    }, headerBottom)
    await page.keyboard.press('Shift+Tab')

    await expect(noticeLink).toBeFocused()
    expect((await notice.boundingBox())!.y, 'after keyboard focus').toBeGreaterThanOrEqual(headerBottom)
  })
}
