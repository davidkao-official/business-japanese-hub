import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getStrings, SUPPORTED_LOCALES } from '../i18n/strings'
import type {
  PlusMembershipAccessRepository,
  PlusSubscriptionProjection,
} from '../lib/membership/access'
import { renderWithAppProviders } from '../test/appProviders'
import { PlusPage } from './PlusPage'

const { fetchPlusCheckoutOpenMock, cancelPlusMembershipMock, startPlusCheckoutMock, fetchLaunchNoticeMock, setLaunchNoticeMock, trackFunnelStepMock } = vi.hoisted(() => ({
  fetchLaunchNoticeMock: vi.fn(),
  setLaunchNoticeMock: vi.fn(),
  trackFunnelStepMock: vi.fn(),
  fetchPlusCheckoutOpenMock: vi.fn(),
  startPlusCheckoutMock: vi.fn(),
  cancelPlusMembershipMock: vi.fn(),
}))

vi.mock('../lib/membership/checkout', () => ({
  fetchPlusCheckoutOpen: fetchPlusCheckoutOpenMock,
  startPlusCheckout: startPlusCheckoutMock,
  submitHostedCheckout: vi.fn(),
}))

vi.mock('../lib/membership/cancel', () => ({
  cancelPlusMembership: cancelPlusMembershipMock,
}))

vi.mock('../lib/membership/launchNotice', () => ({
  fetchLaunchNotice: fetchLaunchNoticeMock,
  setLaunchNotice: setLaunchNoticeMock,
}))

vi.mock('../lib/analytics/funnel', () => ({ trackFunnelStep: trackFunnelStepMock, useFunnelStep: vi.fn() }))

const shopCss = readFileSync(join(process.cwd(), 'src/styles/shop.css'), 'utf8')

beforeEach(() => {
  fetchPlusCheckoutOpenMock.mockReset()
  fetchPlusCheckoutOpenMock.mockResolvedValue(null)
  cancelPlusMembershipMock.mockReset()
  startPlusCheckoutMock.mockReset()
  fetchLaunchNoticeMock.mockReset().mockResolvedValue('unavailable')
  setLaunchNoticeMock.mockReset()
  trackFunnelStepMock.mockReset()
})

