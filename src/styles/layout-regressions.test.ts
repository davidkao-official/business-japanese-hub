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

// Resolve exact-selector declarations in source order. This is a CSS contract
// check, not a font measurement or browser layout simulation (16px root).
function declarations(rules: CSSRule[], selector: string, width = 320): Map<string, string> {
  const result = new Map<string, string>()
  for (const rule of rules) {
    if (rule instanceof CSSMediaRule) {
      const query = rule.conditionText
      const minimum = query.match(/^\(min-width: ([\d.]+)rem\)$/)
      const maximum = query.match(/^\(max-width: ([\d.]+)rem\)$/)
      const lessThan = query.match(/^\(width < ([\d.]+)rem\)$/)
      const applies = minimum ? width >= Number(minimum[1]) * 16
        : maximum ? width <= Number(maximum[1]) * 16
          : lessThan ? width < Number(lessThan[1]) * 16 : false
      if (applies) {
        for (const [key, value] of declarations(Array.from(rule.cssRules), selector, width)) result.set(key, value)
      }
    } else if (rule instanceof CSSStyleRule && rule.selectorText.split(',').map((s) => s.trim()).includes(selector)) {
      for (const key of Array.from(rule.style)) result.set(key, rule.style.getPropertyValue(key))
    }
  }
  return result
}

describe('bounded layout and typography regressions', () => {
  const shellStyles = ['global.css', 'shop.css', 'plus.css', 'shell.css']

  it('fits navigation and appearance beside the account entry at exactly 80rem (#208)', () => {
    withRules(shellStyles, (rules) => {
      const width = 80 * 16
      const tools = declarations(rules, '.site-header__tools', width)
      expect(tools.get('display')).toBe('flex')
      expect(tools.get('min-width')).toMatch(/^0(?:px)?$/)
      expect(tools.get('flex-wrap')).toBe('nowrap')
      expect(declarations(rules, '.account-control__identity', width).get('text-overflow')).toBe('ellipsis')
      expect(declarations(rules, '.site-header__tools > .appearance-preference', width).get('flex')).toBe('0 0 auto')
      expect(declarations(rules, '.site-nav', width).get('flex')).toBe('0 0 auto')
      expect(declarations(rules, '.site-nav__list', width).get('flex-wrap')).toBe('nowrap')
      expect(declarations(rules, '.site-nav__link', width).get('white-space')).toBe('nowrap')
      expect(declarations(rules, '.site-header .account-control--compact > .btn', width).get('white-space')).toBe('nowrap')
    })
  })

  it.each([
    [320, { nav: 'none', plus: 'none', appearance: 'none', more: 'none', tabBar: 'grid' }],
    [1023, { nav: 'none', plus: 'none', appearance: 'none', more: 'none', tabBar: 'grid' }],
    [1024, { nav: 'block', plus: 'inline-flex', appearance: 'none', more: 'inline-flex', tabBar: 'none' }],
    [1279, { nav: 'block', plus: 'inline-flex', appearance: 'none', more: 'inline-flex', tabBar: 'none' }],
    [1280, { nav: 'block', plus: 'inline-flex', appearance: 'flex', more: 'none', tabBar: 'none' }],
  ])('shows one navigation and exactly one appearance entry at %spx', (width, expected) => {
    withRules(shellStyles, (rules) => {
      const display = (selector: string) => declarations(rules, selector, width).get('display')
      expect({
        nav: display('.site-nav'),
        plus: display('.site-header__tools .site-nav__link--membership'),
        appearance: display('.site-header__tools > .appearance-preference'),
        more: display('.site-menu-toggle'),
        tabBar: display('.site-tabbar'),
      }).toEqual(expected)
      expect(display('.account-control')).toBe('inline-flex')
    })
  })

  it('shrinks the wordmark before the account entry and drops to the glyph below 360px', () => {
    withRules(shellStyles, (rules) => {
      expect(declarations(rules, '.site-header__brand', 390).get('flex')).toBe('0 1 auto')
      expect(declarations(rules, '.site-header__tools', 390).get('flex')).toBe('1 0 auto')
      expect(declarations(rules, '.site-header .brand__word', 360).get('display')).toBeUndefined()
      expect(declarations(rules, '.site-header .brand__word', 359).get('display')).toBe('none')
      expect(declarations(rules, '.brand', 320).get('min-inline-size')).toBe('var(--tap-min)')
      expect(declarations(rules, '.brand', 320).get('min-block-size')).toBe('var(--tap-min)')
    })
  })

  it('keeps founder languages at credential body size and muted profile colour (#203)', () => {
    withRules(['tokens.css', 'global.css', 'about.css'], (rules) => {
      const tokens = declarations(rules, ':root')
      expect(tokens.get('--text-base')).toBe('var(--size-body)')
      expect(tokens.get('--size-body')).toBe('1rem')
      expect(declarations(rules, 'body').get('font-size')).toBe('var(--text-base)')
      expect(declarations(rules, '.about-profile ul').get('color')).toBe('var(--color-text-muted)')
      expect(declarations(rules, '.about-profile__languages').get('font-size')).toBe('var(--text-base)')
      expect(declarations(rules, '.about-profile__languages').get('color')).toBe('var(--color-text-muted)')
      expect(declarations(rules, '.about-profile__languages strong').get('color')).toBe('var(--color-text-muted)')
    })
  })

  it('separates runner alert text and actions with a wrapping token gap (#205.6)', () => {
    withRules(['product-ia.css'], (rules) => {
      const notice = declarations(rules, '.web-test-hub__notice-action')
      expect(notice.get('display')).toBe('flex')
      expect(notice.get('flex-wrap')).toBe('wrap')
      expect(notice.get('gap')).toBe('var(--space-2)')
      expect(declarations(rules, '.web-test-hub__notice-action > span').get('min-width')).toBe('0px')
    })
  })

  it('lets the hero use shared Japanese heading rules without overriding auto-phrase', () => {
    withRules(['global.css', 'home.css'], (rules) => {
      const heading = declarations(rules, 'h1')
      expect(heading.get('line-break')).toBe('strict')
      expect(heading.get('word-break')).toBe('auto-phrase')
      expect(heading.get('text-wrap')).toBe('balance')
      expect(declarations(rules, '.home-hero__title').has('word-break')).toBe(false)
    })
  })

  // Real widths are measured in a browser; these pin the rules that let
  // enlarged text reflow at 320px (docs/design-system.md §10).
  it('keeps headline phrases whole but lets one wider than the line break', () => {
    withRules(['global.css'], (rules) => {
      const phrase = declarations(rules, '.phrase')
      expect(phrase.get('display')).toBe('inline-block')
      expect(phrase.get('max-width')).toBe('100%')
      expect(phrase.has('white-space')).toBe(false)
      expect(declarations(rules, 'h1').get('overflow-wrap')).toBe('anywhere')
    })
  })

  it('lets button labels wrap on phones only', () => {
    withRules(['components.css'], (rules) => {
      expect(declarations(rules, '.btn', 320).get('white-space')).toBe('normal')
      expect(declarations(rules, '.btn', 320).get('max-inline-size')).toBe('100%')
      expect(declarations(rules, '.btn', 768).get('white-space')).toBe('nowrap')
      expect(declarations(rules, '.btn', 1440).get('white-space')).toBe('nowrap')
    })
  })

  it('wraps tab, menu and footer text instead of clipping or hiding it', () => {
    withRules(shellStyles, (rules) => {
      const tab = declarations(rules, '.site-tabbar__item')
      expect(tab.has('white-space')).toBe(false)
      expect(tab.has('overflow')).toBe(false)
      expect(tab.get('overflow-wrap')).toBe('anywhere')
      expect(tab.get('min-block-size')).toBe('var(--tap-min)')
      expect(declarations(rules, '.site-footer__brand').get('white-space')).toBe('normal')
      expect(declarations(rules, '.shell-menu__body').get('grid-template-columns')).toMatch(/^minmax\(0(?:px)?, 1fr\)$/)
      expect(declarations(rules, '.shell-menu__body .appearance-control').get('flex-wrap')).toBe('wrap')
    })
    // The reserved space grows with the two-line labels it has to clear.
    expect(readStyle('tokens.css')).toContain('--bottom-bar-h: max(64px, calc(var(--size-caption) * 2.4 + 32px))')
  })
})

