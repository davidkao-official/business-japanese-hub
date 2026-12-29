import { render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import App from '../App'
import { jaLearningUi, zhTWLearningUi } from './learningUi'
import { LOCALE_STORAGE_KEY, setLocalePreference } from './strings'
import { practiceDiscoveryCategoryLabel } from '../practice-web-test/discoveryCatalog'

const legacyInterfaceCopy = Object.entries(zhTWLearningUi)
  .filter(([key, value]) => typeof value === 'string' && value.length > 6 && value !== jaLearningUi[key as keyof typeof jaLearningUi])
  .map(([, value]) => value as string)

afterEach(() => {
  setLocalePreference(null)
  window.history.replaceState(null, '', '/')
})

describe('Multi-locale learning interface', () => {
  it('renders the homepage in Traditional Chinese by default when no preference is stored', () => {
    setLocalePreference(null)
    window.history.replaceState(null, '', '/')
    render(<App />)
    expect(screen.getByRole('heading', { level: 1, name: '從「日文檢定的日文」，成長為「日本商業社會的日文」。' })).toBeInTheDocument()
    expect(document.documentElement.lang).toBe('zh-TW')
    expect(screen.getByRole('button', { name: '顯示語言: 繁體中文' })).toBeInTheDocument()
  })

  it.each([
    ['/', '「試験の日本語」から「日本のビジネス社会で使う日本語」へ。'],
    ['/practice/web-test', jaLearningUi.webTitle],
    ['/practice/web-test/spi/verbal', jaLearningUi.webVerbal],
    ['/my-learning', jaLearningUi.myTitle],
    ['/plus', '教材が増えるだけではない。あなたが何をしてきたかを覚えている。'],
    ['/learn', '日本の職場で実践する'],
    ['/read', '日本のビジネス資料を、文脈とともに読む'],
    ['/about', 'Business Japanese Hubについて'],
    ['/practice/web-test/about-spi', 'SPIとは？日本での就職・転職前に知っておきたいWebテスト'],
  ])('renders %s in Japanese when ja is selected', (path, heading) => {
    setLocalePreference('ja')
    window.history.replaceState(null, '', path)
    render(<App />)
    expect(screen.getByRole('heading', { level: 1, name: heading })).toBeInTheDocument()
    expect(document.documentElement.lang).toBe('ja')
    expect(localStorage.getItem(LOCALE_STORAGE_KEY)).toBe('ja')
    expect(screen.getByRole('button', { name: '表示言語: 日本語' })).toBeInTheDocument()
    const walker = document.createTreeWalker(document.querySelector('main')!, NodeFilter.SHOW_TEXT)
    let node = walker.nextNode()
    while (node) {
      // Authored content retains its own language until the separate #195 lane.
      if (!node.parentElement?.closest('[lang="zh-TW"], [lang="zh-Hant"]')) {
        for (const oldCopy of legacyInterfaceCopy) expect(node.textContent).not.toContain(oldCopy)
      }
      node = walker.nextNode()
    }
  })

  it('uses Traditional Chinese category labels by default and retains Japanese labels', () => {
    const categoryLabels = [
      ['verbal', 'vocabulary-in-context', 'webCategoryVocabularyInContext'],
      ['verbal', 'semantic-relation', 'webCategorySemanticRelation'],
      ['verbal', 'sentence-logic', 'webCategorySentenceLogic'],
      ['verbal', 'reading-inference', 'webCategoryReadingInference'],
      ['nonverbal', 'percentage-profit-loss', 'webCategoryPercentageProfitLoss'],
      ['nonverbal', 'rate-and-work', 'webCategoryRateAndWork'],
      ['nonverbal', 'sets-and-counting', 'webCategorySetsAndCounting'],
      ['nonverbal', 'conditions-and-ordering', 'webCategoryConditionsAndOrdering'],
    ] as const
    for (const [domain, category, key] of categoryLabels) {
      expect(practiceDiscoveryCategoryLabel('practice-web-test-spi-v1', 'spi', domain, category)).toBe(zhTWLearningUi[key])
      expect(practiceDiscoveryCategoryLabel('practice-web-test-spi-v1', 'spi', domain, category, 'ja')).toBe(jaLearningUi[key])
    }
    expect(practiceDiscoveryCategoryLabel('practice-web-test-spi-v1', 'spi', 'verbal', 'semantic-relation', 'zh-TW')).toBe('語句關係')
    expect(practiceDiscoveryCategoryLabel('practice-web-test-spi-v1', 'spi', 'verbal', 'private-editorial-label')).toBeUndefined()
  })
})
