// Dormant resources remain testable for future fully launched locales.
// The unmocked V1 contract is covered in i18n/v1Locale.test.tsx.
vi.mock('../i18n/locales', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../i18n/locales')>()
  return { ...actual, LAUNCHED_LOCALES: actual.SUPPORTED_LOCALES }
})

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, screen, within } from '@testing-library/react'
import { getStrings, setLocalePreference } from '../i18n/strings'
import { renderWithAppProviders } from '../test/appProviders'
import { sampleWorkplaceLearnItem } from '../workplace-learn/sample'
import { workplaceLearnCatalog } from '../workplace-learn/catalog'
import { HomePage } from './HomePage'
import { COFOUNDER_PROFILE, FOUNDER_PROFILE } from './storefrontProfiles'

const { fetchPlusCheckoutOpenMock } = vi.hoisted(() => ({ fetchPlusCheckoutOpenMock: vi.fn() }))

vi.mock('../lib/membership/checkout', () => ({ fetchPlusCheckoutOpen: fetchPlusCheckoutOpenMock }))

beforeEach(() => {
  fetchPlusCheckoutOpenMock.mockReset()
  fetchPlusCheckoutOpenMock.mockResolvedValue(null)
  setLocalePreference('ja')
})

afterEach(() => {
  setLocalePreference(null)
})

