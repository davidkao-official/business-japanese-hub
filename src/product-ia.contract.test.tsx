import { cleanup, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import { CANONICAL_CAREER_GAME_ORIGIN } from './lib/cross-product/careerGame'

const CANONICAL_MODES = [
  { label: '学ぶ', href: '/learn' },
  { label: '読む', href: '/read' },
  { label: '練習', href: '/practice' },
  { label: '学習記録', href: '/my-learning' },
  { label: '体験', href: '/experience' },
] as const

function renderAt(path: string) {
  vi.stubEnv('BASE_URL', '/')
  window.history.replaceState(null, '', path)
  return render(<App />)
}

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
  window.history.replaceState(null, '', '/')
})

describe('Issue #108 — canonical learning-service IA', () => {
  it('exposes Japanese labels for the five canonical learning modes in primary navigation', () => {
    renderAt('/')

    const navigation = within(screen.getByRole('banner')).getByRole('navigation')
    for (const mode of CANONICAL_MODES) {
      expect(within(navigation).getByRole('link', { name: mode.label })).toHaveAttribute(
        'href',
        mode.href,
      )
    }

    expect(
      within(screen.getByRole('banner')).getByRole('link', { name: 'Business Japanese Hub Plus' }),
    ).toHaveAttribute('href', '/plus')

    // Historical Library remains a compatibility/content capability, but it is
    // no longer the platform's primary user-facing mental model.
    expect(within(navigation).queryByRole('link', { name: 'マイライブラリ' })).not.toBeInTheDocument()
  })

  it('serves Plus as a stable direct route with its own current navigation state', () => {
    renderAt('/plus')

    expect(screen.queryByRole('heading', { name: 'ページが見つかりません' })).not.toBeInTheDocument()
    expect(document.title).toContain('Business Japanese Hub Plus')
    expect(screen.getByRole('heading', {
      level: 1,
      name: '教材が増えるだけではない。あなたが何をしてきたかを覚えている。',
    })).toBeInTheDocument()
    expect(
      within(screen.getByRole('banner')).getByRole('link', { name: 'Business Japanese Hub Plus' }),
    ).toHaveAttribute('aria-current', 'page')
  })

  it.each(CANONICAL_MODES)(
    'serves $label as a stable direct route and marks it current',
    ({ label, href }) => {
      renderAt(href)

      expect(
        screen.queryByRole('heading', { name: 'ページが見つかりません' }),
      ).not.toBeInTheDocument()

      const navigation = within(screen.getByRole('banner')).getByRole('navigation')
      expect(within(navigation).getByRole('link', { name: label })).toHaveAttribute(
        'aria-current',
        'page',
      )
    },
  )

  it('makes every canonical mode discoverable from the homepage content, not only the header', () => {
    renderAt('/')

    const main = screen.getByRole('main')
    for (const mode of CANONICAL_MODES) {
      expect(main.querySelector(`a[href="${mode.href}"]`)).not.toBeNull()
    }
  })

  it('positions historical Library / Book / Reader routes as preserved compatibility paths', async () => {
    for (const [path, heading] of [
      ['/library', 'マイライブラリ'],
      ['/books/meeting-japanese', '会議の日本語'],
      ['/books/meeting-japanese/read/meeting-purpose', '成果から逆算する会議設計'],
    ]) {
      const view = renderAt(path)
      expect(
        screen.queryByRole('heading', { name: 'ページが見つかりません' }),
      ).not.toBeInTheDocument()
      expect(await screen.findByRole('heading', { level: 1, name: heading })).toBeInTheDocument()
      view.unmount()
    }
  })

  it('keeps Career Game behind the separate Experience boundary', () => {
    renderAt('/experience')

    const main = screen.getByRole('main')
    const careerGameLink = within(main).getByRole('link', {
      name: /Career Game|キャリアゲーム/i,
    })
    expect(careerGameLink).toHaveAttribute('href', `${CANONICAL_CAREER_GAME_ORIGIN}/`)
  })

  it('keeps existing long-form reading capability reachable from Read', () => {
    renderAt('/read')

    const main = screen.getByRole('main')
    expect(main.querySelector('a[href="/library"], a[href^="/books/"]')).not.toBeNull()
  })
})
