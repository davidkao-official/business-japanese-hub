import { expect, test } from '@playwright/test'

for (const width of [375, 320]) {
  test(`guest header fits at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 740 })
    await page.goto('/')

    const header = page.getByRole('banner')
    for (const text of ['無料・ゲストプレイ', '共通アカウントでログイン']) {
      const label = header.getByText(text, { exact: true })
      await expect(label).toBeVisible()
      const { height, lineHeight } = await label.evaluate((element) => ({
        height: element.clientHeight,
        lineHeight: Math.round(parseFloat(getComputedStyle(element).lineHeight)),
      }))
      expect(height, text).toBe(lineHeight)
    }

    const { scrollWidth, clientWidth } = await header.evaluate((element) => ({
      scrollWidth: element.scrollWidth,
      clientWidth: element.clientWidth,
    }))
    expect(scrollWidth).toBeLessThanOrEqual(clientWidth)
  })
}
