// Dormant resources remain testable for future fully launched locales.
// The unmocked V1 contract is covered in i18n/v1Locale.test.tsx.
vi.mock('../i18n/locales', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../i18n/locales')>()
  return { ...actual, LAUNCHED_LOCALES: actual.SUPPORTED_LOCALES }
})

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { screen, within } from '@testing-library/react'
import { getStrings, setLocalePreference } from '../i18n/strings'
import { renderWithAppProviders } from '../test/appProviders'
import { HomePage } from './HomePage'
import * as homeEditorial from './homeEditorial'
import { COFOUNDER_PROFILE, FOUNDER_PROFILE } from './storefrontProfiles'
import { listCatalogEntries } from '../reader/catalog'

beforeEach(() => {
  setLocalePreference('ja')
})

afterEach(() => {
  vi.restoreAllMocks()
  setLocalePreference(null)
})

describe('learning-service home', () => {
  it('makes the login-free SPI sample the primary hero entry and keeps the secondary entries', () => {
    renderWithAppProviders(<HomePage />)

    const sampleLink = screen.getByRole('link', { name: 'SPI 無料サンプルを解く' })
    expect(sampleLink).toHaveAttribute('href', '/practice/web-test/spi')
    expect(sampleLink).toHaveClass('concept-home-hero__action--primary')
    expect(screen.getByText('ログイン不要・日本語の解説つき')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: '学習を始める' })).toHaveAttribute('href', '/learn')
    expect(screen.getByRole('link', { name: 'サービスについて' })).toHaveAttribute('href', '/about')
  })

  it('labels the founder language list in Japanese', () => {
    renderWithAppProviders(<HomePage />)

    expect(screen.getByText('使用言語')).toBeInTheDocument()
    expect(screen.queryByText('Languages')).not.toBeInTheDocument()
  })

  it.each([
    '麻煩您確認，謝謝。',
    '「ご確認」を 정중하게 부탁하는 표현입니다.',
    'Use ご確認 to politely ask someone to check.',
  ])('omits the meaning row and translation when there is no Japanese note: %s', (translation) => {
    const entry = listCatalogEntries()[0]!
    const expression = 'ご確認をお願いいたします。'
    const sampleEntries = [{
      ...entry,
      book: {
        ...entry.book,
        chapters: [{
          ...entry.book.chapters[0]!,
          blocks: [{ id: 'home-example', type: 'example' as const, text: expression, translation }],
        }],
      },
    }]
    const projectedSamples = homeEditorial.listHomeContentSamples(sampleEntries)
    vi.spyOn(homeEditorial, 'listHomeContentSamples').mockReturnValue(projectedSamples)
    renderWithAppProviders(<HomePage />)

    const samples = document.querySelector('.storefront-samples') as HTMLElement
    expect(within(samples).getByText(expression)).toBeInTheDocument()
    expect(within(samples).queryByText('意味')).not.toBeInTheDocument()
    expect(within(samples).queryByText(translation)).not.toBeInTheDocument()
  })

  it('keeps Japanese homepage headings readable as intact phrase units', () => {
    renderWithAppProviders(<HomePage />)

    const title = screen.getByRole('heading', {
      level: 1,
      name: '「試験の日本語」から「日本のビジネス社会で使う日本語」へ。',
    })
    expect(title).toHaveAttribute('aria-label', '「試験の日本語」から「日本のビジネス社会で使う日本語」へ。')
    expect(title).toHaveAttribute('lang', 'ja')
    expect(Array.from(title.querySelectorAll('.phrase'), (phrase) => phrase.textContent)).toEqual([
      '「試験の日本語」', 'から', '「日本の', 'ビジネス社会で使う', '日本語」へ。',
    ])

    for (const phrase of title.querySelectorAll('.phrase')) {
      expect(phrase.textContent).not.toMatch(/[「『（]$/u)
      expect(phrase.textContent).not.toMatch(/^[」』）、。]/u)
    }

    const featureTitle = screen.getByRole('heading', {
      level: 2,
      name: '実務で使う言葉を、文脈の中で読む',
    })
    expect(featureTitle).toHaveAttribute('aria-label', '実務で使う言葉を、文脈の中で読む')
    expect(Array.from(featureTitle.querySelectorAll('.phrase'), (phrase) => phrase.textContent)).toEqual([
      '実務で使う',
      '言葉を、',
      '文脈の中で',
      '読む',
    ])

    for (const [id, name] of [
      ['learning-modes-title', '次に役立つ学び方を選ぶ'],
      ['storefront-samples-title', '実際の文章と会話から学ぶ'],
      ['storefront-selections-title', '公開中の書籍から、読む場所を選ぶ'],
    ]) {
      expect(document.getElementById(id)).toHaveAttribute('aria-label', name)
      expect(screen.getByRole('heading', { name })).toHaveTextContent(name)
    }
  })

  it('leaves translated homepage headings and accessible names as their original strings', () => {
    setLocalePreference('zh-CN')
    renderWithAppProviders(<HomePage />)

    const title = screen.getByRole('heading', {
      level: 1,
      name: '从「日语考试中的日语」，成长为「日本商业社会中的日语」。',
    })
    expect(title).toHaveTextContent('从「日语考试中的日语」，成长为「日本商业社会中的日语」。')
    expect(title.querySelector('.phrase')).not.toBeNull()
  })

  it('presents the exact Traditional Chinese headline and working learning/about actions', () => {
    setLocalePreference('zh-TW')
    renderWithAppProviders(<HomePage />)

    const headline = '從「日文檢定的日文」，成長為「日本商業社會的日文」。'
    const title = screen.getByRole('heading', { level: 1, name: headline })
    expect(title).toHaveTextContent(headline)
    expect(title).toHaveAttribute('lang', 'zh-TW')
    expect(screen.getByRole('link', { name: '開始學習商業日文' })).toHaveAttribute('href', '/learn')
    expect(screen.getByRole('link', { name: '了解這個平台' })).toHaveAttribute('href', '/about')
    expect(document.querySelectorAll('.concept-journey__step')).toHaveLength(4)
    expect(document.querySelectorAll('.concept-pillar')).toHaveLength(4)
    expect(screen.getByRole('heading', { name: '連結工作旅程的學習方向' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: '從四種能力，繼續學習在日本工作所需的日文。' })).toBeInTheDocument()
  })

  it('provides homepage messaging in English through the typed locale contract', () => {
    setLocalePreference('en')
    renderWithAppProviders(<HomePage />)

    expect(screen.getByRole('heading', {
      level: 1,
      name: 'Move beyond Japanese for JLPT exams and into the language of Japan’s business world.',
    })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Start learning' })).toHaveAttribute('href', '/learn')
    expect(document.querySelectorAll('.concept-journey__step')).toHaveLength(4)
    expect(document.querySelectorAll('.concept-pillar')).toHaveLength(4)
    for (const title of ['Business Reading', 'Professional Vocabulary', 'Japan Literacy', 'Business Discussion']) {
      expect(screen.getByRole('heading', { level: 3, name: title })).toHaveAttribute('lang', 'en')
    }
    expect(document.querySelector('.concept-home-visual__header')).toHaveTextContent('JAPANESE AT WORK')
    expect(document.querySelector('.concept-home-visual__paper')).toHaveTextContent('BUSINESS / CONTEXT / LANGUAGE')
    const features = document.querySelector('.storefront-features') as HTMLElement
    for (const label of ['BOOK', 'CHAPTER', 'EXPRESSION']) {
      expect(within(features).getByText(label)).toBeInTheDocument()
    }
    const samples = document.querySelector('.storefront-samples') as HTMLElement
    for (const label of ['DIALOGUE', 'VOCABULARY', 'EXAMPLE', 'MEANING', 'NOTE']) {
      expect(within(samples).getAllByText(new RegExp(`^${label}$`, 'i')).length).toBeGreaterThan(0)
    }
  })

  it('makes the five learning modes primary without rendering a one-time Book sales shell', () => {
    renderWithAppProviders(<HomePage />)

    const home = document.querySelector('.learning-service-home')
    expect(home).not.toBeNull()

    for (const href of ['/learn', '/read', '/practice', '/my-learning', '/experience']) {
      expect(home?.querySelector(`a[href="${href}"]`)).not.toBeNull()
    }

    expect(document.querySelector('.featured-book')).toBeNull()
    expect(document.querySelector('.storefront-catalog')).toBeNull()
    expect(document.querySelector('.storefront-offer')).toBeNull()
    expect(screen.queryByText('USD 12')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /購入する|Buy/i })).not.toBeInTheDocument()
  })

  it('keeps released editorial content discoverable as a Read projection', () => {
    renderWithAppProviders(<HomePage />)

    const features = document.querySelector('.storefront-features') as HTMLElement
    expect(features).not.toBeNull()
    expect(within(features).getAllByRole('listitem')).toHaveLength(3)
    expect(within(features).getByText('書籍')).toBeInTheDocument()
    expect(within(features).getByText('章')).toBeInTheDocument()
    expect(within(features).getByText('表現')).toBeInTheDocument()

    const samples = document.querySelector('.storefront-samples') as HTMLElement
    expect(samples).not.toBeNull()
    expect(
      within(samples).getByText(
        '本日の目的は、三つの企画案から来月検証する一案を決めることです。',
      ),
    ).toBeInTheDocument()
    expect(within(samples).getByText('敬語（けいご）')).toBeInTheDocument()
    expect(
      within(samples).getByText(
        'お手数をおかけしますが、ご確認のほどよろしくお願いいたします。',
      ),
    ).toBeInTheDocument()
    expect(within(samples).getByText('敬語（けいご）')).toHaveAttribute('lang', 'ja')
    expect(within(samples).queryByText('麻煩您確認，謝謝。')).not.toBeInTheDocument()
    expect(samples.querySelector('[lang^="zh"]')).toBeNull()
    expect(within(samples).getByText('依頼を締めくくる定番表現です。')).toHaveAttribute(
      'lang',
      'ja',
    )
    expect(within(samples).getByRole('region')).toHaveAttribute(
      'aria-label',
      '実際の文章と会話から学ぶ',
    )

    const selections = document.querySelector('.storefront-selections') as HTMLElement
    expect(selections).not.toBeNull()
    expect(within(selections).getAllByRole('img')).toHaveLength(3)
    expect(within(selections).getAllByRole('link', { name: '詳細を見る' })).toHaveLength(3)
    expect(screen.queryByRole('heading', { name: /stats/i })).not.toBeInTheDocument()
  })

  it('renders Japanese homepage labels and keeps Japanese decorative labels hidden', () => {
    renderWithAppProviders(<HomePage />)

    for (const title of ['ビジネス資料の読解', '仕事の語彙', '日本社会の理解', 'ビジネスの対話']) {
      expect(screen.getByRole('heading', { level: 3, name: title })).toHaveAttribute('lang', 'ja')
    }
    const visualHeader = document.querySelector('.concept-home-visual__header') as HTMLElement
    const visualPaper = document.querySelector('.concept-home-visual__paper') as HTMLElement
    expect(visualHeader).toHaveAttribute('aria-hidden', 'true')
    expect(visualPaper).toHaveAttribute('aria-hidden', 'true')
    expect(visualHeader).toHaveTextContent('仕事の日本語')
    expect(visualPaper).toHaveTextContent('ビジネス・文脈・言葉')
    expect(screen.queryByText('Business Reading')).not.toBeInTheDocument()
    expect(screen.queryByText('Professional Vocabulary')).not.toBeInTheDocument()
    expect(screen.queryByText('Japan Literacy')).not.toBeInTheDocument()
    expect(screen.queryByText('Business Discussion')).not.toBeInTheDocument()
    expect(screen.queryByText(/^(FREE|PLUS|BOOK)$/)).not.toBeInTheDocument()
    expect(screen.queryByText('CHAPTER', { exact: true })).not.toBeInTheDocument()
    expect(screen.queryByText('EXPRESSION', { exact: true })).not.toBeInTheDocument()

    const samples = document.querySelector('.storefront-samples') as HTMLElement
    for (const label of ['会話', '語彙', '例文', '意味', '解説']) {
      expect(within(samples).getAllByText(label).length).toBeGreaterThan(0)
    }
    for (const label of ['dialogue', 'vocabulary', 'example', 'meaning', 'note']) {
      expect(within(samples).queryByText(new RegExp(`^${label}$`, 'i'))).not.toBeInTheDocument()
    }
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

  it('uses locale-owned mode copy while language-scoping canonical mode names', () => {
    setLocalePreference('zh-TW')
    renderWithAppProviders(<HomePage />)

    const strings = getStrings('zh-TW')
    expect(
      screen.getByRole('heading', { level: 2, name: strings.learningModes.serviceTitle }),
    ).toBeInTheDocument()
    expect(screen.getByText(strings.learningModes.modes.read.summary)).toBeInTheDocument()

    const readLabel = document.querySelector(
      'a[href="/read"] .learning-modes__link-label',
    )
    expect(readLabel).toHaveAttribute('lang', 'en')
    expect(readLabel).toHaveTextContent('Read')
  })
})