describe('learning-service home', () => {
  it('offers the login-free SPI sample as the only primary action, with Plus beside it', () => {
    renderWithAppProviders(<HomePage />)

    expect(screen.getByText('日本語能力試験 N1 に合格し、日本で働く・働きたい方へ')).toBeInTheDocument()
    const sampleLink = screen.getByRole('link', { name: 'SPI 無料サンプルを解く' })
    expect(sampleLink).toHaveAttribute('href', '/practice/web-test/spi')
    expect([...document.querySelectorAll('.btn--primary')]).toEqual([sampleLink])
    expect(screen.getByText('ログイン不要・日本語の解説つき')).toBeInTheDocument()
    const plusLink = screen.getByRole('link', { name: 'Plus について' })
    expect(plusLink).toHaveAttribute('href', '/plus')
    expect(plusLink.parentElement).toBe(sampleLink.parentElement)
  })

  it('shows one public lesson in its own words and links to it', () => {
    renderWithAppProviders(<HomePage />)

    expect(workplaceLearnCatalog.find(({ id }) => id === sampleWorkplaceLearnItem.id)?.access).toBe('free')
    const source = screen.getByText(sampleWorkplaceLearnItem.whatToSayJapanese)
    expect(source).toHaveAttribute('lang', 'ja')
    expect(source).toHaveClass('material')
    expect(screen.getByText(sampleWorkplaceLearnItem.whyItWorksJa)).toHaveAttribute('lang', 'ja')
    expect(screen.getByText('無料で読めるサンプル教材（架空の場面）')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: sampleWorkplaceLearnItem.title }))
      .toHaveAttribute('href', `/learn/workplace/${sampleWorkplaceLearnItem.slug}`)
  })

  it('places the five modes along the journey from job hunting to professional growth', () => {
    renderWithAppProviders(<HomePage />)

    const journey = screen.getByRole('region', { name: '就職活動から入社後まで、次に学ぶことがある' })
    const rows = within(journey).getAllByRole('link')
    expect(rows.map((row) => [row.getAttribute('href'), row.querySelector('.home-journey__stages')?.textContent])).toEqual([
      ['/practice', '就職準備・選考'],
      ['/learn', '入社・職場に慣れる・専門性を高める'],
      ['/experience', '入社・職場に慣れる'],
      ['/read', 'すべての段階'],
      ['/my-learning', 'すべての段階'],
    ])
  })

  it('labels the learning record as a sample and claims no personal score', () => {
    renderWithAppProviders(<HomePage />)

    const panel = screen.getByRole('figure', { name: 'サンプル画面（実際の記録ではありません）' })
    expect(within(panel).getAllByRole('listitem').map((item) => item.textContent)).toEqual([
      '題意何を求める問題か〇 正解', '整理条件を式に表す× 不正解', '処理答えを出す〇 正解',
    ])
    expect(panel.textContent).not.toMatch(/%|％|点/)
    expect(within(panel).getByText(/間違いの原因を判定するものではありません/)).toBeInTheDocument()
  })

  it('states the shared Plus price and the availability the server reports', async () => {
    const plus = getStrings('ja').plus
    const closed = renderWithAppProviders(<HomePage />)
    const offer = screen.getByRole('region', { name: 'Business Japanese Hub Plus' })
    expect(within(offer).getByText(plus.priceAmount)).toBeInTheDocument()
    expect(within(offer).getByText(plus.priceDisclosure)).toBeInTheDocument()
    expect(within(offer).getByText(plus.priceStatus.closed)).toBeInTheDocument()
    expect(within(offer).getByRole('link', { name: '無料と Plus の違いを見る' })).toHaveAttribute('href', '/plus')
    closed.unmount()

    fetchPlusCheckoutOpenMock.mockResolvedValue('test-consent-1')
    renderWithAppProviders(<HomePage />)
    expect(await screen.findByText(plus.priceStatus.open)).toBeInTheDocument()
    expect(screen.queryByText(plus.priceStatus.closed)).not.toBeInTheDocument()
  })

  it('leaves book displays and sales to Read', () => {
    renderWithAppProviders(<HomePage />)

    expect(document.querySelector('a[href^="/books/"]')).toBeNull()
    expect(document.querySelector('.home img')).toBeNull()
    expect(screen.queryByText('USD 12')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /購入する|Buy/i })).not.toBeInTheDocument()
  })

  it('keeps the Japanese headline readable as intact phrase units', () => {
    renderWithAppProviders(<HomePage />)

    const title = screen.getByRole('heading', {
      level: 1,
      name: '「試験の日本語」から「日本のビジネス社会で使う日本語」へ。',
    })
    expect(title).toHaveAttribute('lang', 'ja')
    expect(Array.from(title.querySelectorAll('.phrase'), (phrase) => phrase.textContent)).toEqual([
      '「試験の日本語」', 'から', '「日本の', 'ビジネス社会で', '使う日本語」へ。',
    ])
    for (const phrase of title.querySelectorAll('.phrase')) {
      expect(phrase.textContent).not.toMatch(/[「『（]$/u)
      expect(phrase.textContent).not.toMatch(/^[」』）、。]/u)
    }
  })

  it('supports interactive hero demo tabs, journey stage filters, and FAQ accordion', () => {
    setLocalePreference(null)
    renderWithAppProviders(<HomePage />)

    // Default first-visit locale is zh-TW
    expect(screen.getByRole('heading', { level: 1, name: '從「日文檢定的日文」，成長為「日本商業社會的日文」。' })).toBeInTheDocument()

    // Switch to Tab 2 (N1+ reading multi-meaning grammar)
    fireEvent.click(screen.getByRole('tab', { name: '研報多義文法' }))
    expect(screen.getByText(/接續詞「尤も」/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'を抱えつつも、' }))
    expect(screen.getByText(/表逆接讓步/)).toBeInTheDocument()

    // Switch to Tab 3 (SPI quick drill)
    fireEvent.click(screen.getByRole('tab', { name: 'SPI 試做' }))
    fireEvent.click(screen.getByRole('button', { name: /240 円の利益/ }))
    expect(screen.getByRole('status')).toHaveTextContent('回答正確')

    // Journey stage filter
    const journey = screen.getByRole('region', { name: '從求職到入社後，都有下一步可以學' })
    expect(within(journey).getAllByRole('link')).toHaveLength(5)
    fireEvent.click(within(journey).getByRole('button', { name: '求職・選考' }))
    expect(within(journey).getAllByRole('link')).toHaveLength(3)

    // FAQ accordion
    const faq = screen.getByRole('region', { name: '常見問題 FAQ' })
    const secondQuestion = within(faq).getByRole('button', { name: /介面預設是繁體中文/ })
    expect(secondQuestion).toHaveAttribute('aria-expanded', 'false')
    fireEvent.click(secondQuestion)
    expect(secondQuestion).toHaveAttribute('aria-expanded', 'true')
  })

  it.each([
    ['zh-TW', '從「日文檢定的日文」，成長為「日本商業社會的日文」。'],
    ['zh-CN', '从「日语考试中的日语」，成长为「日本商业社会中的日语」。'],
    ['en', 'Move beyond Japanese for JLPT exams and into the language of Japan’s business world.'],
  ] as const)('keeps the %s homepage complete', (locale, headline) => {
    setLocalePreference(locale)
    renderWithAppProviders(<HomePage />)

    const { home, learningModes } = getStrings(locale)
    const title = screen.getByRole('heading', { level: 1, name: headline })
    expect(title).toHaveTextContent(headline)
    expect(title).toHaveAttribute('lang', locale)
    expect(screen.getByRole('link', { name: home.hero.trySpiSample })).toHaveAttribute('href', '/practice/web-test/spi')
    expect(screen.getByRole('heading', { name: home.journey.title })).toBeInTheDocument()
    const read = document.querySelector('a[href="/read"] .home-journey__mode')
    expect(read).toHaveTextContent(learningModes.modes.read.title)
    expect(read).toHaveAttribute('lang', 'en')
  })

  it('shows the founder and co-founder profiles in Japanese with their languages in order', () => {
    renderWithAppProviders(<HomePage />)

    for (const profile of [FOUNDER_PROFILE, COFOUNDER_PROFILE]) {
      const card = screen.getByRole('heading', { name: profile.text.ja.heading }).closest('article')!
      expect(card).toHaveAttribute('lang', 'ja')
      const credentials = within(card).getAllByRole('listitem').map((item) => item.textContent)
      expect(credentials).toEqual(profile.text.ja.credentials)
      expect(card).not.toHaveTextContent(profile.text['zh-TW'].credentials[0]!)
    }
    const profiles = within(screen.getByRole('region', { name: '運営者について' }))
    const names = FOUNDER_PROFILE.languages!.map(({ label }) => profiles.getByText(label))
    expect(names.map((name) => [name.textContent, name.lang])).toEqual([
      ['繁體中文', 'zh-TW'], ['日本語', 'ja'], ['English', 'en'],
    ])
  })
})
