import type { ApiRequest } from '@skeleton/api-client'
import { describe, expect, it } from 'vitest'
import { createDashboardApi } from './api'

function fakeClient() {
  const calls: { path: string; request?: ApiRequest }[] = []
  return {
    calls,
    client: {
      value: async <T>(path: string, request?: ApiRequest) => {
        calls.push({ path, request })
        return {} as T
      },
      list: async <T>() => [] as T[],
      noContent: async () => {},
    },
  }
}

describe('createDashboardApi (kotlin-skeleton docs/dashboard-http-contract.md)', () => {
  it('overview → GET /admin/dashboard?from&to&compare', async () => {
    const { client, calls } = fakeClient()
    await createDashboardApi(client).overview({ from: '2026-10-20', to: '2026-10-26' }, true)
    expect(calls).toEqual([
      {
        path: '/admin/dashboard',
        request: { params: { from: '2026-10-20', to: '2026-10-26', compare: true } },
      },
    ])
  })

  it('heatmap → GET /admin/dashboard/heatmap/{key}?from&to, the key escaped', async () => {
    const { client, calls } = fakeClient()
    await createDashboardApi(client).heatmap('account.signed-up', {
      from: '2026-10-20',
      to: '2026-10-26',
    })
    expect(calls).toEqual([
      {
        path: '/admin/dashboard/heatmap/account.signed-up',
        request: { params: { from: '2026-10-20', to: '2026-10-26' } },
      },
    ])
    await createDashboardApi(client).heatmap('a/b', { from: '2026-10-20', to: '2026-10-26' })
    expect(calls[1]?.path).toBe('/admin/dashboard/heatmap/a%2Fb')
  })

  it('ranking → GET /admin/dashboard/rankings/{key} with limit 100 by default, the key escaped', async () => {
    const { client, calls } = fakeClient()
    await createDashboardApi(client).ranking('ga.landing-pages', {
      from: '2026-10-20',
      to: '2026-10-26',
    })
    expect(calls[0]).toEqual({
      path: '/admin/dashboard/rankings/ga.landing-pages',
      request: { params: { from: '2026-10-20', to: '2026-10-26', limit: 100 } },
    })
  })

  it('realtime and layout use their own paths; the layout is saved with PUT and a JSON body; a trailing slash on the base path is dropped', async () => {
    const { client, calls } = fakeClient()
    const api = createDashboardApi(client, { basePath: '/ops/dash/' })
    await api.realtime()
    await api.layout()
    await api.saveLayout({ hidden: ['cloudflare.pageviews'], order: ['tiles', 'chart'] })
    expect(calls).toEqual([
      { path: '/ops/dash/realtime', request: undefined },
      { path: '/ops/dash/layout', request: undefined },
      {
        path: '/ops/dash/layout',
        request: {
          method: 'PUT',
          json: { hidden: ['cloudflare.pageviews'], order: ['tiles', 'chart'] },
        },
      },
    ])
  })

  it('targets: GET the list, PUT one with { perDay, currency }, DELETE one with no body; the key is escaped', async () => {
    const calls: { kind: string; path: string; request?: ApiRequest }[] = []
    const record =
      (kind: string, answer: unknown) => async (path: string, request?: ApiRequest) => {
        calls.push({ kind, path, request })
        return answer as never
      }
    const api = createDashboardApi({
      value: record('value', {}),
      list: record('list', []),
      noContent: record('noContent', undefined),
    })
    await api.targets()
    await api.saveTarget('payment.net-revenue', { perDay: 100_000, currency: 'KRW' })
    await api.deleteTarget('a/b')
    expect(calls).toEqual([
      { kind: 'list', path: '/admin/dashboard/targets', request: undefined },
      {
        kind: 'value',
        path: '/admin/dashboard/targets/payment.net-revenue',
        request: { method: 'PUT', json: { perDay: 100_000, currency: 'KRW' } },
      },
      { kind: 'noContent', path: '/admin/dashboard/targets/a%2Fb', request: { method: 'DELETE' } },
    ])
  })
})
