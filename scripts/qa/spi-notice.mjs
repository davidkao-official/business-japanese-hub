/* global listTaskSpaces, useTaskSpace, createTaskSpace, document, window, console */
// Run with ego-browser nodejs < scripts/qa/spi-notice.mjs against a local
// library preview at 127.0.0.1:4173. Finish the task space after inspection.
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
    const box = notice.getBoundingClientRect()
    return {
      top: box.top,
      barBottom: bar.getBoundingClientRect().bottom,
      focus: document.activeElement === notice ? 'notice'
        : document.activeElement === notice.querySelector('summary') ? 'summary' : 'other',
    }
  })
  console.log(width, result)
  if (result.top < result.barBottom || result.focus !== (returning ? 'summary' : 'notice')) {
    throw new Error('SPI notice is covered or focus was lost at ' + width)
  }
}

for (const [width, height] of [[375, 667], [768, 1024], [1440, 768]]) {
  await page.cdp('Emulation.setDeviceMetricsOverride', {
    width, height, deviceScaleFactor: 1, mobile: width < 600,
  })
  await page.cdp('Emulation.setEmulatedMedia', {
    features: [{ name: 'prefers-reduced-motion', value: 'reduce' }],
  })
  await page.goto('http://127.0.0.1:4173' + route)
  await page.waitForSelector('.web-test-hub__sample-notice summary')
  await page.evaluate(async () => { await document.fonts.ready })
  await page.snapshot()
  await checkPosition(width, false)
  // Recreate a partially covered notice before tabbing back from the question.
  await page.evaluate(() => {
    document.querySelector('.web-test-hub__prompt').focus({ preventScroll: true })
    const top = document.querySelector('.web-test-hub__sample-notice').getBoundingClientRect().top
    const bottom = document.querySelector('.web-test-focusbar').getBoundingClientRect().bottom
    window.scrollBy({ top: top - bottom / 2, behavior: 'instant' })
  })
  await page.keyboard.press('Shift+Tab')
  await page.waitForFunction(() => document.activeElement.matches('.web-test-hub__sample-notice summary'))
  await checkPosition(width, true)
}
