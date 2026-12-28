import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { Link, Route, Routes } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import type { PlusMembershipAccessRepository } from '../lib/membership/access'
import type { ReadingFetchResult } from '../reading/client'
import type { ReadingSaveResult, ReadingSaveMutationResult } from '../reading/savesClient'
import { readingCatalog } from '../reading/catalog'
import { sampleReadingItem } from '../reading/fixtures/sample-reading'
import { toReadingCatalogEntry } from '../reading/validate'
import type { ReadingCatalogEntry, ReadingRuntimeItem } from '../reading/types'
import { renderWithAppProviders } from '../test/appProviders'
import { workplaceLearnCatalog } from '../workplace-learn/catalog'
import { WorkplaceLessonPage, WorkplaceVocabularyPage } from '../workplace-learn/pages'
import { sampleWorkplaceLearnItem, sampleWorkplaceVocabularyItem } from '../workplace-learn/sample'
import { ReadDetailPage } from './ReadDetailPage'
import { ReadLandingPage } from './ReadLandingPage'

const revision = 'd'.repeat(64)
const plusItem: ReadingRuntimeItem = {
  ...sampleReadingItem,
  id: 'reading-plus-synthetic',
  slug: 'synthetic-plus',
  access: 'plus',
  releasedAt: '2026-09-20',
  sampleLabel: undefined,
  relatedLinks: [],
}
const plusEntry = toReadingCatalogEntry(plusItem, { contentId: plusItem.id, revision })
const plusCatalog: readonly ReadingCatalogEntry[] = [plusEntry]
const membership = (access: 'active' | 'non-member' | 'unavailable'): PlusMembershipAccessRepository => ({
  getAccess: vi.fn(async () => ({ access, subscription: undefined })),
})

/** The displayed source without its note numbers; null while no body is shown. */
function sourceText(): string | null {
  const paragraphs = [...document.querySelectorAll('.reading-material p')]
  if (!paragraphs.length) return null
  return paragraphs.map((paragraph) => {
    const copy = paragraph.cloneNode(true) as HTMLElement
    copy.querySelectorAll('[aria-hidden="true"]').forEach((node) => node.remove())
    return copy.textContent
  }).join('\n\n')
}

function routeSet(
  entries: readonly ReadingCatalogEntry[] = readingCatalog,
  loadPayload?: (entry: ReadingCatalogEntry, getToken: () => Promise<string | null>, userId: string, signal?: AbortSignal) => Promise<ReadingFetchResult>,
  publicItems?: readonly ReadingRuntimeItem[],
  saveLoad?: (itemId: string, getToken: () => Promise<string | null>, userId: string, signal?: AbortSignal) => Promise<ReadingSaveResult>,
  saveWrite?: (itemId: string, revision: string | null, getToken: () => Promise<string | null>, userId: string, signal?: AbortSignal) => Promise<ReadingSaveMutationResult>,
  saveDelete?: (itemId: string, getToken: () => Promise<string | null>, userId: string, signal?: AbortSignal) => Promise<ReadingSaveMutationResult>,
) {
  return (
    <Routes>
      <Route path="/read" element={<ReadLandingPage />} />
      <Route path="/read/:slug" element={<ReadDetailPage catalogEntries={entries} loadPayload={loadPayload} publicItems={publicItems} loadSave={saveLoad} writeSave={saveWrite} deleteSave={saveDelete} />} />
      <Route path="/learn/:slug" element={<p>Actual Learn route</p>} />
      <Route path="/learn/workplace/:slug" element={<WorkplaceLessonPage />} />
      <Route path="/learn/vocabulary/:slug" element={<WorkplaceVocabularyPage />} />
      <Route path="/books/:slug" element={<p>Book detail route</p>} />
      <Route path="*" element={<p>404 fallback</p>} />
    </Routes>
  )
}