describe('PlusPage', () => {
  it('presents Early Access as NT$299 per month without an active NT$399 or annual offer', () => {
    renderWithAppProviders(<PlusPage />)

    const priceAmount = screen.getByText('NT$299')
    expect(priceAmount).toBeInTheDocument()
    expect(priceAmount).toHaveClass('price')
    expect(priceAmount).not.toHaveAttribute('lang')
    expect(priceAmount.closest('[lang="en"]')).toBeNull()
    expect(priceAmount.parentElement).toHaveClass('plus-price__amount')
    expect(shopCss).toMatch(/\.price\s*\{[^}]*font-variant-numeric:\s*tabular-nums/s)
    expect(screen.getByText('/ 月')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: '先行提供は準備中です' })).toBeInTheDocument()
    expect(screen.getByText(/年額プランは現在お申し込みいただけません/)).toBeInTheDocument()
    expect(document.body.textContent).not.toMatch(/NT\$399|NT\$3,990/)
    expect(screen.queryByRole('button', { name: /購入|支払い/ })).not.toBeInTheDocument()

    for (const locale of SUPPORTED_LOCALES) {
      const plus = getStrings(locale).plus
      expect(plus.priceAmount).toBe('NT$299')
      expect(JSON.stringify(plus)).not.toMatch(/NT\$399|NT\$3,990/)
    }
  })

  it('leads with the approved promise, the free SPI entry, and the four questions', async () => {
    renderWithAppProviders(<PlusPage />)

    expect(screen.getByRole('heading', { level: 1, name: '教材が増えるだけではない。あなたが何をしてきたかを覚えている。' })).toBeInTheDocument()
    const free = screen.getByRole('link', { name: 'まず無料の SPI を解く' })
    expect(free).toHaveAttribute('href', '/practice/web-test/spi')
    expect(free).toHaveClass('btn--primary')
    expect(screen.getByText('準備中・現在お支払いはできません')).toBeInTheDocument()
    expect(screen.getByText(/この画面ではまだ Plus のお支払いを開始できません/)).toBeInTheDocument()
    for (const { question } of getStrings('ja').plus.questions) {
      expect(screen.getByText(question)).toBeInTheDocument()
    }
    expect(await screen.findByText('ログインして会員状態を確認')).toBeInTheDocument()
  })

  it('states availability from the server gate and leaves the checkout as the only primary action', async () => {
    fetchPlusCheckoutOpenMock.mockResolvedValue('test-consent-1')
    renderWithAppProviders(<PlusPage />, {
      session: { id: 'u-1', email: 'reader@example.com' },
      membershipAccessRepository: { getAccess: vi.fn(async () => ({ access: 'non-member' as const, subscription: undefined })) },
    })

    expect(await screen.findByRole('heading', { level: 2, name: 'お申し込みを受け付けています' })).toBeInTheDocument()
    expect(screen.queryByText(/準備中・現在お支払いはできません|先行提供は準備中です/)).not.toBeInTheDocument()
    await screen.findByRole('button', { name: 'Plus に申し込む' })
    expect(document.querySelectorAll('.btn--primary')).toHaveLength(1)
    // The membership panel states only the membership fact, never availability.
    const membership = document.querySelector('[data-access-state="non-member"]') as HTMLElement
    expect(membership).toHaveTextContent('このアカウントに有効な Plus 会員資格は確認できません。')
    expect(document.querySelector('.plus-page')).not.toHaveTextContent('お支払いを開始できません')
  })

  it('shows a bounded signed-out preview of the current Plus learning surfaces', async () => {
    renderWithAppProviders(<PlusPage />)

    expect(screen.getByText('Plus の提供予定内容')).toBeInTheDocument()
    expect(screen.getAllByText(/会員向け教材は準備中です/).length).toBeGreaterThan(0)
    expect(screen.getAllByText(/公開中なのは架空のオリジナル教材サンプル/).length).toBeGreaterThan(0)
    expect(screen.getAllByText('練習').length).toBeGreaterThan(0)
    expect(screen.getAllByText('読む').length).toBeGreaterThan(0)
    expect(screen.getAllByText('学習記録').length).toBeGreaterThan(0)
    expect(await screen.findByText('ログインして会員状態を確認')).toBeInTheDocument()
    expect(screen.queryByText('Unlocked Plus content')).not.toBeInTheDocument()
  })

  it('shows the checkout sign-in prompt only when the server reports checkout open', async () => {
    fetchPlusCheckoutOpenMock.mockResolvedValue('test-consent-1')
    renderWithAppProviders(<PlusPage />)

    expect(await screen.findByText('お申し込みにはログインが必要です。')).toBeInTheDocument()
  })

  it('keeps the CTA disabled until the recurring-billing consent is checked', async () => {
    fetchPlusCheckoutOpenMock.mockResolvedValue('test-consent-1')
    const membershipAccessRepository: PlusMembershipAccessRepository = {
      getAccess: vi.fn(async () => ({ access: 'non-member' as const, subscription: undefined })),
    }
    renderWithAppProviders(<PlusPage />, {
      session: { id: 'u-1', email: 'reader@example.com' },
      membershipAccessRepository,
    })

    const cta = await screen.findByRole('button', { name: 'Plus に申し込む' })
    expect(cta).toBeDisabled()
  })

  it('places the cancel-first checkout error next to the lapsed subscription cancel panel', async () => {
    fetchPlusCheckoutOpenMock.mockResolvedValue('test-consent-1')
    startPlusCheckoutMock.mockResolvedValue({ kind: 'subscription-open' })
    renderWithAppProviders(<PlusPage />, {
      session: { id: 'u-1', email: 'reader@example.com' },
      membershipAccessRepository: { getAccess: vi.fn(async () => ({
        access: 'non-member' as const,
        subscription: { status: 'active' as const, accessUntil: '2026-10-01T00:00:00.000Z' },
      })) },
    })
    const cta = await screen.findByRole('button', { name: 'Plus に申し込む' })
    fireEvent.click(screen.getByRole('checkbox'))
    fireEvent.click(cta)
    expect(await screen.findByRole('alert')).toHaveTextContent(getStrings('ja').plus.checkout.subscriptionOpen)
    expect(screen.getByRole('button', { name: '解約する' })).toBeInTheDocument()
  })

  it('shows the payment re-check state after returning from ECPay', async () => {
    fetchPlusCheckoutOpenMock.mockResolvedValue('test-consent-1')
    renderWithAppProviders(<PlusPage />, {
      session: { id: 'u-1', email: 'reader@example.com' },
      membershipAccessRepository: { getAccess: vi.fn(async () => ({ access: 'non-member' as const, subscription: undefined })) },
      initialEntries: ['/plus?checkout=returned'],
    })

    expect(await screen.findByText('お支払い結果を確認しています')).toBeInTheDocument()
  })

  it('lets an active member cancel after an explicit confirmation', async () => {
    const accessUntil = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()
    cancelPlusMembershipMock.mockResolvedValue({
      kind: 'canceled',
      accessUntil,
    })
    renderWithAppProviders(<PlusPage />, {
      session: { id: 'u-1', email: 'reader@example.com' },
      membershipAccessRepository: { getAccess: vi.fn(async () => ({ access: 'active' as const, subscription: undefined })) },
    })

    fireEvent.click(await screen.findByRole('button', { name: '解約する' }))
    expect(screen.getByText('解約しますか？次回以降の課金は行われません。')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: '解約を確定する' }))

    expect(
      await screen.findByText(/解約しました。.*まで Plus を利用できます。/),
    ).toBeInTheDocument()
    expect(cancelPlusMembershipMock).toHaveBeenCalledTimes(1)
  })

  it('does not offer cancellation to non-members', async () => {
    const membershipAccessRepository: PlusMembershipAccessRepository = {
      getAccess: vi.fn(async () => ({ access: 'non-member' as const, subscription: undefined })),
    }
    renderWithAppProviders(<PlusPage />, {
      session: { id: 'u-1', email: 'reader@example.com' },
      membershipAccessRepository,
    })

    await waitFor(() => expect(membershipAccessRepository.getAccess).toHaveBeenCalled())
    expect(screen.queryByRole('button', { name: '解約する' })).not.toBeInTheDocument()
  })

  it('shows the period end after a reload when the subscription is already cancelled', async () => {
    renderWithAppProviders(<PlusPage />, {
      session: { id: 'u-1', email: 'reader@example.com' },
      membershipAccessRepository: membershipRepository('active', {
        status: 'canceled',
        accessUntil: '2099-12-01T00:00:00.000Z',
      }),
    })

    expect(
      await screen.findByText(/解約しました。.*まで Plus を利用できます。/),
    ).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: '解約する' })).not.toBeInTheDocument()
  })

  it('does not promise remaining access to a non-member whose order is cancelled', async () => {
    const membershipAccessRepository = membershipRepository('non-member', {
      status: 'canceled',
      accessUntil: '2099-12-01T00:00:00.000Z',
    })
    renderWithAppProviders(<PlusPage />, {
      session: { id: 'u-1', email: 'reader@example.com' },
      membershipAccessRepository,
    })

    await waitFor(() => expect(membershipAccessRepository.getAccess).toHaveBeenCalled())
    expect(screen.queryByText(getStrings('ja').plus.cancel.body)).not.toBeInTheDocument()
  })

  it('renders nothing for a cancelled subscription whose paid period has ended', async () => {
    const membershipAccessRepository = membershipRepository('non-member', {
      status: 'canceled',
      accessUntil: '2020-01-01T00:00:00.000Z',
    })
    renderWithAppProviders(<PlusPage />, {
      session: { id: 'u-1', email: 'reader@example.com' },
      membershipAccessRepository,
    })

    await waitFor(() => expect(membershipAccessRepository.getAccess).toHaveBeenCalled())
    expect(screen.queryByText(getStrings('ja').plus.cancel.body)).not.toBeInTheDocument()
  })

  it('lets a lapsed non-member stop the retries with a lapsed note above the button', async () => {
    renderWithAppProviders(<PlusPage />, {
      session: { id: 'u-1', email: 'reader@example.com' },
      membershipAccessRepository: membershipRepository('non-member', {
        status: 'active',
        accessUntil: '2099-12-01T00:00:00.000Z',
      }),
    })

    expect(
      await screen.findByText(getStrings('ja').plus.cancel.lapsedNote),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '解約する' })).toBeInTheDocument()
  })

  it('offers cancellation for a cancel_requested subscription', async () => {
    renderWithAppProviders(<PlusPage />, {
      session: { id: 'u-1', email: 'reader@example.com' },
      membershipAccessRepository: membershipRepository('active', {
        status: 'cancel_requested',
        accessUntil: '2099-12-01T00:00:00.000Z',
      }),
    })

    expect(await screen.findByRole('button', { name: '解約する' })).toBeInTheDocument()
    expect(screen.queryByText(getStrings('ja').plus.cancel.lapsedNote)).not.toBeInTheDocument()
  })

  it('renders nothing when the server confirms no subscription', async () => {
    const membershipAccessRepository = membershipRepository('active', null)
    renderWithAppProviders(<PlusPage />, {
      session: { id: 'u-1', email: 'reader@example.com' },
      membershipAccessRepository,
    })

    await waitFor(() => expect(membershipAccessRepository.getAccess).toHaveBeenCalled())
    expect(screen.queryByText(getStrings('ja').plus.cancel.body)).not.toBeInTheDocument()
  })

  it('keeps cancellation reachable for a lapsed subscriber while the read is unavailable', async () => {
    cancelPlusMembershipMock.mockResolvedValue({ kind: 'canceled', accessUntil: null })
    renderWithAppProviders(<PlusPage />, {
      session: { id: 'u-1', email: 'reader@example.com' },
      membershipAccessRepository: membershipRepository('non-member', 'unavailable'),
      initialEntries: ['/plus'],
    })

    const cancel = getStrings('ja').plus.cancel
    expect(await screen.findByText(cancel.statusUnavailable)).toBeInTheDocument()
    expect(screen.getByText(cancel.statusUnavailable).closest('[role="status"]')).toHaveClass('plus-cancel__notice')
    expect(screen.getByRole('button', { name: cancel.retry })).toBeInTheDocument()
    expect(screen.queryByText(cancel.lapsedNote)).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: cancel.cta }))
    fireEvent.click(screen.getByRole('button', { name: cancel.confirmCta }))
    expect(await screen.findByText(cancel.done)).toBeInTheDocument()
  })

  it('retries the subscription read and returns to the successful empty state', async () => {
    const getAccess = vi.fn()
      .mockResolvedValueOnce({ access: 'non-member', subscription: 'unavailable' })
      .mockResolvedValueOnce({ access: 'non-member', subscription: null })
    renderWithAppProviders(<PlusPage />, {
      session: { id: 'u-1', email: 'reader@example.com' },
      membershipAccessRepository: { getAccess },
    })

    const cancel = getStrings('ja').plus.cancel
    fireEvent.click(await screen.findByRole('button', { name: cancel.retry }))
    await waitFor(() => expect(getAccess).toHaveBeenCalledTimes(2))
    await waitFor(() => expect(screen.queryByText(cancel.statusUnavailable)).not.toBeInTheDocument())
    expect(screen.queryByRole('button', { name: cancel.cta })).not.toBeInTheDocument()
  })

  it('uses the existing no-subscription handling after a never-subscribed user cancels through an unavailable read', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(new Response(
      JSON.stringify({ error: 'no active subscription' }), { status: 404 },
    ))
    vi.stubEnv('VITE_EDGE_FUNCTIONS_BASE_URL', 'https://edge.test/functions/v1')
    cancelPlusMembershipMock.mockImplementation(async (getAccessToken) => {
      const actual = await vi.importActual<typeof import('../lib/membership/cancel')>('../lib/membership/cancel')
      return actual.cancelPlusMembership(getAccessToken, fetchImpl)
    })
    try {
      renderWithAppProviders(<PlusPage />, {
        session: { id: 'u-1', email: 'reader@example.com' },
        membershipAccessRepository: membershipRepository('non-member', 'unavailable'),
      })

      const cancel = getStrings('ja').plus.cancel
      fireEvent.click(await screen.findByRole('button', { name: cancel.cta }))
      fireEvent.click(screen.getByRole('button', { name: cancel.confirmCta }))
      expect(await screen.findByText(cancel.noSubscription)).toBeInTheDocument()
      expect(fetchImpl).toHaveBeenCalledWith('https://edge.test/functions/v1/plus-cancel', expect.objectContaining({ method: 'POST' }))
      expect(screen.queryByRole('button', { name: cancel.cta })).not.toBeInTheDocument()
    } finally {
      vi.unstubAllEnvs()
    }
  })

  it('shows the plain cancellation result for a lapsed non-member', async () => {
    cancelPlusMembershipMock.mockResolvedValue({
      kind: 'canceled',
      accessUntil: '2020-01-01T00:00:00.000Z',
    })
    renderWithAppProviders(<PlusPage />, {
      session: { id: 'u-1', email: 'reader@example.com' },
      membershipAccessRepository: membershipRepository('non-member', {
        status: 'active',
        accessUntil: '2099-12-01T00:00:00.000Z',
      }),
    })

    fireEvent.click(await screen.findByRole('button', { name: '解約する' }))
    fireEvent.click(screen.getByRole('button', { name: '解約を確定する' }))

    expect(await screen.findByText('解約しました。')).toBeInTheDocument()
    expect(screen.queryByText(/まで Plus を利用できます/)).not.toBeInTheDocument()
  })
})

