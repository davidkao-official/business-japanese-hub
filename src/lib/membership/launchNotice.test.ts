import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fetchLaunchNotice, setLaunchNotice } from './launchNotice'

const token = () => Promise.resolve('token')
const answer = (status: number, body: unknown) =>
  vi.fn<typeof fetch>(async () => new Response(JSON.stringify(body), { status }))

beforeEach(() => vi.stubEnv('VITE_EDGE_FUNCTIONS_BASE_URL', 'https://project.supabase.co/functions/v1'))
afterEach(() => vi.unstubAllEnvs())

describe('launch notice client', () => {
  it('reads availability for a visitor without credentials', async () => {
    const fetchImpl = answer(200, { registered: false })
    expect(await fetchLaunchNotice(undefined, fetchImpl)).toBe('not-registered')
    expect(fetchImpl).toHaveBeenCalledWith(
      'https://project.supabase.co/functions/v1/plus-launch-notice',
      { method: 'GET', cache: 'no-store', headers: {} },
    )
  })

  it('records and withdraws with the account bearer', async () => {
    const put = answer(200, { registered: true })
    expect(await setLaunchNotice(true, token, put)).toBe('registered')
    expect(put.mock.calls[0]![1]).toMatchObject({ method: 'PUT', headers: { Authorization: 'Bearer token' } })
    const remove = answer(200, { registered: false })
    expect(await setLaunchNotice(false, token, remove)).toBe('not-registered')
    expect(remove.mock.calls[0]![1]).toMatchObject({ method: 'DELETE' })
  })

  it('treats a missing function, a malformed answer and a lost session as unavailable', async () => {
    expect(await fetchLaunchNotice(token, answer(404, {}))).toBe('unavailable')
    expect(await fetchLaunchNotice(token, answer(200, { registered: 'yes' }))).toBe('unavailable')
    const unused = answer(200, { registered: true })
    expect(await setLaunchNotice(true, () => Promise.resolve(null), unused)).toBe('unavailable')
    expect(unused).not.toHaveBeenCalled()
  })
})
