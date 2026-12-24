/**
 * Browser side of the one-time notice for the opening of Plus applications.
 * Anything unexpected reads as unavailable, so the page never claims a request
 * the server did not confirm.
 */
import { functionsBaseUrl } from './access'

export type LaunchNoticeState = 'registered' | 'not-registered' | 'unavailable'

async function request(
  method: 'GET' | 'PUT' | 'DELETE',
  token: string | null,
  fetchImpl: typeof fetch,
): Promise<LaunchNoticeState> {
  const baseUrl = functionsBaseUrl()
  if (!baseUrl) return 'unavailable'
  try {
    const response = await fetchImpl(`${baseUrl}/plus-launch-notice`, {
      method,
      cache: 'no-store',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    })
    if (!response.ok) return 'unavailable'
    const body = (await response.json()) as { registered?: unknown } | null
    if (typeof body?.registered !== 'boolean') return 'unavailable'
    return body.registered ? 'registered' : 'not-registered'
  } catch {
    return 'unavailable'
  }
}

/** Pass no token reader for a visitor: the answer then only says whether the feature is available. */
export async function fetchLaunchNotice(
  getAccessToken?: () => Promise<string | null>,
  fetchImpl: typeof fetch = fetch,
): Promise<LaunchNoticeState> {
  if (!getAccessToken) return request('GET', null, fetchImpl)
  const token = await getAccessToken().catch(() => null)
  return token ? request('GET', token, fetchImpl) : 'unavailable'
}

export async function setLaunchNotice(
  registered: boolean,
  getAccessToken: () => Promise<string | null>,
  fetchImpl: typeof fetch = fetch,
): Promise<LaunchNoticeState> {
  const token = await getAccessToken().catch(() => null)
  return token ? request(registered ? 'PUT' : 'DELETE', token, fetchImpl) : 'unavailable'
}