describe('Business Reading surfaces', () => {
  it('shows the Japanese original free sample, category filters, and Book/Reader entry points', () => {
    renderWithAppProviders(routeSet(), { initialEntries: ['/read'] })
    expect(screen.getByRole('heading', { name: '日本のビジネス資料を、文脈とともに読む' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: '記事を選ぶ' })).toBeInTheDocument()
    expect(document.querySelector('.reading-discovery .reading-kicker')).toHaveTextContent('読む')
    expect(screen.queryByRole('heading', { name: '読む' })).not.toBeInTheDocument()
    const sampleLink = screen.getByRole('link', { name: new RegExp(sampleReadingItem.title) })
    expect(sampleLink).toHaveAttribute('href', '/read/sample-internal-proposal')
    expect(sampleLink.closest('h3')).toHaveAttribute('lang', 'ja')
    expect(screen.getByText(sampleReadingItem.summary)).toHaveAttribute('lang', 'ja')
    const freeBadge = document.querySelector('.reading-access--free') as HTMLElement
    expect(freeBadge).toHaveTextContent('無料')
    expect(freeBadge).not.toHaveTextContent(/^(FREE|Free)$/)
    // The access chip is the note's only Plus label beside its heading.
    expect(document.querySelector('.reading-plus-note .reading-access--plus')).toHaveTextContent('Plus')
    expect(document.querySelector('.reading-plus-note .reading-kicker')).toBeNull()
    expect(screen.queryByText(/^(FREE|Free|PLUS|BOOK)$/)).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Plus の記事' })).toBeInTheDocument()
    expect(screen.getByText('Plus の記事は現在公開されていません。公開後、会員状態をサーバーで確認して配信します。')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'マイライブラリ' })).toHaveAttribute('href', '/library')
    expect(screen.queryByRole('link', { name: '書籍一覧を見る' })).not.toBeInTheDocument()
    expect(screen.getAllByRole('link').some((link) => link.getAttribute('href')?.startsWith('/books/'))).toBe(true)
    expect(screen.getAllByRole('link').some((link) => link.getAttribute('href')?.endsWith('/read'))).toBe(true)
    fireEvent.click(screen.getByText('その他の分類'))
    fireEvent.click(screen.getByRole('button', { name: 'ビジネスニュース 0件' }))
    expect(screen.getByRole('status')).toHaveTextContent('この分類の記事はまだ公開されていません。')
    expect(screen.queryByRole('link', { name: new RegExp(sampleReadingItem.title) })).not.toBeInTheDocument()
  })

  it('renders the direct free detail with Japanese metadata, core explanation, and the free Workplace handoff', () => {
    renderWithAppProviders(routeSet(), { initialEntries: ['/read/sample-internal-proposal'] })
    expect(screen.getByRole('heading', { name: sampleReadingItem.title })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: sampleReadingItem.title })).toHaveAttribute('lang', 'ja')
    expect(screen.getByText(sampleReadingItem.summary)).toHaveAttribute('lang', 'ja')
    expect(sourceText()).toBe(sampleReadingItem.japaneseMaterial.text)
    expect(document.querySelector('.reading-material p')).toHaveAttribute('lang', 'ja')
    expect(screen.getByText(sampleReadingItem.explanationJa)).toHaveAttribute('lang', 'ja')
    expect(screen.getByText(sampleReadingItem.businessContextJa)).toHaveAttribute('lang', 'ja')
    expect(screen.getByText(sampleReadingItem.vocabulary[0]!.meaningJa)).toHaveAttribute('lang', 'ja')
    expect(screen.getByText(sampleReadingItem.source.label)).toHaveAttribute('lang', 'ja')
    expect(screen.getByText('公開日なし')).toBeInTheDocument()
    const next = sampleReadingItem.relatedLinks[0]!
    const destination = workplaceLearnCatalog.find((entry) => entry.id === next.targetId)
    expect(next.kind).toBe('workplace-learn')
    expect(destination).toMatchObject({ id: sampleWorkplaceLearnItem.id, kind: 'lesson', access: 'free' })
    const handoff = screen.getByRole('link', { name: next.label })
    expect(handoff).toHaveAttribute('href', '/learn/workplace/sample-status-update-with-next-step')
    fireEvent.click(handoff)
    expect(screen.getByRole('heading', { level: 1, name: sampleWorkplaceLearnItem.title })).toBeInTheDocument()
    expect(screen.getByText(sampleWorkplaceLearnItem.situation)).toBeInTheDocument()
    expect(screen.queryByText('Actual Learn route')).not.toBeInTheDocument()
  })

  it('resolves Workplace vocabulary by content ID and omits unknown or slug-only targets', () => {
    const item: ReadingRuntimeItem = {
      ...sampleReadingItem,
      relatedLinks: [
        { kind: 'workplace-learn', label: '関連する語彙', targetId: sampleWorkplaceVocabularyItem.id },
        { kind: 'workplace-learn', label: '見つからない教材', targetId: 'workplace-learn-missing' },
        { kind: 'workplace-learn', label: '識別子ではないスラッグ', targetId: sampleWorkplaceLearnItem.slug },
      ],
    }
    renderWithAppProviders(routeSet([toReadingCatalogEntry(item)], undefined, [item]), { initialEntries: [`/read/${item.slug}`] })
    const vocabularyLink = screen.getByRole('link', { name: '関連する語彙' })
    expect(vocabularyLink).toHaveAttribute('href', `/learn/vocabulary/${sampleWorkplaceVocabularyItem.slug}`)
    expect(screen.queryByRole('link', { name: '見つからない教材' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: '識別子ではないスラッグ' })).not.toBeInTheDocument()
    fireEvent.click(vocabularyLink)
    expect(screen.getByRole('heading', { level: 1, name: sampleWorkplaceVocabularyItem.title })).toBeInTheDocument()
    expect(screen.getByText(sampleWorkplaceVocabularyItem.meaningJa)).toHaveAttribute('lang', 'ja')
    expect(screen.getByText(sampleWorkplaceVocabularyItem.example.japanese)).toHaveAttribute('lang', 'ja')
  })

  it('preserves existing Reading, legacy Learn, and legacy Practice related destinations', () => {
    const item: ReadingRuntimeItem = {
      ...sampleReadingItem,
      relatedLinks: [
        { kind: 'read', label: '関連記事', targetId: sampleReadingItem.id },
        { kind: 'learn', label: '従来のレッスン', targetId: 'meeting-japanese-course-correction' },
        { kind: 'practice', label: '従来の練習', targetId: 'course-correction' },
        { kind: 'read', label: '見つからない記事', targetId: 'reading-missing' },
      ],
    }
    renderWithAppProviders(routeSet([toReadingCatalogEntry(item)], undefined, [item]), { initialEntries: [`/read/${item.slug}`] })
    expect(screen.getByRole('link', { name: '関連記事' })).toHaveAttribute('href', `/read/${sampleReadingItem.slug}`)
    expect(screen.getByRole('link', { name: '従来のレッスン' })).toHaveAttribute('href', '/learn/meeting-japanese-course-correction')
    expect(screen.getByRole('link', { name: '従来の練習' })).toHaveAttribute('href', '/practice/course-correction')
    expect(screen.queryByRole('link', { name: '見つからない記事' })).not.toBeInTheDocument()
  })

  it('omits a Workplace link to a Reading content ID while resolving a read link to the same ID', () => {
    const item: ReadingRuntimeItem = {
      ...sampleReadingItem,
      relatedLinks: [
        { kind: 'workplace-learn', label: '別の種類の教材', targetId: sampleReadingItem.id },
        { kind: 'read', label: '関連記事', targetId: sampleReadingItem.id },
      ],
    }
    renderWithAppProviders(routeSet([toReadingCatalogEntry(item)], undefined, [item]), { initialEntries: [`/read/${item.slug}`] })
    expect(screen.queryByRole('link', { name: '別の種類の教材' })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: '関連記事' })).toHaveAttribute('href', `/read/${sampleReadingItem.slug}`)
  })

  it('renders Japanese core and keeps a present support overlay out of V1', () => {
    const item: ReadingRuntimeItem = {
      ...sampleReadingItem,
      supportOverlays: {
        byLocale: {
          'zh-TW': {
            explanation: 'V1 不能顯示這段補充。',
            businessContext: 'V1 不能顯示這段背景。',
            vocabulary: [{ term: '問い合わせ', meaning: '測試用詞義', note: '測試用註記' }],
            logicAnalysis: [{ label: '補充標題', explanation: 'V1 不能顯示這段邏輯說明。' }],
            commentary: 'V1 不能顯示這段補充評論。',
          },
        },
      },
    }
    renderWithAppProviders(routeSet([toReadingCatalogEntry(item)], undefined, [item]), { initialEntries: [`/read/${item.slug}`] })

    expect(screen.getByText(item.explanationJa)).toHaveAttribute('lang', 'ja')
    expect(screen.getByText(item.businessContextJa)).toHaveAttribute('lang', 'ja')
    expect(screen.queryByText(/V1 不能顯示|測試用詞義|測試用註記/)).not.toBeInTheDocument()
  })

  it('fails closed for a Chinese-only legacy item injected into the free runtime path', () => {
    const legacy: Record<string, unknown> = {
      ...sampleReadingItem,
      schemaVersion: 1,
      explanationZhTW: '不得顯示的舊版中文解說。',
      businessContextZhTW: '不得顯示的舊版中文背景。',
    }
    Reflect.deleteProperty(legacy, 'explanationJa')
    Reflect.deleteProperty(legacy, 'businessContextJa')
    const injected = legacy as unknown as ReadingRuntimeItem
    renderWithAppProviders(routeSet([toReadingCatalogEntry(sampleReadingItem)], undefined, [injected]), { initialEntries: [`/read/${injected.slug as string}`] })

    expect(screen.getByRole('status')).toBeInTheDocument()
    expect(screen.queryByText('不得顯示的舊版中文解說。')).not.toBeInTheDocument()
    expect(screen.queryByRole('article')).not.toBeInTheDocument()
  })

  it.each([
    ['free', undefined],
    ['free', 'https://example.com/source'],
    ['plus', undefined],
    ['plus', 'https://example.com/source'],
  ] as const)('marks the authored %s citation independently of Japanese UI with URL %s', (access, url) => {
    const item: ReadingRuntimeItem = { ...sampleReadingItem, access, source: { ...sampleReadingItem.source, url } }
    const entry = toReadingCatalogEntry(item, access === 'plus' ? { contentId: item.id, revision } : undefined)
    renderWithAppProviders(routeSet([entry], undefined, [item]), { initialEntries: [`/read/${item.slug}`] })
    expect(screen.getByText(item.source.label)).toHaveAttribute('lang', 'ja')
    if (url) expect(screen.getByRole('link', { name: item.source.label })).toHaveAttribute('href', url)
  })

  it('keeps authored Japanese core paragraphs distinct from dormant support', () => {
    const multilineItem: ReadingRuntimeItem = {
      ...sampleReadingItem,
      id: 'reading-sample-paragraphs',
      slug: 'sample-paragraphs',
      japaneseMaterial: { kind: 'original', text: '第一段。\n\n第二段。\n文中の改行。' },
      explanationJa: '第一段の解説。\n\n第二段の解説。',
      businessContextJa: '第一段の背景。\n\n第二段の背景。',
      davidCommentaryJa: '第一段の見方。\n\n第二段の見方。',
      supportOverlays: {
        byLocale: {
          'zh-TW': {
            explanation: '補充解說。',
            businessContext: '補充背景。',
            commentary: '補充觀點。',
          },
        },
      },
    }
    const { container } = renderWithAppProviders(
      routeSet([toReadingCatalogEntry(multilineItem)], undefined, [multilineItem]),
      { initialEntries: ['/read/sample-paragraphs'] },
    )
    expect([...container.querySelectorAll('.reading-material p')].map((node) => node.textContent))
      .toEqual(['第一段。', '第二段。\n文中の改行。'])
    expect([...container.querySelectorAll('[aria-labelledby="reading-explanation-title"] p')].map((node) => node.textContent))
      .toEqual(['第一段の解説。', '第二段の解説。'])
    expect([...container.querySelectorAll('.reading-context p')].map((node) => node.textContent))
      .toEqual(['第一段の背景。', '第二段の背景。'])
    expect([...container.querySelectorAll('.reading-commentary p')].map((node) => node.textContent))
      .toEqual(['第一段の見方。', '第二段の見方。'])
    expect([...container.querySelectorAll('[aria-labelledby="reading-explanation-title"] p, .reading-context p, .reading-commentary p')]
      .every((node) => node.getAttribute('lang') === 'ja')).toBe(true)
    expect(container.querySelector('.reading-article__body')?.textContent).not.toContain('補充')
  })

  it('uses the shared 404 presentation for an unknown article slug', () => {
    renderWithAppProviders(routeSet(), { initialEntries: ['/read/not-real'] })
    expect(screen.getByRole('heading', { name: 'ページが見つかりません' })).toBeInTheDocument()
  })

  it('does not request Plus content while signed out or a non-member', async () => {
    const load = vi.fn(async () => ({ kind: 'unavailable' as const }))
    const signedOut = renderWithAppProviders(routeSet(plusCatalog, load), { initialEntries: ['/read/synthetic-plus'] })
    expect(await screen.findByText('ログインして会員状態を確認')).toBeInTheDocument()
    expect(load).not.toHaveBeenCalled()
    signedOut.unmount()

    renderWithAppProviders(routeSet(plusCatalog, load), {
      session: { id: 'member-free', email: 'reader@example.com' },
      membershipAccessRepository: membership('non-member'),
      initialEntries: ['/read/synthetic-plus'],
    })
    expect(await screen.findByText('現在は無料でご利用中です')).toBeInTheDocument()
    expect(load).not.toHaveBeenCalled()
  })

  it('does not request Plus content while membership status is unavailable', async () => {
    const load = vi.fn(async () => ({ kind: 'unavailable' as const }))
    renderWithAppProviders(routeSet(plusCatalog, load), {
      session: { id: 'member-unknown', email: 'reader@example.com' },
      membershipAccessRepository: membership('unavailable'),
      initialEntries: ['/read/synthetic-plus'],
    })
    expect(await screen.findByText('会員状態を確認できません')).toBeInTheDocument()
    expect(load).not.toHaveBeenCalled()
  })

  it('requests the referenced Plus item only for an active member and renders a validated response', async () => {
    const load = vi.fn(async () => ({ kind: 'ok' as const, item: plusItem }))
    renderWithAppProviders(routeSet(plusCatalog, load), {
      session: { id: 'member-plus', email: 'reader@example.com' },
      membershipAccessRepository: membership('active'),
      initialEntries: ['/read/synthetic-plus'],
    })
    await waitFor(() => expect(load).toHaveBeenCalledTimes(1))
    expect(await screen.findByRole('heading', { name: plusItem.title })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: plusItem.title })).toHaveAttribute('lang', 'ja')
    expect(load).toHaveBeenCalledWith(plusEntry, expect.any(Function), 'member-plus', expect.any(AbortSignal))
  })

  it('fails closed when an injected Plus loader returns a legacy Chinese-only item', async () => {
    const legacy: Record<string, unknown> = {
      ...plusItem,
      schemaVersion: 1,
      explanationZhTW: '不得顯示的舊版 Plus 解說。',
      businessContextZhTW: '不得顯示的舊版 Plus 背景。',
    }
    Reflect.deleteProperty(legacy, 'explanationJa')
    Reflect.deleteProperty(legacy, 'businessContextJa')
    const injected = legacy as unknown as ReadingRuntimeItem
    const load = vi.fn(async () => ({ kind: 'ok' as const, item: injected }))
    renderWithAppProviders(routeSet(plusCatalog, load), {
      session: { id: 'member-plus', email: 'reader@example.com' },
      membershipAccessRepository: membership('active'),
      initialEntries: ['/read/synthetic-plus'],
    })

    expect(await screen.findByText('記事を読み込めませんでした。時間をおいて再度お試しください。')).toBeInTheDocument()
    expect(screen.queryByText('不得顯示的舊版 Plus 解說。')).not.toBeInTheDocument()
    expect(sourceText()).toBeNull()
  })

  it('keeps Plus body unavailable when fetch fails', async () => {
    const load = vi.fn(async () => ({ kind: 'unavailable' as const }))
    renderWithAppProviders(routeSet(plusCatalog, load), {
      session: { id: 'member-plus', email: 'reader@example.com' },
      membershipAccessRepository: membership('active'),
      initialEntries: ['/read/synthetic-plus'],
    })
    expect(await screen.findByText('記事を読み込めませんでした。時間をおいて再度お試しください。')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: plusItem.title })).toBeInTheDocument()
    expect(sourceText()).toBeNull()
  })

  it('aborts and ignores a late Plus response after the route changes', async () => {
    let resolveFirst: ((value: { kind: 'ok'; item: ReadingRuntimeItem }) => void) | undefined
    let firstSignal: AbortSignal | undefined
    const load = vi.fn((entry: ReadingCatalogEntry, _getToken: () => Promise<string | null>, _userId: string, signal?: AbortSignal) => {
      if (entry.slug === 'synthetic-plus') {
        firstSignal = signal
        return new Promise<{ kind: 'ok'; item: ReadingRuntimeItem }>((resolve) => { resolveFirst = resolve })
      }
      return Promise.resolve({ kind: 'ok' as const, item: { ...plusItem, id: 'reading-plus-other', slug: 'other-plus', title: 'Other private article' } })
    })
    renderWithAppProviders(
      <>
        <Link to="/read/other-plus">Change article</Link>
        {routeSet([plusEntry, { ...plusEntry, id: 'reading-plus-other', slug: 'other-plus', releaseReference: { contentId: 'reading-plus-other', revision } }], load)}
      </>,
      {
        session: { id: 'member-plus', email: 'reader@example.com' },
        membershipAccessRepository: membership('active'),
        initialEntries: ['/read/synthetic-plus'],
      },
    )
    await waitFor(() => expect(load).toHaveBeenCalledTimes(1))
    fireEvent.click(screen.getByRole('link', { name: 'Change article' }))
    await waitFor(() => expect(load).toHaveBeenCalledTimes(2))
    expect(firstSignal?.aborted).toBe(true)
    resolveFirst?.({ kind: 'ok', item: plusItem })
    await waitFor(() => expect(screen.getByRole('heading', { name: 'Other private article' })).toBeInTheDocument())
    expect(screen.queryByRole('heading', { name: plusItem.title })).not.toBeInTheDocument()
  })

  it('clears a loaded Plus body as soon as the signed-in account changes', async () => {
    const load = vi.fn(async (_entry: ReadingCatalogEntry, _token: () => Promise<string | null>, _userId: string, signal?: AbortSignal) => {
      if (load.mock.calls.length === 1) return { kind: 'ok' as const, item: plusItem }
      return new Promise<{ kind: 'ok'; item: ReadingRuntimeItem }>((_resolve, reject) => {
        signal?.addEventListener('abort', () => reject(new Error('aborted')), { once: true })
      })
    })
    const renderResult = renderWithAppProviders(routeSet(plusCatalog, load), {
      session: { id: 'member-first', email: 'reader@example.com' },
      membershipAccessRepository: membership('active'),
      initialEntries: ['/read/synthetic-plus'],
    })
    await waitFor(() => expect(sourceText()).toBe(plusItem.japaneseMaterial.text))
    renderResult.authClient.emitAuthStateChange({ id: 'member-second', email: 'reader@example.com' })
    await waitFor(() => expect(load).toHaveBeenCalledTimes(2))
    expect(sourceText()).toBeNull()
  })

  it('clears a loaded Plus body immediately when the user signs out', async () => {
    const load = vi.fn(async () => ({ kind: 'ok' as const, item: plusItem }))
    const renderResult = renderWithAppProviders(routeSet(plusCatalog, load), {
      session: { id: 'member-plus', email: 'reader@example.com' },
      membershipAccessRepository: membership('active'),
      initialEntries: ['/read/synthetic-plus'],
    })
    await waitFor(() => expect(sourceText()).toBe(plusItem.japaneseMaterial.text))
    renderResult.authClient.emitAuthStateChange(null)
    await waitFor(() => expect(sourceText()).toBeNull())
    expect(screen.getByText('ログインして会員状態を確認')).toBeInTheDocument()
  })

  it('does not reuse a prior Plus body when the same user signs back in', async () => {
    const load = vi.fn(async (_entry: ReadingCatalogEntry, _token: () => Promise<string | null>, _userId: string, signal?: AbortSignal) => {
      if (load.mock.calls.length === 1) return { kind: 'ok' as const, item: plusItem }
      return new Promise<{ kind: 'ok'; item: ReadingRuntimeItem }>((_resolve, reject) => {
        signal?.addEventListener('abort', () => reject(new Error('aborted')), { once: true })
      })
    })
    const renderResult = renderWithAppProviders(routeSet(plusCatalog, load), {
      session: { id: 'member-plus', email: 'reader@example.com' },
      membershipAccessRepository: membership('active'),
      initialEntries: ['/read/synthetic-plus'],
    })
    await waitFor(() => expect(sourceText()).toBe(plusItem.japaneseMaterial.text))
    renderResult.authClient.emitAuthStateChange(null)
    expect(await screen.findByText('ログインして会員状態を確認')).toBeInTheDocument()
    renderResult.authClient.emitAuthStateChange({ id: 'member-plus', email: 'reader@example.com' })
    await waitFor(() => expect(load).toHaveBeenCalledTimes(2))
    expect(screen.getByRole('heading', { name: plusItem.title })).toBeInTheDocument()
    expect(sourceText()).toBeNull()
  })

  it('saves, reports saved, and removes the original free sample for an active member', async () => {
    let stored: { itemId: string; revision: string | null; savedAt: string } | null = null
    const loadSave = vi.fn(async () => ({ kind: 'ok' as const, save: stored }))
    const writeSave = vi.fn(async (savedItemId: string, savedRevision: string | null) => {
      stored = { itemId: savedItemId, revision: savedRevision, savedAt: '2026-09-20T12:00:00.000Z' }
      return { kind: 'ok' as const }
    })
    const deleteSave = vi.fn(async () => { stored = null; return { kind: 'ok' as const } })
    renderWithAppProviders(routeSet(readingCatalog, undefined, undefined, loadSave, writeSave, deleteSave), {
      session: { id: 'member-save', email: 'reader@example.com' },
      membershipAccessRepository: membership('active'),
      initialEntries: ['/read/sample-internal-proposal'],
    })
    expect(await screen.findByRole('button', { name: 'この記事を保存' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'この記事を保存' }))
    expect(await screen.findByText('この記事を保存しました。')).toBeInTheDocument()
    expect(writeSave).toHaveBeenCalledWith(sampleReadingItem.id, null, expect.any(Function), 'member-save')
    fireEvent.click(screen.getByRole('button', { name: '保存を解除' }))
    await waitFor(() => expect(loadSave).toHaveBeenCalledTimes(3))
    expect(screen.getByText('この記事を保存できます。')).toBeInTheDocument()
    expect(deleteSave).toHaveBeenCalledWith(sampleReadingItem.id, expect.any(Function), 'member-save')
  })

  it('keeps a stale saved Plus revision discoverable and removable without offering it as current', async () => {
    const staleSave = { itemId: plusItem.id, revision: 'a'.repeat(64), savedAt: '2026-09-01T00:00:00.000Z' }
    const loadSave = vi.fn(async () => ({ kind: 'ok' as const, save: staleSave }))
    const writeSave = vi.fn(async () => ({ kind: 'ok' as const }))
    const deleteSave = vi.fn(async () => ({ kind: 'ok' as const }))
    const retiredEntry = { ...plusEntry, releaseReference: undefined }
    renderWithAppProviders(routeSet([retiredEntry], async () => ({ kind: 'unavailable' }), undefined, loadSave, writeSave, deleteSave), {
      session: { id: 'member-stale', email: 'reader@example.com' },
      membershipAccessRepository: membership('active'),
      initialEntries: ['/read/synthetic-plus'],
    })
    expect(await screen.findByText('保存した版は現在公開されていません。')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'この記事を保存' })).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: '保存を解除' }))
    await waitFor(() => expect(deleteSave).toHaveBeenCalledTimes(1))
    expect(writeSave).not.toHaveBeenCalled()
  })

  it('does not carry save state across accounts and reloads on same-user reentry', async () => {
    const loadSave = vi.fn(async (_itemId: string, _token: () => Promise<string | null>, userId: string) => ({
      kind: 'ok' as const,
      save: userId === 'member-one' ? { itemId: sampleReadingItem.id, revision: null, savedAt: '2026-09-01T00:00:00.000Z' } : null,
    }))
    const rendered = renderWithAppProviders(routeSet(readingCatalog, undefined, undefined, loadSave), {
      session: { id: 'member-one', email: 'reader@example.com' },
      membershipAccessRepository: membership('active'),
      initialEntries: ['/read/sample-internal-proposal'],
    })
    expect(await screen.findByText('この記事を保存しました。')).toBeInTheDocument()
    rendered.authClient.emitAuthStateChange({ id: 'member-two', email: 'reader@example.com' })
    expect(await screen.findByText('この記事を保存できます。')).toBeInTheDocument()
    rendered.authClient.emitAuthStateChange(null)
    expect(await screen.findByText('保存するにはログインしてください。')).toBeInTheDocument()
    rendered.authClient.emitAuthStateChange({ id: 'member-one', email: 'reader@example.com' })
    await waitFor(() => expect(loadSave).toHaveBeenCalledTimes(3))
    expect(await screen.findByText('この記事を保存しました。')).toBeInTheDocument()
  })

  it('shows lookup failure and retries the exact item lookup', async () => {
    const loadSave = vi.fn()
      .mockResolvedValueOnce({ kind: 'unavailable' as const })
      .mockResolvedValueOnce({ kind: 'ok' as const, save: null })
    renderWithAppProviders(routeSet(readingCatalog, undefined, undefined, loadSave), {
      session: { id: 'member-retry', email: 'reader@example.com' },
      membershipAccessRepository: membership('active'),
      initialEntries: ['/read/sample-internal-proposal'],
    })
    expect(await screen.findByText('保存状態を確認できません。')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: '再試行' }))
    expect(await screen.findByText('この記事を保存できます。')).toBeInTheDocument()
    expect(loadSave).toHaveBeenCalledTimes(2)
    expect(loadSave.mock.calls[0]?.[0]).toBe(sampleReadingItem.id)
    expect(loadSave.mock.calls[1]?.[0]).toBe(sampleReadingItem.id)
  })
})

