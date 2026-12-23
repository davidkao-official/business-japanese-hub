import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const readStyle = (file: string) => readFileSync(join(process.cwd(), 'src/styles', file), 'utf8')

function withRules(files: string[], check: (rules: CSSRule[]) => void) {
  const styles = files.map((file) => {
    const style = document.createElement('style')
    style.textContent = readStyle(file)
    document.head.append(style)
    return style
  })
  try {
    check(styles.flatMap((style) => Array.from(style.sheet!.cssRules)))
  } finally {
    styles.forEach((style) => style.remove())
  }
}

function ruleFor(rules: CSSRule[], selector: string) {
  return rules.find(
    (rule) => rule instanceof CSSStyleRule && rule.selectorText === selector,
  ) as CSSStyleRule | undefined
}

describe('sticky header scroll padding (UAT 2026-10-25)', () => {
  it('expresses the rendered site header height with tokens, not a magic number', () => {
    withRules(['tokens.css'], (rules) => {
      const value = ruleFor(rules, ':root')?.style.getPropertyValue('--site-header-h').trim()
      expect(value).toBe('calc(var(--header-h) + var(--stroke-thin))')
      expect(ruleFor(rules, ':root')?.style.getPropertyValue('--header-h').trim()).toBe('64px')
    })
  })

  it('switches to the 56px header and reserves the tab bar only below 64rem', () => {
    withRules(['tokens.css'], (rules) => {
      expect(ruleFor(rules, ':root')?.style.getPropertyValue('--shell-bottom-bar').trim()).toBe('0px')
      const compact = rules.find((rule) => rule instanceof CSSMediaRule
        && rule.conditionText === '(max-width: 63.99rem)') as CSSMediaRule
      const root = ruleFor(Array.from(compact.cssRules), ':root')
      expect(root?.style.getPropertyValue('--header-h').trim()).toBe('56px')
      expect(root?.style.getPropertyValue('--shell-bottom-bar')).toContain('var(--bottom-bar-h)')
    })
  })

  it('pads in-page scroll targets below the sticky header on the main site shell', () => {
    withRules(['tokens.css', 'global.css'], (rules) => {
      const selector = 'html:has(.app-shell)'
      expect(ruleFor(rules, selector)?.style.getPropertyValue('scroll-padding-top').trim())
        .toBe('calc(var(--site-header-h) + var(--space-4))')
      expect(ruleFor(rules, selector)?.style.getPropertyValue('scroll-padding-bottom').trim())
        .toBe('calc(var(--shell-bottom-bar) + var(--space-4))')
    })
  })

  it('leaves the immersive Reader without site-shell scroll padding', () => {
    withRules(['tokens.css', 'global.css'], (rules) => {
      const padded = rules.filter(
        (rule) => rule instanceof CSSStyleRule && rule.style.getPropertyValue('scroll-padding-top'),
      ) as CSSStyleRule[]
      // Reader routes render outside `Layout`, so padding must be gated on the
      // `.app-shell` that only the main site mounts.
      expect(padded.map((rule) => rule.selectorText)).toEqual(['html:has(.app-shell)'])
    })
  })

  it('swaps the site chrome for the focus bar while a Web Test question is open (S5)', () => {
    withRules(['tokens.css', 'global.css', 'shell.css', 'product-ia.css'], (rules) => {
      const root = ruleFor(rules, ':root:has(.web-test-focusbar)')
      // The html scroll padding reads these tokens, so targets clear the focus bar instead of the header.
      expect(root?.style.getPropertyValue('--header-h').trim()).toBe('56px')
      expect(root?.style.getPropertyValue('--shell-bottom-bar').trim()).toBe('0px')
      const chrome = rules.find((rule) => rule instanceof CSSStyleRule
        && rule.selectorText.includes('.app-shell:has(.web-test-focusbar) > .site-header')) as CSSStyleRule
      expect(chrome.selectorText).toContain('> .site-tabbar')
      expect(chrome.selectorText).toContain('> .site-footer')
      expect(chrome.style.display).toBe('none')
      const bar = ruleFor(rules, '.web-test-focusbar')
      expect(bar?.style.position).toBe('fixed')
      expect(bar?.style.minHeight || bar?.style.getPropertyValue('min-block-size')).toBe('var(--header-h)')
    })
  })
})
