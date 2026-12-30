import { act, fireEvent, renderHook, screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { Route, Routes } from 'react-router-dom'
import { Header } from '../components/Header'
import { LegalPage } from '../app/legal/LegalPage'
import { renderWithAppProviders } from '../test/appProviders'
import { resolveLaunchedLocale } from './locales'
import { getActiveLocale, LOCALE_STORAGE_KEY, setLocalePreference, useLocale, useStrings } from './strings'

describe('Multi-locale presentation with zh-TW default', () => {
  it('defaults to zh-TW on first visit even with an English browser or blocked storage', () => {
    setLocalePreference(null)
    const original = Object.getOwnPropertyDescriptor(navigator, 'languages')!
    Object.defineProperty(navigator, 'languages', { configurable: true, value: ['en-US'] })
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('blocked') })
    expect(getActiveLocale()).toBe('zh-TW')
    vi.restoreAllMocks()
    Object.defineProperty(navigator, 'languages', original)
  })

  it.each(['zh-TW', 'zh-CN', 'ja', 'en'] as const)('activates and persists launched locale %s', (locale) => {
    setLocalePreference(locale)
    expect(getActiveLocale()).toBe(locale)
    expect(localStorage.getItem(LOCALE_STORAGE_KEY)).toBe(locale)
    const { result } = renderHook(() => ({ locale: useLocale(), strings: useStrings() }))
    expect(result.current.locale).toBe(locale)
    act(() => window.dispatchEvent(new StorageEvent('storage', { key: LOCALE_STORAGE_KEY })))
    expect(result.current.locale).toBe(locale)
  })

  it('resolves unlaunched locales to DEFAULT_LOCALE while rendering launched en directly', () => {
    expect(resolveLaunchedLocale('en', ['zh-TW', 'ja'])).toBe('zh-TW')
    setLocalePreference('en')
    const { result } = renderHook(() => ({ locale: useLocale(), strings: useStrings() }))
    expect(result.current.locale).toBe('en')
    expect(result.current.strings.legal.title).toBe('Legal')
  })

  it('renders the header language switcher and switches cleanly across all four launched locales', () => {
    setLocalePreference(null)
    renderWithAppProviders(<Header />)
    const trigger = screen.getByRole('button', { name: /顯示語言.*繁體中文/ })
    fireEvent.click(trigger)
    const menu = screen.getByRole('menu', { name: '顯示語言' })
    expect(within(menu).getByRole('menuitemradio', { name: '繁體中文' })).toHaveAttribute('aria-checked', 'true')
    expect(within(menu).getByRole('menuitemradio', { name: '简体中文' })).toBeInTheDocument()
    expect(within(menu).getByRole('menuitemradio', { name: '日本語' })).toBeInTheDocument()
    expect(within(menu).getByRole('menuitemradio', { name: 'English' })).toBeInTheDocument()
    fireEvent.click(within(menu).getByRole('menuitemradio', { name: 'English' }))
    expect(screen.getByRole('button', { name: /Website language.*English/ })).toBeInTheDocument()
    expect(localStorage.getItem(LOCALE_STORAGE_KEY)).toBe('en')

    fireEvent.click(screen.getByRole('button', { name: /Website language.*English/ }))
    fireEvent.click(within(screen.getByRole('menu', { name: 'Website language' })).getByRole('menuitemradio', { name: '日本語' }))
    expect(screen.getByRole('button', { name: /表示言語.*日本語/ })).toBeInTheDocument()
    expect(localStorage.getItem(LOCALE_STORAGE_KEY)).toBe('ja')
  })

  it('renders localized legal documents for zh-TW and en', () => {
    setLocalePreference('zh-TW')
    const { unmount } = renderWithAppProviders(<Routes><Route path="/legal/:slug" element={<LegalPage />} /></Routes>, { initialEntries: ['/legal/refunds'] })
    expect(screen.getByRole('heading', { name: '退款政策' })).toHaveAttribute('lang', 'zh-TW')
    expect(localStorage.getItem(LOCALE_STORAGE_KEY)).toBe('zh-TW')
    unmount()

    setLocalePreference('en')
    renderWithAppProviders(<Routes><Route path="/legal/:slug" element={<LegalPage />} /></Routes>, { initialEntries: ['/legal/refunds'] })
    expect(screen.getByRole('heading', { name: 'Returns & Refunds Policy' })).toHaveAttribute('lang', 'en')
    expect(localStorage.getItem(LOCALE_STORAGE_KEY)).toBe('en')
  })
})

