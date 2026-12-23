/** Shared control and type-role contracts (docs/design-system.md §4.3, §6, §10). */

import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const stylesDir = join(process.cwd(), 'src/styles')
const read = (file: string) => readFileSync(join(stylesDir, file), 'utf8')
const surfaceFiles = readdirSync(stylesDir).filter((file) => file.endsWith('.css') && file !== 'tokens.css')
const surfaces = new Map([
  ...surfaceFiles.map((file) => [file, read(file)] as const),
  ['workplace-learn.css', readFileSync(join(process.cwd(), 'src/workplace-learn/workplace-learn.css'), 'utf8')] as const,
])

function parse(css: string): CSSRule[] {
  const style = document.createElement('style')
  style.textContent = css
  document.head.append(style)
  const rules = Array.from(style.sheet!.cssRules)
  style.remove()
  return rules
}

function styleRules(rules: CSSRule[]): CSSStyleRule[] {
  return rules.flatMap((rule) => rule instanceof CSSStyleRule ? [rule]
    : rule instanceof CSSMediaRule ? styleRules(Array.from(rule.cssRules)) : [])
}

function declarations(css: string, selector: string) {
  const result = new Map<string, string>()
  for (const rule of parse(css)) {
    if (rule instanceof CSSStyleRule && rule.selectorText.split(',').map((part) => part.trim()).includes(selector)) {
      for (const key of Array.from(rule.style)) result.set(key, rule.style.getPropertyValue(key))
    }
  }
  return result
}

describe('type roles', () => {
  it('sets page headings in Gothic from one ladder and reserves Mincho for source material', () => {
    const global = read('global.css')
    expect(declarations(global, 'h1').get('font-weight')).toBe('var(--weight-bold)')
    expect(declarations(global, '.page__title').get('font-size')).toBe('var(--size-title-1)')
    expect(declarations(global, 'h2').get('font-size')).toBe('var(--size-title-2)')
    expect(declarations(global, 'h3').get('font-size')).toBe('var(--size-title-3)')

    const material = new Set<string>()
    for (const [file, css] of surfaces) {
      expect(css, file).not.toContain('var(--font-serif')
      for (const rule of styleRules(parse(css))) {
        if (rule.style.getPropertyValue('font-family').includes('--font-material')) {
          for (const part of rule.selectorText.split(',')) material.add(part.trim())
        }
      }
    }
    expect([...material].sort()).toEqual([
      '.reading-logic blockquote',
      '.reading-material p',
      '.storefront-sample__expression',
      '.web-test-hub__prompt',
      '.workplace-learn__body blockquote',
    ])
  })

  it('keeps display type for the home and Plus heroes only', () => {
    const display = new Set<string>()
    for (const css of surfaces.values()) {
      for (const rule of styleRules(parse(css))) {
        if (rule.style.getPropertyValue('font-size') === 'var(--size-display)') display.add(rule.selectorText)
      }
    }
    expect([...display].sort()).toEqual(['.concept-home-hero__title', '.plus-hero .page__title', '.plus-price__amount'])
    for (const [file, selector] of [
      ['about.css', '.about-page__title'],
      ['reading.css', '.reading-title'],
      ['reading.css', '.reading-article__header h1'],
      ['spi-explainer.css', '.spi-explainer__hero h1'],
      ['editorial-v2.css', '.book-hero__title'],
      ['workplace-learn.css', '.workplace-learn__detail-header h1'],
    ]) expect(declarations(surfaces.get(file)!, selector).get('font-size'), selector).toBe('var(--size-title-1)')
  })

  it('keeps fixed text sizes at 13px or more and drops uppercase mono labels', () => {
    for (const [file, css] of surfaces) {
      for (const match of css.matchAll(/font-size:\s*(\d*\.?\d+)rem/g)) {
        expect(Number(match[1]), `${file} ${match[0]}`).toBeGreaterThanOrEqual(0.8125)
      }
      expect(css, file).not.toContain('var(--font-mono)')
      expect(css, file).not.toContain('text-transform: uppercase')
    }
  })
})

describe('shared controls', () => {
  const components = surfaces.get('components.css') ?? ''

  it('pairs foreground and background for every button state', () => {
    const recipe = {
      '.btn': ['var(--role-surface-content)', 'var(--role-text-primary)'],
      '.btn:active': ['var(--recipe-secondary-pressed)', 'var(--role-text-primary)'],
      '.btn--primary': ['var(--role-action-primary-background)', 'var(--role-action-primary-foreground)'],
      '.btn--primary:hover': ['var(--role-action-primary-hover)', 'var(--role-action-primary-foreground)'],
      '.btn--primary:active': ['var(--role-action-primary-pressed)', 'var(--role-action-primary-foreground)'],
      ".btn[aria-pressed='true']": ['var(--role-accent-background)', 'var(--role-accent-foreground)'],
      // The doubled class outranks every variant's hover and pressed state.
      '.btn.btn:disabled': ['var(--role-surface-inset)', 'var(--state-disabled-fg)'],
    }
    for (const [selector, [background, color]] of Object.entries(recipe)) {
      const rule = declarations(components, selector)
      expect(rule.get('background') ?? rule.get('background-color'), selector).toBe(background)
      expect(rule.get('color'), selector).toBe(color)
    }
    expect(declarations(components, '.btn').get('min-block-size')).toBe('var(--control-h)')
    expect(declarations(components, '.btn').get('border-radius')).toBe('var(--radius-control)')
  })

  it('leaves button colour and shape to the shared recipe', () => {
    for (const [file, css] of surfaces) {
      if (file === 'components.css' || file === 'shell.css') continue
      for (const rule of styleRules(parse(css))) {
        if (!/\.btn(?![\w])|\.btn--/.test(rule.selectorText)) continue
        for (const property of ['background', 'background-color', 'color', 'border-radius', 'min-height', 'min-block-size']) {
          expect(rule.style.getPropertyValue(property), `${file} ${rule.selectorText} ${property}`).toBe('')
        }
      }
    }
  })

  it('draws selection, focus and disabled states on the visible 52px choice row', () => {
    expect(declarations(components, '.choice-row').get('min-block-size')).toBe('var(--choice-min)')
    const selected = declarations(components, '.choice-row:has(.choice-row__input:checked)')
    expect(selected.get('border-color')).toBe('var(--role-selection-active-border)')
    expect(selected.get('background')).toBe('var(--role-selection-row-background)')
    const focus = declarations(components, '.choice-row:has(.choice-row__input:focus-visible)')
    expect(focus.get('outline')).toBe('var(--focus-width) solid var(--role-focus-ring)')
    expect(focus.get('outline-offset')).toBe('var(--focus-gap)')
    // Focus and selection use different properties, so both stay visible together.
    expect(selected.has('outline')).toBe(false)
    expect(declarations(components, '.choice-row:has(.choice-row__input:disabled)').get('color'))
      .toBe('var(--state-disabled-fg)')
    expect(components).toMatch(/@media \(forced-colors: active\)[\s\S]*\.choice-row:has\(\.choice-row__input:checked\)[\s\S]*Highlight/)
  })

  it('retires pill controls outside the token vocabulary', () => {
    for (const [file, css] of surfaces) {
      expect(css, file).not.toMatch(/border-radius:\s*(?:999px|var\(--radius-pill\))/)
    }
  })
})
