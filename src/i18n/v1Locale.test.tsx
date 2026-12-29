import { act, fireEvent, renderHook, screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { Route, Routes } from 'react-router-dom'
import { Header } from '../components/Header'
import { LegalPage } from '../app/legal/LegalPage'
import { renderWithAppProviders } from '../test/appProviders'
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

  it.each(['zh-TW', 'zh-CN', 'ja'] as const)('activates and persists launched locale %s', (locale) => {
    setLocalePreference(locale)
    expect(getActiveLocale()).toBe(locale)
    expect(localStorage.getItem(LOCALE_STORAGE_KEY)).toBe(locale)
    const { result } = renderHook(() => ({ locale: useLocale(), strings: useStrings() }))
    expect(result.current.locale).toBe(locale)
    act(() => window.dispatchEvent(new StorageEvent('storage', { key: LOCALE_STORAGE_KEY })))
    expect(result.current.locale).toBe(locale)
  })

  it('keeps a dormant en preference intact while falling back to zh-TW', () => {
    setLocalePreference('en')
    expect(getActiveLocale()).toBe('zh-TW')
    expect(localStorage.getItem(LOCALE_STORAGE_KEY)).toBe('en')
    const { result } = renderHook(() => ({ locale: useLocale(), strings: useStrings() }))
    expect(result.current.locale).toBe('zh-TW')
    expect(result.current.strings.legal.title).toBe('法律資訊')
  })

  it('renders the header language switcher and switches cleanly across launched locales', () => {
    setLocalePreference(null)
    renderWithAppProviders(<Header />)
    const trigger = screen.getByRole('button', { name: /顯示語言.*繁體中文/ })
    fireEvent.click(trigger)
    const menu = screen.getByRole('menu', { name: '顯示語言' })
    expect(within(menu).getByRole('menuitemradio', { name: '繁體中文' })).toHaveAttribute('aria-checked', 'true')
    expect(within(menu).getByRole('menuitemradio', { name: '简体中文' })).toBeInTheDocument()
    expect(within(menu).getByRole('menuitemradio', { name: '日本語' })).toBeInTheDocument()
    fireEvent.click(within(menu).getByRole('menuitemradio', { name: '日本語' }))
    expect(screen.getByRole('button', { name: /表示言語.*日本語/ })).toBeInTheDocument()
    expect(localStorage.getItem(LOCALE_STORAGE_KEY)).toBe('ja')
  })

  it('renders the Traditional Chinese legal document when zh-TW is active', () => {
    setLocalePreference('zh-TW')
    renderWithAppProviders(<Routes><Route path="/legal/:slug" element={<LegalPage />} /></Routes>, { initialEntries: ['/legal/refunds'] })
    expect(screen.getByRole('heading', { name: '退款政策' })).toHaveAttribute('lang', 'zh-TW')
    expect(localStorage.getItem(LOCALE_STORAGE_KEY)).toBe('zh-TW')
  })
})
