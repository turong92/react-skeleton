import type { ApiClient } from '@skeleton/api-client'
import { describe, expect, it, vi } from 'vitest'
import { createAppControlAdminApi } from './appControlAdminApi'

function fakeClient() {
  const value = vi.fn(async () => ({}))
  return {
    value: value as unknown as ApiClient['value'] & typeof value,
    endpoint: (path: string) => `https://x.test/apps/a/api/v1${path}`,
  }
}

describe('createAppControlAdminApi', () => {
  it('reads the whole state from the base path (default /admin/app-control)', async () => {
    const client = fakeClient()
    const api = createAppControlAdminApi(client)
    await api.state()
    expect(client.value).toHaveBeenCalledWith('/admin/app-control')
    expect(api.basePath).toBe('https://x.test/apps/a/api/v1/admin/app-control')
  })

  it('puts a flag with every field (PUT replaces, so clientVisible is not lost)', async () => {
    const client = fakeClient()
    await createAppControlAdminApi(client).setFlag('new/ui', {
      enabled: true,
      clientVisible: true,
      description: 'd',
    })
    expect(client.value).toHaveBeenCalledWith('/admin/app-control/flags/new%2Fui', {
      method: 'PUT',
      json: { enabled: true, clientVisible: true, description: 'd' },
    })
  })

  it('puts maintenance and a platform policy', async () => {
    const client = fakeClient()
    const api = createAppControlAdminApi(client, { basePath: '/ops/ac/' })
    await api.setMaintenance({ enabled: true, message: 'm', endsAt: null })
    await api.setPlatform('ios', { minVersion: '1.2', recommendedVersion: null, storeUrl: null })
    expect(client.value).toHaveBeenNthCalledWith(1, '/ops/ac/maintenance', {
      method: 'PUT',
      json: { enabled: true, message: 'm', endsAt: null },
    })
    expect(client.value).toHaveBeenNthCalledWith(2, '/ops/ac/platforms/ios', {
      method: 'PUT',
      json: { minVersion: '1.2', recommendedVersion: null, storeUrl: null },
    })
  })
})
