import type { ApiRequest } from '@skeleton/api-client'
import { describe, expect, it } from 'vitest'
import { createModerationAdminApi } from './moderationApi'

type Call = { kind: string; path: string; request?: ApiRequest }

function recording(nextCursor: string | null = null, origin = '/api/v1') {
  const calls: Call[] = []
  return {
    calls,
    client: {
      endpoint: (path: string) => `${origin}/${path.replace(/^\/+/, '')}`,
      value: async (path: string, request?: ApiRequest) => {
        calls.push({ kind: 'value', path, request })
        return {} as never
      },
      cursor: async (path: string, request?: ApiRequest) => {
        calls.push({ kind: 'cursor', path, request })
        return {
          values: [{ id: 1 }],
          cursor: { nextCursor, hasNext: nextCursor !== null },
          meta: {},
        } as never
      },
    },
  }
}

describe('createModerationAdminApi', () => {
  it('records the path, method and params of every call', async () => {
    const { client, calls } = recording()
    const api = createModerationAdminApi(client)
    await api.queue({ kind: 'post', cursor: 'c1', limit: 50 })
    await api.queue()
    await api.targets({ status: 'HIDDEN', cursor: 'c2', limit: 50 })
    await api.uphold({ kind: 'post', id: 'a/1' })
    await api.dismiss({ kind: 'post', id: 'a/1' })
    await api.hide({ kind: 'post', id: 'a/1' })
    await api.unhide({ kind: 'post', id: 'a/1' })
    const base = '/admin/moderation'
    expect(calls).toEqual([
      {
        kind: 'cursor',
        path: `${base}/queue`,
        request: { params: { kind: 'post', cursor: 'c1', limit: 50 } },
      },
      { kind: 'cursor', path: `${base}/queue`, request: { params: {} } },
      {
        kind: 'cursor',
        path: `${base}/targets`,
        request: { params: { status: 'HIDDEN', cursor: 'c2', limit: 50 } },
      },
      { kind: 'value', path: `${base}/targets/post/a%2F1/uphold`, request: { method: 'POST' } },
      { kind: 'value', path: `${base}/targets/post/a%2F1/dismiss`, request: { method: 'POST' } },
      { kind: 'value', path: `${base}/targets/post/a%2F1/hide`, request: { method: 'POST' } },
      { kind: 'value', path: `${base}/targets/post/a%2F1/unhide`, request: { method: 'POST' } },
    ])
  })

  it('takes the base path as given (an admin server adds an /apps/{id} prefix)', async () => {
    const { client, calls } = recording()
    const api = createModerationAdminApi(client, { basePath: '/apps/story/admin/moderation/' })
    await api.queue()
    expect(api.basePath).toBe('/api/v1/apps/story/admin/moderation')
    expect(calls[0]?.path).toBe('/apps/story/admin/moderation/queue')
  })

  it('maps the cursor envelope to items + nextCursor, and drops the cursor on the last page', async () => {
    const more = await createModerationAdminApi(recording('next').client).targets()
    expect(more).toEqual({ items: [{ id: 1 }], nextCursor: 'next' })
    const last = await createModerationAdminApi(recording(null).client).targets()
    expect(last.nextCursor).toBeNull()
  })

  it('keeps two projects apart: the scope includes the client base URL', () => {
    const a = createModerationAdminApi(recording(null, '/apps/a/api/v1').client)
    const b = createModerationAdminApi(recording(null, '/apps/b/api/v1').client)
    expect(a.basePath).not.toBe(b.basePath)
  })
})
