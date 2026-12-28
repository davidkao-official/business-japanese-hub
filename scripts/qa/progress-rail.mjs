/* global createTaskSpace, listTaskSpaces, useTaskSpace, document, requestAnimationFrame, console, scrollY */
// Run with ego-browser nodejs < scripts/qa/progress-rail.mjs against the
// Career Game preview on 127.0.0.1:49138. Finish the space after inspection.
const name = 'BJH progress rail'
const task = (await listTaskSpaces()).some((entry) => entry.name === name)
  ? await useTaskSpace(name)
  : await createTaskSpace(name)
const page = task.page('p1')
await page.goto('http://127.0.0.1:49138/')
await page.waitForSelector('button.primary-action, .decision-choice')
await page.snapshot()
if (await page.evaluate(() => !!document.querySelector('button.primary-action'))) {
  await page.click('button.primary-action')
}
await page.waitForSelector('.case-progress__label')

for (const width of [320, 375, 768, 1440]) {
  await page.cdp('Emulation.setDeviceMetricsOverride', {
    width, height: 844, deviceScaleFactor: 1, mobile: width < 600,
  })
  const [start, end] = await page.evaluate(async () => {
    await document.fonts.ready
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    const rail = document.querySelector('.case-progress')
    const label = rail.querySelector('.case-progress__label')
    const first = rail.querySelector('li')
    async function measure(left) {
      rail.scrollTo({ left, behavior: 'instant' })
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
      const rect = label.getBoundingClientRect()
      const box = rail.getBoundingClientRect()
      return {
        left: rect.left, top: rect.top, pageY: scrollY, stepLeft: first.getBoundingClientRect().left,
        visible: rect.width > 0 && rect.height > 0 && rect.left >= box.left - 1 && rect.right <= box.right + 1,
      }
    }
    const right = await measure(rail.scrollWidth)
    const left = await measure(0)
    return [left, right]
  })
  console.log(width, start, end)
  const stepTravel = start.stepLeft - end.stepLeft
  if (width < 1024 ? stepTravel < 100 : Math.abs(stepTravel) > 1) {
    throw new Error('Unexpected step movement at ' + width)
  }
  if (!start.visible || !end.visible || Math.abs(start.left - end.left) > 1 ||
      Math.abs(start.top - end.top) > 1 || start.pageY !== end.pageY) {
    throw new Error('Progress label moved, clipped or scrolled the page at ' + width)
  }
}
