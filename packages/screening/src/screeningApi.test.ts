import type { ApiRequest } from '@skeleton/api-client'
import { describe, expect, it } from 'vitest'
import { createScreeningAdminApi } from './screeningApi'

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
      list: async (path: string, request?: ApiRequest) => {
        calls.push({ kind: 'list', path, request })
        return [] as never
      },
      noContent: async (path: string, request?: ApiRequest) => {
        calls.push({ kind: 'noContent', path, request })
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

describe('createScreeningAdminApi', () => {
  it('records the path, method and params of every call', async () => {
    const { client, calls } = recording()
    const api = createScreeningAdminApi(client)
    await api.terms()
    await api.terms({ kind: 'profanity' })
    await api.addTerm({ kind: 'profanity', term: 'bad word' })
    await api.removeTerm({ kind: 'profanity', term: 'bad word' })
    await api.stats({ days: 30 })
    await api.rejections({ cursor: 'c1', limit: 50 })
    const base = '/admin/screening'
    expect(calls).toEqual([
      { kind: 'list', path: `${base}/terms`, request: { params: {} } },
      { kind: 'list', path: `${base}/terms`, request: { params: { kind: 'profanity' } } },
      {
        kind: 'value',
        path: `${base}/terms`,
        request: { method: 'POST', json: { kind: 'profanity', term: 'bad word' } },
      },
      {
        kind: 'noContent',
        path: `${base}/terms`,
        request: { method: 'DELETE', params: { kind: 'profanity', term: 'bad word' } },
      },
      { kind: 'list', path: `${base}/stats`, request: { params: { days: 30 } } },
      {
        kind: 'cursor',
        path: `${base}/rejections`,
        request: { params: { cursor: 'c1', size: 50 } },
      },
    ])
  })

  it('uses the injected base path without a trailing slash and exposes it', async () => {
    const { client, calls } = recording('next')
    const api = createScreeningAdminApi(client, { basePath: '/apps/story/admin/screening/' })
    const page = await api.rejections()
    expect(api.basePath).toBe('/api/v1/apps/story/admin/screening')
    expect(calls[0]?.path).toBe('/apps/story/admin/screening/rejections')
    expect(page).toEqual({ items: [{ id: 1 }], nextCursor: 'next' })
  })

  it('keeps two projects apart: the scope includes the client base URL', () => {
    const a = createScreeningAdminApi(recording(null, '/apps/a/api/v1').client)
    const b = createScreeningAdminApi(recording(null, '/apps/b/api/v1').client)
    expect(a.basePath).not.toBe(b.basePath)
  })
})