describe('Business Reading discovery', () => {
  const articleTitles = () => [...document.querySelectorAll('.reading-card h3')].map((heading) => heading.textContent)
  function renderLanding(entries?: readonly ReadingCatalogEntry[]) {
    renderWithAppProviders(<ReadLandingPage catalogEntries={entries} />, { initialEntries: ['/read'] })
    return within(screen.getByRole('group', { name: '資料の種類' }))
  }

  it('shows every category with articles before any action, collapses only empty ones, and returns from an empty one', () => {
    const filters = renderLanding()
    const more = filters.getByText('その他の分類')
    const collapsed = more.closest('details')!
    expect(collapsed).not.toHaveAttribute('open')
    for (const name of ['すべて 1件', 'ビジネス文書 1件']) {
      expect(filters.getByRole('button', { name })).toBeVisible()
    }
    const collapsedButtons = within(collapsed).getAllByRole('button', { hidden: true })
    expect(collapsedButtons.map((button) => button.textContent)).toEqual([
      'ビジネスニュース 0件', '企業・IR 0件', '業界レポート 0件', '政府資料 0件',
    ])
    for (const button of collapsedButtons) expect(button).not.toBeVisible()
    fireEvent.click(more)
    expect(collapsed).toHaveAttribute('open')
    for (const button of collapsedButtons) expect(button).toBeVisible()
    expect(filters.getAllByRole('button').map((button) => button.textContent)).toEqual([
      'すべて 1件', 'ビジネス文書 1件', 'ビジネスニュース 0件', '企業・IR 0件', '業界レポート 0件', '政府資料 0件',
    ])
    fireEvent.click(filters.getByRole('button', { name: '企業・IR 0件' }))
    expect(articleTitles()).toEqual([])
    fireEvent.click(screen.getByRole('button', { name: 'すべて表示する' }))
    expect(articleTitles()).toEqual([sampleReadingItem.title])
    expect(filters.getByRole('button', { name: 'すべて 1件' })).toHaveFocus()
  })

  it('keeps an empty catalog, unpublished Plus articles and books apart', () => {
    renderLanding([])
    expect(screen.getByRole('status')).toHaveTextContent('公開中の記事はまだありません。')
    expect(screen.queryByRole('button', { name: 'すべて表示する' })).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Plus の記事' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: '書籍と長文を読む' })).toBeInTheDocument()
  })

  it('counts several articles and names title, summary, source and access on each row', () => {
    const filters = renderLanding([...readingCatalog, { ...plusEntry, category: 'company-ir' }])
    expect(filters.getByRole('button', { name: 'すべて 2件' })).toBeVisible()
    expect(filters.getByRole('button', { name: '企業・IR 1件' })).toBeVisible()
    expect(screen.queryByRole('heading', { name: 'Plus の記事' })).not.toBeInTheDocument()
    const rows = screen.getAllByRole('article')
    expect(rows).toHaveLength(2)
    for (const [index, access] of ['無料', 'Plus'].entries()) {
      const row = within(rows[index]!)
      expect(row.getByRole('heading', { name: sampleReadingItem.title })).toBeInTheDocument()
      expect(row.getByText(sampleReadingItem.summary)).toBeInTheDocument()
      expect(row.getByText(sampleReadingItem.source.label)).toHaveAttribute('lang', 'ja')
      expect(row.getByText(access)).toBeInTheDocument()
    }
  })
})

