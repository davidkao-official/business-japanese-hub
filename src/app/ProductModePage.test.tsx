// Dormant resources remain testable for future fully launched locales.
// The unmocked V1 contract is covered in i18n/v1Locale.test.tsx.
vi.mock('../i18n/locales', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../i18n/locales')>()
  return { ...actual, LAUNCHED_LOCALES: actual.SUPPORTED_LOCALES }
})

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, screen } from '@testing-library/react'
import { CANONICAL_CAREER_GAME_ORIGIN } from '../lib/cross-product/careerGame'
import { getStrings, setLocalePreference } from '../i18n/strings'
import { listCatalogEntries } from '../reader/catalog'
import { renderWithAppProviders } from '../test/appProviders'
import { ProductModePage } from './ProductModePage'

beforeEach(() => {
  setLocalePreference('ja')
})

afterEach(() => {
  setLocalePreference(null)
  vi.unstubAllEnvs()
})

describe('product mode gateways', () => {
  it('lists every published Book through generic Read detail routes and keeps personal Library separate', () => {
    renderWithAppProviders(<ProductModePage mode="read" />)

    expect(screen.getByRole('link', { name: getStrings('ja').learningModes.read.browseLibrary })).toHaveAttribute(
      'href',
      '/library',
    )

    const entries = listCatalogEntries()
    expect(entries.length).toBeGreaterThan(0)
    for (const { book } of entries) {
      expect(screen.getByRole('link', { name: new RegExp(book.title) })).toHaveAttribute(
        'href',
        `/books/${book.slug}`,
      )
    }
  })

  it.each([
    ['ja', '公開中の書籍', 'マイライブラリを開く'],
    ['en', 'published book', 'Open My Library'],
    ['zh-TW', '公開書籍目錄', '開啟我的書庫'],
  ] as const)('keeps the public Read catalog copy separate from the personal shelf in %s', (locale, catalogCue, shelfLabel) => {
    setLocalePreference(locale)
    renderWithAppProviders(<ProductModePage mode="read" />)

    const strings = getStrings(locale)
    expect(screen.getByText(strings.learningModes.read.capabilityLead)).toBeInTheDocument()
    expect(strings.learningModes.read.capabilityLead).toContain(catalogCue)
    expect(screen.getByRole('link', { name: shelfLabel })).toHaveAttribute('href', '/library')
  })

  it('starts an SPI unit directly from Practice and keeps the Web Test deep link', () => {
    renderWithAppProviders(<ProductModePage mode="practice" />)
    expect(screen.getByRole('link', { name: /時間を計らず練習 二語の関係/ })).toHaveAttribute(
      'href',
      '/practice/web-test/spi/verbal/semantic-relation?mode=untimed-learning',
    )
    expect(screen.getByRole('link', { name: 'Web テストを練習する' })).toHaveAttribute('href', '/practice/web-test')
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
  })

  it('previews the first case before leaving Experience', () => {
    renderWithAppProviders(<ProductModePage mode="experience" />)
    expect(screen.getByText('配属初日の挨拶')).toBeInTheDocument()
    expect(screen.getByText(/一言ご挨拶をお願いします/)).toBeInTheDocument()
  })

  it('keeps Experience linked to the separate Career Game origin', () => {
    renderWithAppProviders(<ProductModePage mode="experience" />)

    expect(
      screen.getByRole('link', { name: getStrings('ja').learningModes.experience.openCareerGame }),
    ).toHaveAttribute(
      'href',
      `${CANONICAL_CAREER_GAME_ORIGIN}/`,
    )
  })

  it('announces that Career Game opens on a separate site before the learner follows the link', () => {
    renderWithAppProviders(<ProductModePage mode="experience" />)

    const strings = getStrings('ja')
    expect(screen.getByText(strings.nav.experienceSiteHint)).toBeVisible()
    expect(
      screen.getByRole('link', { name: strings.learningModes.experience.openCareerGame }),
    ).toHaveAccessibleDescription(strings.nav.experienceSiteHint)
  })

  it('uses a configured Career Game origin through the canonical resolver seam', () => {
    vi.stubEnv('VITE_CAREER_GAME_ORIGIN', 'https://game.example.jp/')
    renderWithAppProviders(<ProductModePage mode="experience" />)

    expect(
      screen.getByRole('link', { name: getStrings('ja').learningModes.experience.openCareerGame }),
    ).toHaveAttribute('href', 'https://game.example.jp/')
  })

  it('preserves cross-product activation analytics while keeping the external link usable', () => {
    const track = vi.fn()
    renderWithAppProviders(<ProductModePage mode="experience" analytics={{ track }} />)

    const link = screen.getByRole('link', {
      name: getStrings('ja').learningModes.experience.openCareerGame,
    })
    const clickWithoutNavigation = () => {
      link.addEventListener('click', (event) => event.preventDefault(), { once: true })
      fireEvent.click(link)
    }
    clickWithoutNavigation()
    clickWithoutNavigation()

    expect(track).toHaveBeenCalledExactlyOnceWith({
      event: 'cross_product_link_clicked',
      direction: 'library_to_career_game',
    })
  })

  it('renders typed locale copy while keeping the canonical mode name language-scoped', () => {
    setLocalePreference('zh-TW')
    renderWithAppProviders(<ProductModePage mode="read" />)

    const strings = getStrings('zh-TW')
    expect(
      screen.getByRole('heading', { level: 1, name: strings.learningModes.modes.read.title }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: strings.learningModes.read.browseLibrary }),
    ).toHaveAttribute('href', '/library')
    expect(
      screen.getByRole('navigation', { name: strings.learningModes.navigationLabel }),
    ).toBeInTheDocument()

    // The title is not repeated as a caption above itself.
    expect(document.querySelector('.product-mode-page__eyebrow')).toBeNull()
  })
})