describe('active control and choice styles', () => {
  it('paints the selected Appearance on its visible segment and rings it on keyboard focus', () => {
    withRules(['global.css', 'standalone-controls.css'], (rules) => {
      const active = declarations(rules, '.appearance-control__option--active .appearance-control__label')
      expect(active.get('background')).toBe('var(--role-accent-background)')
      expect(active.get('color')).toBe('var(--role-accent-foreground)')
      expect(active.has('outline')).toBe(false)
      const focus = declarations(rules, '.appearance-control__input:focus-visible + .appearance-control__label')
      expect(focus.get('outline')).toBe('var(--focus-ring-width) solid var(--focus-ring-color)')
    })
  })

  it('wraps long choice content in a shrinkable column beside its key', () => {
    withRules(['components.css'], (rules) => {
      const row = declarations(rules, '.choice-row')
      expect(row.get('display')).toBe('grid')
      expect(row.get('grid-template-columns')).toMatch(/^auto minmax\(0(?:px)?, 1fr\)$/)
      expect(row.get('overflow-wrap')).toBe('anywhere')
      expect(declarations(rules, '.choice-row__content').get('min-inline-size')).toMatch(/^0(?:px)?$/)
    })
  })

  it('fills the selected choice key with the primary action pair', () => {
    withRules(['components.css'], (rules) => {
      const key = declarations(rules, '.choice-row__input:checked + .choice-row__key')
      expect(key.get('background')).toBe('var(--role-action-primary-background)')
      expect(key.get('color')).toBe('var(--role-action-primary-foreground)')
    })
  })
})

describe('purchase CTA rows', () => {
  it('top-aligns CTA rows that hold a purchase CTA so its status note cannot push siblings down', () => {
    const shop = readStyle('shop.css')
    expect(shop).toMatch(/\.cta-row:has\(> \.purchase-cta\)\s*\{\s*align-items:\s*flex-start;\s*\}/)
  })
})
