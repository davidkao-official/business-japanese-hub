import { describe, expect, it } from 'vitest'
import { bearerHeaders, createMockDb, handlerRequest } from '../_shared/testing.ts'
import { handlePlusLaunchNotice } from './handler.ts'

const userId = '31200000-0000-4000-8000-000000000001'
const TABLE = 'plus_launch_notice'
const signedIn = { 'auth:getUser': { data: { id: userId } } }

function request(method: string, token = 'verified-token') {
  return handlerRequest(method, 'https://example.test/plus-launch-notice', '', token ? bearerHeaders(token) : {})
}

describe('plus-launch-notice handler', () => {
  it('reports availability to a visitor without touching storage', async () => {
    const database = createMockDb()
    const result = await handlePlusLaunchNotice(request('GET', ''), database)
    expect(result.status).toBe(200)
    expect(JSON.parse(result.body)).toEqual({ registered: false })
    expect(result.headers?.['Cache-Control']).toBe('private, no-store')
    expect(database.calls).toEqual([])
  })

  it('requires a verified account to record or withdraw a request', async () => {
    for (const method of ['PUT', 'DELETE']) {
      const database = createMockDb()
      expect((await handlePlusLaunchNotice(request(method, ''), database)).status).toBe(401)
      expect(database.callsFor(TABLE)).toEqual([])
    }
    expect((await handlePlusLaunchNotice(request('POST'), createMockDb(signedIn))).status).toBe(405)
  })

  it('reads, records and withdraws only the verified account', async () => {
    const database = createMockDb({ ...signedIn, [TABLE]: { data: { user_id: userId } } })
    expect(JSON.parse((await handlePlusLaunchNotice(request('GET'), database)).body)).toEqual({ registered: true })
    expect(JSON.parse((await handlePlusLaunchNotice(request('PUT'), database)).body)).toEqual({ registered: true })
    expect(database.callsFor(TABLE, 'upsert')[0]?.args)
      .toEqual([{ user_id: userId }, { onConflict: 'user_id', ignoreDuplicates: true }])
    expect(JSON.parse((await handlePlusLaunchNotice(request('DELETE'), database)).body)).toEqual({ registered: false })
    expect(database.callsFor(TABLE, 'delete')).toHaveLength(1)
    expect(database.callsFor(TABLE, 'eq').every(({ args }) => args[1] === userId)).toBe(true)
  })

  it('never reports success when storage fails', async () => {
    for (const method of ['GET', 'PUT', 'DELETE']) {
      const database = createMockDb({ ...signedIn, [TABLE]: { error: 'down' } })
      expect((await handlePlusLaunchNotice(request(method), database)).status).toBe(503)
    }
  })
})
