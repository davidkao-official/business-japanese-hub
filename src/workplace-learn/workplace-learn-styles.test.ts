import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const css = readFileSync(join(process.cwd(), 'src/workplace-learn/workplace-learn.css'), 'utf8')

describe('Workplace Learn save panel layout (#191)', () => {
  it('keeps status width flexible on desktop but content-sized in the mobile column', () => {
    const style = document.createElement('style')
    style.textContent = css
    document.head.append(style)
    try {
      const rules = Array.from(style.sheet!.cssRules)
      const statusSelector = ".workplace-learn__save [role='status']"
      const desktop = rules.find((rule) => rule instanceof CSSStyleRule && rule.selectorText === statusSelector) as CSSStyleRule
      expect(desktop.style.getPropertyValue('flex')).toBe('1 1 14rem')
      const mobile = rules.find((rule) => rule instanceof CSSMediaRule && rule.conditionText === '(max-width: 48rem)') as CSSMediaRule
      const panel = Array.from(mobile.cssRules).find((rule) => rule instanceof CSSStyleRule && rule.selectorText === '.workplace-learn__save') as CSSStyleRule
      expect(panel.style.getPropertyValue('flex-direction')).toBe('column')
      const status = Array.from(mobile.cssRules).find((rule) => rule instanceof CSSStyleRule && rule.selectorText === statusSelector) as CSSStyleRule | undefined
      // A width-oriented 14rem basis becomes an artificial height in a column.
      // Reset the whole flex contract so every status message sizes to content.
      expect(status?.style.getPropertyValue('flex')).toBe('0 1 auto')
    } finally {
      style.remove()
    }
  })
})

describe('Workplace Learn lesson layout (§7.5)', () => {
  it('places the rail beside the lesson only at the desktop width and never reorders it visually', () => {
    const style = document.createElement('style')
    style.textContent = css
    document.head.append(style)
    const lessonPage = document.createElement('section')
    try {
      const rules = Array.from(style.sheet!.cssRules)
      const media = rules.filter((rule): rule is CSSMediaRule => rule instanceof CSSMediaRule)
      const desktop = media.find((rule) => rule.conditionText === '(min-width: 64rem)')!
      const value = (selector: string, property: string) => Array.from(desktop.cssRules)
        .filter((rule): rule is CSSStyleRule => rule instanceof CSSStyleRule && rule.selectorText === selector)
        .map((rule) => rule.style.getPropertyValue(property)).filter(Boolean).at(-1)
      const lesson = '.workplace-learn__article--lesson > .workplace-learn__'
      expect(value('.workplace-learn__article > *', 'grid-column')).toBe('1')
      expect(value(`${lesson}rail`, 'grid-column')).toBe('2')
      expect(value(`${lesson}rail`, 'grid-row')).toBe('1 / span 2')
      expect(value(`${lesson}main`, 'grid-row')).toBe('2 / span 2')
      expect(value(`${lesson}rail-vocabulary`, 'grid-column')).toBe('2')
      expect(value(`${lesson}rail-vocabulary`, 'grid-row')).toBe('3')

      // Source order is the reading order at every width, so check what each lesson block ends up with, not how
      // the stylesheet is written. jsdom resolves the cascade but not widths, so give it one width's rules at a time.
      lessonPage.className = 'workplace-learn'
      lessonPage.innerHTML = `<article class="workplace-learn__article workplace-learn__article--lesson">
        <div class="workplace-learn__detail-header"></div>
        <aside class="workplace-learn__rail">
          <section class="workplace-learn__save"><p class="workplace-learn__save-label"></p><p role="status"></p><button class="btn"></button></section>
          <nav class="workplace-learn__outline"></nav>
        </aside>
        <div class="workplace-learn__main">
          <p class="workplace-learn__sample-note"></p>
          <div class="workplace-learn__body"><section></section><section class="workplace-learn__caution"></section><section class="workplace-learn__self-practice"></section><p class="workplace-learn__takeaway"></p></div>
        </div>
        <section class="workplace-learn__rail-vocabulary"></section>
        <nav class="workplace-learn__related"></nav>
      </article>`
      document.body.append(lessonPage)
      for (const width of [40, 56, 72]) {
        style.textContent = rules.flatMap((rule) => {
          if (!(rule instanceof CSSMediaRule)) return [rule.cssText]
          const applies = [...rule.conditionText.matchAll(/\((min|max)-width:\s*([\d.]+)rem\)/g)]
            .every(([, bound, rem]) => bound === 'min' ? width >= Number(rem) : width <= Number(rem))
          return applies ? Array.from(rule.cssRules, (inner) => inner.cssText) : []
        }).join('\n')
        for (const block of lessonPage.querySelectorAll('article *')) {
          const computed = getComputedStyle(block)
          const name = `${block.className || block.tagName} at ${width}rem`
          expect(computed.getPropertyValue('order'), name).toBe('0')
          // Only the desktop grid may place a block.
          if (width < 64) expect(computed.getPropertyValue('grid-row'), name).toMatch(/^(auto( \/ auto)?)?$/)
        }
      }
    } finally {
      style.remove()
      lessonPage.remove()
    }
  })
})

describe('Workplace Learn alignment', () => {
  it('starts the title, lead, categories and items on one edge', () => {
    const style = document.createElement('style')
    style.textContent = css
    document.head.append(style)
    try {
      const rules = Array.from(style.sheet!.cssRules).filter((rule): rule is CSSStyleRule => rule instanceof CSSStyleRule)
      for (const selector of ['.workplace-learn__intro', '.workplace-learn__catalog', '.workplace-learn__detail-header', '.workplace-learn__article > *', '.workplace-learn__save']) {
        const matching = rules.filter((rule) => rule.selectorText === selector)
        expect(matching.length, selector).toBeGreaterThan(0)
        for (const rule of matching) {
          expect(rule.style.getPropertyValue('margin-left'), selector).not.toBe('auto')
          expect(`${rule.style.getPropertyValue('margin')} ${rule.style.getPropertyValue('margin-inline')}`, selector).not.toContain('auto')
        }
      }
    } finally {
      style.remove()
    }
  })
})
