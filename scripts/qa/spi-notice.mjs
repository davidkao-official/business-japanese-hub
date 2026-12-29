/* global listTaskSpaces, useTaskSpace, createTaskSpace, document, window, console */
// Run with ego-browser nodejs < scripts/qa/spi-notice.mjs against a local
// library preview at 127.0.0.1:4173. Finish the task space after inspection.
// The 320px case exercises the compact sample notice from #313.
const name = 'BJH SPI notice regression'
const task = (await listTaskSpaces()).some((entry) => entry.name === name)
  ? await useTaskSpace(name)
  : await createTaskSpace(name)
const page = task.page('p1')
const route = '/practice/web-test/spi/verbal/semantic-relation?mode=untimed-learning'

async function checkPosition(width, returning) {
  const result = await page.evaluate(() => {
    const notice = document.querySelector('.web-test-hub__sample-notice')
    const bar = document.querySelector('.web-test-focusbar')
    const focused = document.activeElement
    const rect = focused.getBoundingClientRect()
    const barBottom = bar.getBoundingClientRect().bottom
    const centerX = rect.left + rect.width / 2
    // The sticky actions can cover a control even when its bounds fit the viewport.
    const visible = focused.checkVisibility({ opacityProperty: true, visibilityProperty: true }) &&
      rect.width > 0 && rect.height > 0 &&
      rect.left >= 0 && rect.right <= document.documentElement.clientWidth &&
      rect.top >= barBottom && rect.bottom <= window.innerHeight &&
      [rect.top + 1, rect.top + rect.height / 2, rect.bottom - 1].every((y) =>
        focused.contains(document.elementFromPoint(centerX, y)))
    return {
      width: window.innerWidth, top: notice.getBoundingClientRect().top, barBottom,
      focusTop: rect.top, focusBottom: rect.bottom, visible,
      focus: focused === notice ? 'notice'
        : focused === notice.querySelector('summary') ? 'summary' : 'other',
    }
  })
  console.log(width, result)
  if (result.width !== width || result.top < result.barBottom || result.focus !== (returning ? 'summary' : 'notice')) {
    throw new Error('SPI notice is covered or focus was lost at ' + width)
  }
  if (!result.visible) throw new Error('SPI focus is not visible at ' + width)
}

for (const [width, height] of [[320, 568], [375, 667], [768, 1024], [1440, 768]]) {
  await page.cdp('Emulation.setDeviceMetricsOverride', {
    width, height, deviceScaleFactor: 1, mobile: width < 600,
  })
  await page.cdp('Emulation.setEmulatedMedia', {
    features: [{ name: 'prefers-reduced-motion', value: 'reduce' }],
  })
  await page.goto('http://127.0.0.1:4173' + route)
  await page.waitForSelector('.web-test-hub__sample-notice summary')
  await page.waitForFunction(() => document.activeElement.matches('.web-test-hub__sample-notice'))
  await page.evaluate(async () => { await document.fonts.ready })
  await page.snapshot()
  await checkPosition(width, false)
  // Recreate a partially covered notice before tabbing back from the question.
  const covered = await page.evaluate(() => {
    const prompt = document.querySelector('.web-test-hub__prompt')
    const notice = document.querySelector('.web-test-hub__sample-notice')
    const bar = document.querySelector('.web-test-focusbar')
    prompt.focus({ preventScroll: true })
    const top = notice.getBoundingClientRect().top
    const bottom = bar.getBoundingClientRect().bottom
    window.scrollBy({ top: top - bottom / 2, behavior: 'instant' })
    const box = notice.getBoundingClientRect()
    const x = box.left + box.width / 2
    return document.activeElement === prompt && box.top >= 0 && box.top < bottom && box.bottom > bottom &&
      bar.contains(document.elementFromPoint(x, box.top + 1))
  })
  if (!covered) throw new Error('Failed to cover the SPI notice before Shift+Tab at ' + width)
  await page.keyboard.press('Shift+Tab')
  await page.waitForFunction(() => document.activeElement.matches('.web-test-hub__sample-notice summary'))
  await checkPosition(width, true)
}
