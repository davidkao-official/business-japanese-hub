import { createHash } from 'node:crypto'
import { spawnSync } from 'node:child_process'
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

// The guard resolves its repository root from its own location, so a copy of
// the real script runs against a synthetic repository and never this checkout.
const guardSources = [
  'scripts/check-public-content-boundary.ts',
  'scripts/lib/books.ts',
  'scripts/lib/private-practice-artifact.ts',
  'scripts/lib/private-reading-artifact.ts',
  'scripts/lib/private-workplace-artifact.ts',
]
const inventory: Record<string, string> = {
  'books/legacy/book.json': '{"title":"synthetic"}',
  'content-dist/books/legacy/current.json': '{"version":1}',
  'content-dist/assets/books/legacy/cover.svg': '<svg/>',
  'content-dist/assets/snapshots/legacy/cover.svg': '<svg/>',
  'public/robots.txt': 'User-agent: *\n',
}
const syntheticBank = JSON.stringify({
  questionBank: { schemaVersion: 1, version: 1, vocabularyCatalog: { version: 1, terms: {} }, questions: [] },
})
const inventoryError = 'static legacy inventory changed'

let root: string

function write(path: string, text: string): void {
  mkdirSync(dirname(join(root, path)), { recursive: true })
  writeFileSync(join(root, path), text)
}

function runGuard() {
  const result = spawnSync(
    join(process.cwd(), 'node_modules/.bin/tsx'),
    [join(root, guardSources[0])],
    { cwd: root, encoding: 'utf8' },
  )
  return { status: result.status, stderr: result.stderr }
}

describe('public content boundary guard', { timeout: 30_000 }, () => {
  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), 'bjh-content-boundary-'))
    for (const path of guardSources) cpSync(join(process.cwd(), path), join(root, path))
    write('package.json', '{"type":"module"}')
    write('src/reader/catalog.ts', "import.meta.glob('../../content-dist/books/*/current.json')\n")
    for (const [path, text] of Object.entries(inventory)) write(path, text)
    write('.content-boundary/legacy-books.json', JSON.stringify({
      schemaVersion: 2,
      slugs: ['legacy'],
      files: Object.fromEntries(Object.entries(inventory).map(([path, text]) => [
        path,
        createHash('sha256').update(text).digest('hex'),
      ])),
    }))
  })

  afterEach(() => rmSync(root, { recursive: true, force: true }))

  it('accepts the exact inventory', () => {
    expect(runGuard()).toEqual({ status: 0, stderr: '' })
  })

  it.each([
    'books/.DS_Store',
    'content-dist/books/legacy/.DS_Store',
    'public/.DS_Store',
    'content-dist/preview/legacy/preview.json',
  ])('ignores local-only %s in the static inventory', (path) => {
    write(path, 'synthetic local file')
    expect(runGuard()).toEqual({ status: 0, stderr: '' })
  })

  it.each([
    ['content-dist/preview/practice-question-bank.json', '{}', 'private Practice authoring artifact'],
    ['content-dist/preview/legacy/renamed.json', syntheticBank, 'renamed private Practice question bank'],
    ['public/.DS_Store', syntheticBank, 'renamed private Practice question bank'],
  ])('still scans %s for private artifacts', (path, text, message) => {
    write(path, text)
    const result = runGuard()
    expect(result.status).toBe(1)
    expect(result.stderr).toContain(message)
    expect(result.stderr).toContain(path)
  })

  it.each([
    'books/legacy/extra.json',
    'books/preview/extra.json',
    'content-dist/extra.json',
    'content-dist/preview.json',
    'content-dist/preview-extra/file.json',
    'content-dist/books/legacy/preview/extra.json',
    'public/preview/extra.json',
    'public/DS_Store',
  ])('rejects an added static file at %s', (path) => {
    write(path, '{}')
    const result = runGuard()
    expect(result.status).toBe(1)
    expect(result.stderr).toContain(inventoryError)
  })

  it.each(Object.keys(inventory))('rejects a modified or missing %s', (path) => {
    write(path, 'changed')
    const modified = runGuard()
    expect(modified.status).toBe(1)
    expect(modified.stderr).toContain(inventoryError)

    rmSync(join(root, path))
    const missing = runGuard()
    expect(missing.status).toBe(1)
    expect(missing.stderr).toContain(inventoryError)
  })
})
