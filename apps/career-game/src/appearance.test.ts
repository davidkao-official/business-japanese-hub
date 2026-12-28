import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { build } from 'vite'

let outputDirectory = ''
let builtHtml = ''
let builtCss = ''

beforeAll(async () => {
  // tachi-run copies the source without .git; supply the same build input as Pages.
  vi.stubEnv('CF_PAGES_COMMIT_SHA', '3333333333333333333333333333333333333333')
  outputDirectory = mkdtempSync(join(tmpdir(), 'bjh-career-game-appearance-'))
  // This temporary appearance build also runs in source-only test containers.
  vi.stubEnv('CF_PAGES_COMMIT_SHA', '3333333333333333333333333333333333333333')
  try {
    await build({
      configFile: join(process.cwd(), 'vite.career-game.config.ts'),
      logLevel: 'silent',
      build: { outDir: outputDirectory, emptyOutDir: true, minify: false },
    })
  } finally {
    vi.unstubAllEnvs()
  }

  builtHtml = readFileSync(join(outputDirectory, 'index.html'), 'utf8')
  const cssFiles = readdirSync(join(outputDirectory, 'assets')).filter((file) => file.endsWith('.css'))
  if (cssFiles.length !== 1) {
    throw new Error(`Expected one emitted Career Game stylesheet, got ${cssFiles.length}`)
  }
  builtCss = readFileSync(join(outputDirectory, 'assets', cssFiles[0]), 'utf8')
}, 30_000)

afterAll(() => {
  vi.unstubAllEnvs()
  if (outputDirectory) rmSync(outputDirectory, { recursive: true, force: true })
})

function selectorDeclarations(css: string, selector: string | RegExp): string[] {
  const declarations: string[] = []
  const withoutComments = css.replace(/\/\*[\s\S]*?\*\//g, '')

  for (const match of withoutComments.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const selectors = match[1].split(',').map((item) => item.trim())
    const matches =
      typeof selector === 'string'
        ? selectors.includes(selector)
        : selectors.some((item) => selector.test(item))
    if (matches) declarations.push(match[2])
  }

  return declarations
}

function declarationValue(declarations: string[], property: string): string | undefined {
  let value: string | undefined
  for (const block of declarations) {
    const match = block.match(new RegExp(`(?:^|;)\\s*${property}:\\s*([^;]+)`))
    if (match) value = match[1].trim()
  }
  return value
}

function resolveToken(property: string, ...layers: string[]): string {
  let value = declarationValue(layers, property)
  const visited = new Set<string>()

  while (value?.startsWith('var(')) {
    const referencedProperty = value.match(/^var\((--[\w-]+)\)$/)?.[1]
    if (!referencedProperty || visited.has(referencedProperty)) {
      throw new Error(`Could not resolve ${property} through ${value}`)
    }
    visited.add(referencedProperty)
    value = declarationValue(layers, referencedProperty)
  }

  if (!value) throw new Error(`Missing ${property} in the emitted CSS cascade`)
  return value
}

function relativeLuminance(hex: string): number {
  const channels = hex.slice(1).match(/.{2}/g)?.map((channel) => parseInt(channel, 16) / 255)
  if (!channels || channels.length !== 3) throw new Error(`Expected a hex color, got ${hex}`)
  const linear = channels.map((channel) =>
    channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4,
  )
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2]
}

function contrastRatio(foreground: string, background: string): number {
  const luminances = [relativeLuminance(foreground), relativeLuminance(background)].sort(
    (left, right) => right - left,
  )
  return (luminances[0] + 0.05) / (luminances[1] + 0.05)
}

const darkSelector = /^:root:not\(\[data-theme=['"]?light['"]?\]\)$/

function schemeLayers(scheme: 'light' | 'dark'): string[] {
  const root = selectorDeclarations(builtCss, ':root')
  const shell = selectorDeclarations(builtCss, '.career-game-shell')
  return scheme === 'dark'
    ? [...root, ...selectorDeclarations(builtCss, darkSelector), ...shell]
    : [...root, ...shell]
}

describe('Career Game appearance', () => {
  it('leaves the built root unpinned so the system scheme applies before paint and on live changes', () => {
    expect(builtHtml).toMatch(/<html\s+lang="ja">/)
    expect(builtCss).toMatch(
      /@media\s*\(prefers-color-scheme:\s*dark\)\s*\{\s*:root:not\(\[data-theme=['"]?light['"]?\]\)/,
    )

    const dark = selectorDeclarations(builtCss, darkSelector)
    expect(declarationValue(dark, 'color-scheme')).toBe('dark')
    expect(resolveToken('--game-paper', ...schemeLayers('dark'))).not.toBe(
      resolveToken('--game-paper', ...schemeLayers('light')),
    )
  })

  it.each(['light', 'dark'] as const)('keeps built text roles above AA in the %s scheme', (scheme) => {
    const layers = schemeLayers(scheme)
    const color = (token: string) => resolveToken(token, ...layers)

    for (const surface of [
      '--color-bg',
      '--role-surface-chrome-tint',
      '--game-paper',
      '--game-paper-muted',
      '--role-accent-background',
    ]) {
      expect(contrastRatio(color('--game-stamp'), color(surface)), surface).toBeGreaterThanOrEqual(4.5)
    }
    for (const surface of ['--color-bg', '--game-paper', '--game-paper-muted']) {
      expect(contrastRatio(color('--game-ink'), color(surface)), surface).toBeGreaterThanOrEqual(4.5)
      expect(contrastRatio(color('--game-ink-muted'), color(surface)), surface).toBeGreaterThanOrEqual(4.5)
    }
    for (const background of ['--role-action-primary-background', '--role-action-primary-hover']) {
      expect(
        contrastRatio(color('--role-action-primary-foreground'), color(background)),
        background,
      ).toBeGreaterThanOrEqual(4.5)
    }
  })

  it('keeps 13px stamp labels on the checked stamp color', () => {
    for (const selector of [
      '.career-game-status',
      '.case-directory__meta',
      '.case-directory__open',
      '.case-eyebrow',
      '.case-cover__stamp',
      '.file-index',
      '.decision-panel legend',
    ]) {
      const declarations = selectorDeclarations(builtCss, selector).join(';')
      expect(declarations, `${selector} keeps the stamp color`).toContain('color: var(--game-stamp)')
    }
    expect(resolveToken('--text-xs', ...schemeLayers('light'))).toBe('0.8125rem')
  })

  it('wraps the header by control instead of breaking guest, login or return labels', () => {
    expect(
      declarationValue(selectorDeclarations(builtCss, '.career-game-header'), 'flex-wrap'),
    ).toBe('wrap')
    for (const selector of [
      '.product-switch a',
      '.career-game-status',
      '.career-game-account-control__toggle',
      '.career-game-account__sign-out',
    ]) {
      expect(
        declarationValue(selectorDeclarations(builtCss, selector), 'white-space'),
        selector,
      ).toBe('nowrap')
    }
  })

  it('does not style outcome categories differently', () => {
    expect(builtCss).not.toMatch(/feedback-sheet--(?:strong|mixed|risky)/)
  })
})
