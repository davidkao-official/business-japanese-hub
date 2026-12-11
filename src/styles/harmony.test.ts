import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { initialReaderSettings } from '../reader/readerSettings'

const harmonyCss = readFileSync(join(process.cwd(), 'src/styles/harmony.css'), 'utf8')
const careerGameCss = readFileSync(join(process.cwd(), 'apps/career-game/src/shell.css'), 'utf8')

describe('Source & Gloss production typography and visual harmony', () => {
  it('uses tokens exclusively with zero raw hex values or !important overrides', () => {
    expect(harmonyCss).not.toMatch(/#[0-9a-f]{3,8}\b/i)
    expect(harmonyCss).not.toContain('!important')
    expect(careerGameCss).not.toMatch(/#[0-9a-f]{3,8}\b/i)
  })

  it('enforces modern Japanese typography baseline and three-role separation', () => {
    expect(harmonyCss).toContain('text-autospace: normal')
    expect(harmonyCss).toContain('text-spacing-trim: trim-start')
    expect(harmonyCss).toContain('text-wrap: balance')
    expect(harmonyCss).toContain('text-wrap: pretty')
    expect(harmonyCss).toContain('font-variant-numeric: tabular-nums')
    expect(harmonyCss).toContain('font-family: var(--font-material)')
    expect(harmonyCss).toContain('text-transform: none')
  })

  it('unifies controls to 7px Tachiko geometry and ChoiceRow 52px minimum height', () => {
    expect(harmonyCss).toContain('border-radius: var(--radius-control)')
    expect(harmonyCss).toContain('border-radius: var(--radius-chip)')
    expect(harmonyCss).toContain('min-block-size: var(--choice-min)')
    expect(harmonyCss).toContain('.web-test-hub__runner fieldset > label:has(input:checked)')
  })

  it('gives disabled primary buttons precedence over hover and pressed colors', () => {
    expect(harmonyCss).toMatch(
      /\.btn--primary:active,[^{}]*\{[^}]*\}\s*\.btn\.btn--primary:disabled[^{}]*\{[^}]*background: var\(--role-surface-inset\);[^}]*color: var\(--state-disabled-fg\);/,
    )
  })

  it('wraps ChoiceRow text and gives the representation its own full-width line', () => {
    expect(harmonyCss).toMatch(
      /\.web-test-hub__runner fieldset > label \{[^}]*display: grid;[^}]*grid-template-columns: auto minmax\(0, 1fr\);[^}]*overflow-wrap: anywhere;/,
    )
    expect(harmonyCss).toMatch(/\.web-test-hub__runner fieldset > label > figure \{[^}]*grid-column: 1 \/ -1;/)
  })

  it('applies selected Appearance colors to the visible segment', () => {
    expect(harmonyCss).toMatch(
      /\.appearance-control__option--active \.appearance-control__label \{[^}]*background: var\(--role-accent-background\);[^}]*color: var\(--role-accent-foreground\);/,
    )
  })

  it('aligns initial Reader paper theme with an explicit app data-theme', () => {
    const root = document.documentElement
    const previous = root.getAttribute('data-theme')
    try {
      root.setAttribute('data-theme', 'light')
      expect(initialReaderSettings().theme).toBe('light')
      root.setAttribute('data-theme', 'dark')
      expect(initialReaderSettings().theme).toBe('dark')
    } finally {
      if (previous === null) root.removeAttribute('data-theme')
      else root.setAttribute('data-theme', previous)
    }
  })
})