describe('Business Reading source notes', () => {
  function renderArticle(item: ReadingRuntimeItem = sampleReadingItem) {
    renderWithAppProviders(routeSet([toReadingCatalogEntry(item)], undefined, [item]), { initialEntries: [`/read/${item.slug}`] })
  }
  const triggers = () => [...document.querySelectorAll('.reading-material .note-trigger')]

  it('numbers exact vocabulary matches in the source and in the word list', () => {
    renderArticle()
    expect(triggers().map((trigger) => trigger.getAttribute('aria-label')))
      .toEqual(['問い合わせ（注1）', '担当部署（注2）', '安定させる（注3）'])
    expect(triggers().map((trigger) => trigger.textContent)).toEqual(['問い合わせ①', '担当部署②', '安定させる③'])
    expect(screen.getAllByRole('img', { name: /^注\d$/ }).map((note) => note.textContent)).toEqual(['①', '②', '③'])
  })

  it('labels the source only with logic points it contains verbatim, and leaves the source and the analysis intact', () => {
    renderArticle()
    const labels = [...document.querySelectorAll('.reading-material .reading-material__logic li')]
    expect(labels.map((label) => label.textContent)).toEqual(['現状と課題'])
    expect(labels[0]).toHaveAttribute('lang', 'ja')
    expect(labels[0]!.closest('.reading-material__block')!.querySelector('p')!.textContent!.replace('①', '')).toContain('問い合わせへの回答に平均三日を要している。')
    expect(sourceText()).toBe(sampleReadingItem.japaneseMaterial.text)
    expect(triggers().map((trigger) => trigger.textContent)).toEqual(['問い合わせ①', '担当部署②', '安定させる③'])
    expect([...document.querySelectorAll('.reading-logic h3')].map((heading) => heading.textContent)).toEqual(['現状と課題', '施策と効果'])
  })

  it('shows no source label for logic text that is repeated in the source', () => {
    renderArticle({
      ...sampleReadingItem,
      japaneseMaterial: { kind: 'original', text: '回答時間を短縮する。\n\n回答時間を短縮する。' },
      vocabulary: [],
      logicAnalysis: [{ label: '効果', japaneseText: '回答時間を短縮する。', explanationJa: '同じ文が二度現れます。' }],
    })
    expect(document.querySelector('.reading-material__logic')).toBeNull()
    expect(sourceText()).toBe('回答時間を短縮する。\n\n回答時間を短縮する。')
  })

  it('leaves a term that is not in the source verbatim unmarked but still listed', () => {
    const [first, ...rest] = sampleReadingItem.vocabulary
    renderArticle({ ...sampleReadingItem, vocabulary: [{ ...first!, term: '問合せ' }, ...rest] })
    expect(triggers().map((trigger) => trigger.textContent)).toEqual(['担当部署①', '安定させる②'])
    expect(sourceText()).toBe(sampleReadingItem.japaneseMaterial.text)
    expect(screen.getByText('問合せ')).toBeInTheDocument()
  })

  it('opens a note from the keyboard-reachable trigger and returns focus on Escape and close', () => {
    renderArticle()
    const trigger = screen.getByRole('button', { name: '担当部署（注2）' })
    expect(trigger).toHaveAttribute('aria-haspopup', 'dialog')
    trigger.focus()
    fireEvent.click(trigger)
    const dialog = screen.getByRole('dialog', { name: '担当部署（注2）' })
    const word = sampleReadingItem.vocabulary[1]!
    expect(dialog).toContainElement(document.activeElement as HTMLElement)
    expect(within(dialog).getByText(word.meaningJa)).toBeInTheDocument()
    expect(within(dialog).getByText(word.noteJa!)).toBeInTheDocument()
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(trigger).toHaveFocus()

    fireEvent.click(trigger)
    fireEvent.click(screen.getByRole('button', { name: '閉じる' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(trigger).toHaveFocus()
  })
})