describe('Plus launch notice', () => {
  const notice = getStrings('ja').plus.launchNotice
  const nonMember = {
    session: { id: 'u-1', email: 'reader@example.com' },
    membershipAccessRepository: membershipRepository('non-member', null),
  }

  it('stays hidden where the server does not offer it', async () => {
    renderWithAppProviders(<PlusPage />)
    await waitFor(() => expect(fetchLaunchNoticeMock).toHaveBeenCalledWith(undefined))
    expect(screen.queryByRole('heading', { name: notice.title })).not.toBeInTheDocument()
  })

  it('asks a visitor to sign in and moves the focus to the form', async () => {
    fetchLaunchNoticeMock.mockResolvedValue('not-registered')
    renderWithAppProviders(<PlusPage />)
    fireEvent.click(await screen.findByRole('button', { name: notice.signIn }))
    const panel = screen.getByRole('heading', { name: notice.title }).parentElement!
    expect(within(panel).getByRole('textbox', { name: getStrings('ja').auth.email })).toHaveFocus()
    expect(setLaunchNoticeMock).not.toHaveBeenCalled()
  })

  it('records and withdraws the request only as the server confirms it', async () => {
    fetchLaunchNoticeMock.mockResolvedValue('not-registered')
    renderWithAppProviders(<PlusPage />, nonMember)

    setLaunchNoticeMock.mockResolvedValueOnce('unavailable')
    fireEvent.click(await screen.findByRole('button', { name: notice.register }))
    expect(await screen.findByRole('alert')).toHaveTextContent(notice.failed)
    expect(screen.queryByText(notice.registered)).not.toBeInTheDocument()
    expect(trackFunnelStepMock).not.toHaveBeenCalled()

    setLaunchNoticeMock.mockResolvedValueOnce('registered')
    fireEvent.click(screen.getByRole('button', { name: notice.register }))
    expect(await screen.findByText(notice.registered)).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(trackFunnelStepMock).toHaveBeenCalledWith('plus_launch_notice_registered')

    setLaunchNoticeMock.mockResolvedValueOnce('not-registered')
    fireEvent.click(await screen.findByRole('button', { name: notice.withdraw }))
    expect(await screen.findByRole('button', { name: notice.register })).toBeInTheDocument()
    expect(setLaunchNoticeMock.mock.calls.map(([value]) => value)).toEqual([true, true, false])
  })

  it('gives way to the checkout and to an existing membership', async () => {
    fetchLaunchNoticeMock.mockResolvedValue('not-registered')
    fetchPlusCheckoutOpenMock.mockResolvedValue('test-consent-1')
    const { unmount } = renderWithAppProviders(<PlusPage />, nonMember)
    await screen.findByRole('button', { name: 'Plus に申し込む' })
    expect(screen.queryByRole('heading', { name: notice.title })).not.toBeInTheDocument()
    unmount()

    fetchPlusCheckoutOpenMock.mockResolvedValue(null)
    renderWithAppProviders(<PlusPage />, { ...nonMember, membershipAccessRepository: membershipRepository('active', null) })
    await waitFor(() => expect(document.querySelector('[data-access-state="active-member"]')).not.toBeNull())
    expect(screen.queryByRole('heading', { name: notice.title })).not.toBeInTheDocument()
  })
})

function membershipRepository(
  access: 'active' | 'non-member' | 'unavailable',
  subscription: PlusSubscriptionProjection,
): PlusMembershipAccessRepository {
  return { getAccess: vi.fn(async () => ({ access, subscription })) }
}
