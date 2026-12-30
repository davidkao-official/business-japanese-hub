import { act, fireEvent, screen, within, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { Link, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { renderWithAppProviders } from '../test/appProviders'
import { Header } from './Header'
import { Footer } from './Footer'
import { Layout } from './Layout'

function BackButton() {
  const navigate = useNavigate()
  return <button onClick={() => navigate(-1)}>Go back</button>
}

function CurrentPath() {
  const location = useLocation()
  return <output>{location.pathname}</output>
}

function BrowserHistoryControls() {
  const navigate = useNavigate()
  return (
    <div>
      <button type="button" onClick={() => navigate(-1)}>Browser Back</button>
      <button type="button" onClick={() => navigate(1)}>Browser Forward</button>
    </div>
  )
}

const COMPACT = 390
const MEDIUM = 1024
const WIDE = 1280

/** Viewport-width matchMedia for the shell's `(min-width: Nrem)` queries. */
function installViewport(initialWidth: number) {
  const originalMatchMedia = window.matchMedia
  let width = initialWidth
  const queries: Array<{ matches: boolean; listeners: Set<() => void> }> = []
  const matchMediaMock = vi.fn((media: string) => {
    const minimum = media.match(/^\(min-width: ([\d.]+)rem\)$/)
    const listeners = new Set<() => void>()
    const query = {
      media,
      listeners,
      get matches() { return minimum ? width >= Number(minimum[1]) * 16 : false },
      addEventListener: (_event: string, listener: () => void) => listeners.add(listener),
      removeEventListener: (_event: string, listener: () => void) => listeners.delete(listener),
    }
    queries.push(query)
    return query as unknown as MediaQueryList
  })
  const define = (value: typeof window.matchMedia) =>
    Object.defineProperty(window, 'matchMedia', { configurable: true, writable: true, value })
  define(matchMediaMock)

  return {
    matchMediaMock,
    resizeTo(nextWidth: number) {
      act(() => {
        const before = queries.map((query) => query.matches)
        width = nextWidth
        queries.forEach((query, index) => {
          if (query.matches !== before[index]) [...query.listeners].forEach((listener) => listener())
        })
      })
    },
    restore: () => define(originalMatchMedia),
  }
}

const headerTools = () => document.querySelector('.site-header__tools') as HTMLElement
const tabBar = () => document.querySelector('.site-tabbar') as HTMLElement
/** その他 in the bottom tab bar (<64rem) and in the header (64–80rem); CSS shows one. */
const tabTrigger = () => within(tabBar()).getByText('その他').closest('button') as HTMLButtonElement
const headerTrigger = () => within(headerTools()).getByText('その他').closest('button') as HTMLButtonElement
const openMenu = () => {
  fireEvent.click(tabTrigger())
  return screen.getByRole('dialog', { name: 'その他' })
}

function simulateResponsiveFocusLoss() {
  if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
}

describe('Header, tab bar and その他 menu', () => {
  it('announces a failed appearance save inside the mobile dialog and retains keyboard focus', async () => {
    const user = userEvent.setup()
    const media = installViewport(COMPACT)
    const write = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('denied') })
    try {
      renderWithAppProviders(<Header />)
      const trigger = tabTrigger()
      await user.click(trigger)
      const dialog = screen.getByRole('dialog', { name: 'その他' })
      const system = within(dialog).getByRole('radio', { name: 'システム' })
      system.focus()
      await user.keyboard('{ArrowRight}')
      const light = within(dialog).getByRole('radio', { name: 'ライト' })
      expect(light).toBeChecked()
      expect(light).toHaveFocus()
      const status = within(dialog).getByRole('status')
      expect(status).toHaveTextContent('外観設定を保存できませんでした')
      expect(within(dialog).getByRole('radiogroup', { name: '外観' })).toHaveAttribute('aria-describedby', status.id)
      await user.keyboard('{Escape}')
      expect(trigger).toHaveFocus()
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    } finally {
      write.mockRestore()
      media.restore()
    }
  })
  it.each([COMPACT, MEDIUM])('keeps one appearance group across the 80rem transition (menu width=%s)', (menuWidth) => {
    const media = installViewport(WIDE)
    try {
      renderWithAppProviders(<><Header /><Footer /></>)
      const assertSingleGroup = (parent: HTMLElement) => {
        expect(screen.getAllByRole('radiogroup', { name: '外観' })).toHaveLength(1)
        const group = within(parent).getByRole('radiogroup', { name: '外観' })
        expect(group).toBeInTheDocument()
        expect(document.querySelectorAll('.site-footer .appearance-control')).toHaveLength(0)
        const radios = within(group).getAllByRole('radio')
        expect(radios).toHaveLength(3)
        expect(new Set(radios.map((radio) => radio.id)).size).toBe(3)
        expect(new Set(radios.map((radio) => radio.getAttribute('name'))).size).toBe(1)
      }
      assertSingleGroup(headerTools())
      media.resizeTo(menuWidth)
      fireEvent.click(menuWidth === COMPACT ? tabTrigger() : headerTrigger())
      assertSingleGroup(screen.getByRole('dialog', { name: 'その他' }))
      expect(document.querySelector('.site-header__tools .appearance-control')).toBeNull()
      media.resizeTo(WIDE)
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
      assertSingleGroup(headerTools())
    } finally {
      media.restore()
    }
  })

  it('switches and persists System/Light/Dark in desktop and mobile without resetting the preference', async () => {
    const user = userEvent.setup()
    const media = installViewport(WIDE)
    try {
      renderWithAppProviders(<Header />)
      await user.click(screen.getByRole('radio', { name: 'ダーク' }))
      expect(document.documentElement).toHaveAttribute('data-theme', 'dark')
      media.resizeTo(MEDIUM)
      await user.click(headerTrigger())
      expect(screen.getByRole('radio', { name: 'ダーク' })).toBeChecked()
      await user.click(screen.getByRole('radio', { name: 'ライト' }))
      expect(document.documentElement).toHaveAttribute('data-theme', 'light')
      await user.click(screen.getByRole('radio', { name: 'システム' }))
      expect(window.localStorage.getItem('business-japanese-hub.appearance')).toBe('system')
      expect(document.documentElement).toHaveAttribute('data-theme', 'light')
      media.resizeTo(WIDE)
      expect(screen.getByRole('radio', { name: 'システム' })).toBeChecked()
    } finally {
      media.restore()
    }
  })

  it.each([false, true])('uses native arrow keys to focus and select appearance, wrapping within the group (mobile=%s)', async (mobile) => {
    const user = userEvent.setup()
    renderWithAppProviders(<Header />)
    if (mobile) await user.click(tabTrigger())
    const system = screen.getByRole('radio', { name: 'システム' })
    system.focus()
    for (const name of ['ライト', 'ダーク', 'システム']) {
      await user.keyboard('{ArrowRight}')
      expect(screen.getByRole('radio', { name })).toHaveFocus()
      expect(screen.getByRole('radio', { name })).toBeChecked()
    }
    await user.keyboard('{ArrowLeft}')
    expect(screen.getByRole('radio', { name: 'ダーク' })).toHaveFocus()
    expect(screen.getByRole('radio', { name: 'ダーク' })).toBeChecked()
    expect(document.documentElement).toHaveAttribute('data-theme', 'dark')
  })

  it('cycles Tab and Shift+Tab through links, the selected appearance radio and the policies', async () => {
    const user = userEvent.setup()
    renderWithAppProviders(<Header />)
    await user.click(tabTrigger())
    const menu = screen.getByRole('dialog', { name: 'その他' })
    const close = within(menu).getByRole('button', { name: 'メニューを閉じる' })
    const about = within(menu).getByRole('link', { name: 'Business Japanese Hub について' })
    const terms = within(menu).getByRole('link', { name: '利用規約' })
    const lastLink = within(menu).getAllByRole('link').at(-1) as HTMLElement
    expect(close).toHaveFocus()
    await user.tab()
    expect(within(menu).getByRole('link', { name: /^体験/ })).toHaveFocus()
    about.focus()
    await user.tab()
    const selectedLanguage = within(menu).getByRole('radio', { name: '日本語' })
    expect(selectedLanguage).toHaveFocus()
    await user.tab()
    expect(within(menu).getByRole('radio', { name: 'システム' })).toHaveFocus()
    await user.keyboard('{ArrowLeft}')
    const dark = within(menu).getByRole('radio', { name: 'ダーク' })
    expect(dark).toHaveFocus()
    await user.tab()
    expect(terms).toHaveFocus()
    await user.tab({ shift: true })
    expect(dark).toHaveFocus()
    await user.tab({ shift: true })
    expect(selectedLanguage).toHaveFocus()
    await user.tab({ shift: true })
    expect(about).toHaveFocus()
    lastLink.focus()
    await user.tab()
    expect(close).toHaveFocus()
    await user.tab({ shift: true })
    expect(lastLink).toHaveFocus()
    await user.keyboard('{Escape}')
    expect(tabTrigger()).toHaveFocus()
  })

  it.each([
    [MEDIUM, headerTrigger],
    [COMPACT, tabTrigger],
  ])('hands focus from an inline appearance radio to the visible その他 trigger at %s', (width, trigger) => {
    const media = installViewport(WIDE)
    try {
      renderWithAppProviders(<Header />)
      screen.getByRole('radio', { name: 'システム' }).focus()
      simulateResponsiveFocusLoss()
      media.resizeTo(width)
      expect(trigger()).toHaveFocus()
    } finally {
      media.restore()
    }
  })

  it('keeps one compact account entry beside navigation and appearance for a signed-in long email', async () => {
    const user = userEvent.setup()
    const email = 'long.account.identity.for.header.layout@example.com'
    renderWithAppProviders(<Header />, { session: { id: 'header-test-user', email } })
    const account = await screen.findByRole('button', { name: 'アカウント' })
    expect(account).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByText(email)).not.toBeInTheDocument()
    expect(screen.getByRole('radiogroup', { name: '外観' })).toBeInTheDocument()
    expect(within(headerTools()).getByRole('link', { name: '学習記録' })).toBeInTheDocument()

    await user.click(account)
    const panel = screen.getByRole('region', { name: 'アカウント' })
    expect(within(panel).getByText(email)).toHaveClass('account-control__identity')
    await user.tab()
    expect(within(panel).getByRole('button', { name: 'ログアウト' })).toHaveFocus()
    await user.keyboard('{Escape}')
    expect(panel).not.toBeInTheDocument()
    expect(account).toHaveFocus()

    await user.click(account)
    await user.click(screen.getByRole('button', { name: 'ログアウト' }))
    const login = await screen.findByRole('button', { name: 'ログイン' })
    expect(login).toHaveAttribute('aria-expanded', 'false')
    expect(login).toHaveFocus()
  })

  it('returns focus to the account entry after signing in from the header', async () => {
    const user = userEvent.setup()
    renderWithAppProviders(<Header />)
    await waitFor(() => expect(screen.getByRole('button', { name: 'ログイン' })).toBeEnabled())
    await user.click(screen.getByRole('button', { name: 'ログイン' }))
    await user.type(screen.getByLabelText('メールアドレス'), 'reader@example.com')
    await user.type(screen.getByLabelText('パスワード'), 'correct-password')
    await user.click(screen.getByRole('button', { name: 'ログインして続ける' }))
    const account = await screen.findByRole('button', { name: 'アカウント' })
    await waitFor(() => expect(account).toHaveFocus())
    expect(account).toHaveAttribute('aria-expanded', 'false')
  })

  it('uses Japanese mode labels in the header navigation and the tab bar', () => {
    renderWithAppProviders(<Header />)

    const linkTexts = (parent: HTMLElement) =>
      within(parent).getAllByRole('link').map((link) => link.textContent)
    expect(linkTexts(document.querySelector('.site-nav') as HTMLElement))
      .toEqual(['学ぶ', '読む', '練習', '学習記録', '体験'])
    expect(linkTexts(tabBar())).toEqual(['学ぶ', '読む', '練習', '学習記録'])
    expect(tabTrigger()).toHaveAttribute('aria-haspopup', 'dialog')
  })

  it.each([
    ['/read/sample-internal-proposal', '読む'],
    ['/practice/web-test/spi/non-verbal/ratio', '練習'],
  ])('keeps the owning tab current on %s', (path, label) => {
    renderWithAppProviders(<Header />, { initialEntries: [path] })
    const current = Array.from(tabBar().querySelectorAll('[aria-current]'))
    expect(current.map((item) => item.textContent)).toEqual([label])
    expect(current[0]).toHaveAttribute('aria-current', 'page')
  })

  it('moves the location cue to その他 on Experience, which has no tab of its own', () => {
    renderWithAppProviders(<Header />, { initialEntries: ['/experience'] })
    expect(tabBar().querySelectorAll('[aria-current]')).toHaveLength(1)
    expect(tabTrigger()).toHaveAttribute('aria-current', 'true')
    const experience = within(openMenu()).getByRole('link', { name: /^体験/ })
    expect(experience).toHaveAttribute('aria-current', 'page')
    expect(experience).toHaveTextContent('Career Game は別サイトで開きます')
  })

  it('marks the brand current only on the exact home route', () => {
    const home = renderWithAppProviders(<Header />, { initialEntries: ['/'] })
    expect(screen.getByRole('link', { name: 'Business Japanese Hub ホーム' })).toHaveAttribute('aria-current', 'page')
    expect(document.querySelectorAll('[aria-current]')).toHaveLength(1)
    home.unmount()
    renderWithAppProviders(<Header />, { initialEntries: ['/read'] })
    expect(screen.getByRole('link', { name: 'Business Japanese Hub ホーム' })).not.toHaveAttribute('aria-current')
  })

  it('opens その他 with the secondary destinations, appearance and policies', () => {
    renderWithAppProviders(<Header />)

    const trigger = tabTrigger()
    expect(trigger).toHaveAttribute('aria-expanded', 'false')

    fireEvent.click(trigger)

    const menu = screen.getByRole('dialog', { name: 'その他' })
    expect(menu).toHaveAttribute('aria-modal', 'true')
    expect(within(menu).getByRole('button', { name: 'メニューを閉じる' })).toHaveFocus()
    expect(within(menu).getAllByRole('link').map((link) => link.getAttribute('href'))).toEqual([
      '/experience', '/plus', '/about',
      '/legal/terms', '/legal/privacy', '/legal/tokushoho', '/legal/refunds',
    ])
    expect(within(menu).getByRole('radiogroup', { name: '表示言語' })).toBeInTheDocument()
    expect(within(menu).getByRole('radiogroup', { name: '外観' })).toBeInTheDocument()
    expect(document.body.style.overflow).toBe('hidden')
  })

  it('traps Tab within the overlay and returns focus after Escape', () => {
    renderWithAppProviders(<Header />)
    const trigger = tabTrigger()

    fireEvent.click(trigger)

    const menu = screen.getByRole('dialog', { name: 'その他' })
    const headerShell = document.querySelector('.site-header__inner') as HTMLElement
    expect(headerShell).toHaveAttribute('aria-hidden', 'true')
    expect(headerShell).toHaveAttribute('inert')
    expect(tabBar()).toHaveAttribute('aria-hidden', 'true')
    expect(tabBar()).toHaveAttribute('inert')
    expect(trigger).toBeDisabled()
    const focusable = Array.from(
      menu.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      ),
    ).filter(
      (element) =>
        !element.matches('input[type="radio"]') || (element as HTMLInputElement).checked,
    )
    const first = focusable[0]
    const last = focusable[focusable.length - 1]
    expect(first).toBeDefined()
    expect(last).toBeDefined()

    last?.focus()
    fireEvent.keyDown(document, { key: 'Tab' })
    expect(first).toHaveFocus()

    first?.focus()
    fireEvent.keyDown(document, { key: 'Tab', shiftKey: true })
    expect(last).toHaveFocus()

    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.queryByRole('dialog', { name: 'その他' })).not.toBeInTheDocument()
    expect(trigger).toHaveAttribute('aria-expanded', 'false')
    expect(trigger).not.toBeDisabled()
    expect(headerShell).not.toHaveAttribute('aria-hidden', 'true')
    expect(headerShell).not.toHaveAttribute('inert')
    expect(tabBar()).not.toHaveAttribute('inert')
    expect(trigger).toHaveFocus()
    expect(document.body.style.overflow).toBe('')
  })


  it('closes from the scrim and returns focus to the trigger', () => {
    renderWithAppProviders(<Header />)
    openMenu()
    fireEvent.click(document.querySelector('.shell-menu__scrim') as HTMLElement)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(tabTrigger()).toHaveFocus()
  })

  it('closes and focuses the destination main landmark when a menu link is followed', async () => {
    renderWithAppProviders(
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<h1>Home route</h1>} />
          <Route path="about" element={<h1>About route</h1>} />
        </Route>
      </Routes>,
    )
    fireEvent.click(within(openMenu()).getByRole('link', { name: 'Business Japanese Hub について' }))

    expect(await screen.findByRole('heading', { name: 'About route' })).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(tabTrigger()).toHaveAttribute('aria-expanded', 'false')
    await waitFor(() => expect(screen.getByRole('main')).toHaveFocus())
    expect(screen.getByRole('main').inert).toBe(false)
  })

  it('focuses the destination main landmark when Back or Forward dismisses the open menu', async () => {
    renderWithAppProviders(
      <>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<><h1>Home route</h1><Link to="/learn">Open Learn</Link></>} />
            <Route path="learn" element={<h1>Learn route</h1>} />
          </Route>
        </Routes>
        <BrowserHistoryControls />
      </>,
      { initialEntries: ['/'] },
    )

    fireEvent.click(screen.getByRole('link', { name: 'Open Learn' }))
    expect(await screen.findByRole('heading', { name: 'Learn route' })).toBeInTheDocument()
    const main = screen.getByRole('main')

    fireEvent.click(tabTrigger())
    expect(screen.getByRole('dialog', { name: 'その他' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Browser Back' }))

    expect(await screen.findByRole('heading', { name: 'Home route' })).toBeInTheDocument()
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'その他' })).not.toBeInTheDocument())
    await waitFor(() => expect(main).toHaveFocus())
    expect(main.inert).toBe(false)
    expect(document.body.style.overflow).toBe('')

    fireEvent.click(screen.getByRole('button', { name: 'Browser Forward' }))
    expect(await screen.findByRole('heading', { name: 'Learn route' })).toBeInTheDocument()
    expect(screen.queryByRole('dialog', { name: 'その他' })).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Browser Back' }))
    expect(await screen.findByRole('heading', { name: 'Home route' })).toBeInTheDocument()

    fireEvent.click(tabTrigger())
    fireEvent.click(screen.getByRole('button', { name: 'Browser Forward' }))

    expect(await screen.findByRole('heading', { name: 'Learn route' })).toBeInTheDocument()
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'その他' })).not.toBeInTheDocument())
    await waitFor(() => expect(main).toHaveFocus())
    expect(main.inert).toBe(false)
    expect(document.body.style.overflow).toBe('')
  })

  it('makes the shell background inert and closes on browser back', () => {
    renderWithAppProviders(
      <>
        <Header />
        <BackButton />
        <CurrentPath />
        <main className="app-main">Background content</main>
        <footer className="site-footer">Background footer</footer>
      </>,
      { initialEntries: ['/', '/library'], initialIndex: 1 },
    )

    fireEvent.click(tabTrigger())

    const backgroundMain = document.querySelector('.app-main') as HTMLElement
    const backgroundFooter = document.querySelector('.site-footer') as HTMLElement
    expect(backgroundMain).toHaveAttribute('aria-hidden', 'true')
    expect(backgroundFooter).toHaveAttribute('aria-hidden', 'true')
    expect(backgroundMain.inert).toBe(true)
    expect(backgroundFooter.inert).toBe(true)

    fireEvent.click(screen.getByRole('button', { name: 'Go back' }))

    expect(screen.queryByRole('dialog', { name: 'その他' })).not.toBeInTheDocument()
    expect(screen.getByText('/')).toBeInTheDocument()
    expect(backgroundMain).not.toHaveAttribute('aria-hidden')
    expect(backgroundFooter).not.toHaveAttribute('aria-hidden')
    expect(backgroundMain.inert).toBe(false)
    expect(backgroundFooter.inert).toBe(false)
    expect(document.body.style.overflow).toBe('')
  })

  it('closes the account panel on navigation', async () => {
    renderWithAppProviders(<><Header /><Link to="/learn">Open Learn</Link></>)
    const login = screen.getByRole('button', { name: 'ログイン' })
    await waitFor(() => expect(login).toBeEnabled())
    fireEvent.click(login)
    expect(screen.getByRole('region', { name: 'ログイン' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('link', { name: 'Open Learn' }))
    expect(screen.queryByRole('region', { name: 'ログイン' })).not.toBeInTheDocument()
  })

  it('closes the menu into the brand once appearance is inline, without stealing outside focus', () => {
    const media = installViewport(MEDIUM)
    try {
      renderWithAppProviders(
        <>
          <Header />
          <button type="button">Focus probe</button>
        </>,
      )
      expect(media.matchMediaMock).toHaveBeenCalledWith('(min-width: 64rem)')
      expect(media.matchMediaMock).toHaveBeenCalledWith('(min-width: 80rem)')
      const brand = screen.getByRole('link', { name: 'Business Japanese Hub ホーム' })
      const focusProbe = screen.getByRole('button', { name: 'Focus probe' })
      focusProbe.focus()
      media.resizeTo(WIDE)
      expect(focusProbe).toHaveFocus()

      media.resizeTo(MEDIUM)
      headerTrigger().focus()
      simulateResponsiveFocusLoss()
      media.resizeTo(WIDE)
      expect(brand).toHaveFocus()

      media.resizeTo(MEDIUM)
      fireEvent.click(headerTrigger())
      within(screen.getByRole('dialog', { name: 'その他' })).getByRole('link', { name: /^体験/ }).focus()
      media.resizeTo(WIDE)
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
      expect(headerTrigger()).toHaveAttribute('aria-expanded', 'false')
      expect(brand).toHaveFocus()
      expect(document.body.style.overflow).toBe('')
    } finally {
      media.restore()
    }
  })

  it('keeps the menu open across 64rem and returns focus to the trigger that is visible on close', () => {
    const media = installViewport(COMPACT)
    try {
      renderWithAppProviders(<Header />)
      openMenu()
      media.resizeTo(MEDIUM)
      expect(screen.getByRole('dialog', { name: 'その他' })).toBeInTheDocument()
      fireEvent.keyDown(document, { key: 'Escape' })
      expect(headerTrigger()).toHaveFocus()
    } finally {
      media.restore()
    }
  })

  it('keeps an open sign-in panel, its input and its focus across every breakpoint', async () => {
    const user = userEvent.setup()
    const media = installViewport(WIDE)
    try {
      renderWithAppProviders(<Header />)
      const login = screen.getByRole('button', { name: 'ログイン' })
      await waitFor(() => expect(login).toBeEnabled())
      await user.click(login)
      const email = screen.getByLabelText('メールアドレス')
      await user.type(email, 'reader@example.com')
      for (const width of [MEDIUM, COMPACT, WIDE]) {
        media.resizeTo(width)
        expect(email).toBeInTheDocument()
        expect(email).toHaveValue('reader@example.com')
        expect(email).toHaveFocus()
      }
      expect(screen.getAllByRole('button', { name: 'ログイン' })).toHaveLength(1)
    } finally {
      media.restore()
    }
  })

  it('hands focus between header navigation and tab bar without stealing it from external content', () => {
    const media = installViewport(WIDE)
    try {
      renderWithAppProviders(
        <>
          <Header />
          <button type="button">Focus probe</button>
        </>,
      )
      const headerLearn = within(headerTools()).getByRole('link', { name: '学ぶ' })
      headerLearn.focus()
      media.resizeTo(MEDIUM)
      expect(headerLearn).toHaveFocus()
      simulateResponsiveFocusLoss()
      media.resizeTo(COMPACT)
      expect(tabTrigger()).toHaveFocus()

      within(tabBar()).getByRole('link', { name: '読む' }).focus()
      simulateResponsiveFocusLoss()
      media.resizeTo(MEDIUM)
      expect(screen.getByRole('link', { name: 'Business Japanese Hub ホーム' })).toHaveFocus()

      const focusProbe = screen.getByRole('button', { name: 'Focus probe' })
      focusProbe.focus()
      media.resizeTo(COMPACT)
      expect(focusProbe).toHaveFocus()
    } finally {
      media.restore()
    }
  })

  it.each([
    ['the header trigger', MEDIUM, WIDE, headerTrigger],
    ['a header link', MEDIUM, COMPACT, () => within(headerTools()).getByRole('link', { name: '学ぶ' })],
  ])('does not restore stale blur provenance from %s after the breakpoint window expires', (_label, from, to, control) => {
    const media = installViewport(from)
    const clock = vi.spyOn(Date, 'now').mockReturnValue(1_000)
    try {
      renderWithAppProviders(<Header />)
      control().focus()
      control().blur()
      expect(document.activeElement).toBe(document.body)

      clock.mockReturnValue(1_501)
      media.resizeTo(to)

      expect(document.activeElement).toBe(document.body)
    } finally {
      clock.mockRestore()
      media.restore()
    }
  })
})
