import { memoryStorage } from '@skeleton/api-client/testing'
import { afterEach, describe, expect, it, vi } from 'vitest'

afterEach(() => {
  vi.unstubAllGlobals()
  vi.resetModules()
})

async function withBrowser() {
  const local = memoryStorage()
  const session = memoryStorage()
  vi.stubGlobal('window', {
    localStorage: local,
    sessionStorage: session,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
    location: { origin: 'https://app.test' },
  })
  vi.resetModules()
  return { local, session }
}

describe('I6 — the documented default storage is the real one (localStorage, shared by tabs)', () => {
  it('browserTokenStorage() is window.localStorage', async () => {
    const { local } = await withBrowser()
    const { browserTokenStorage } = await import('./storage')
    expect(browserTokenStorage()).toBe(local)
  })
})
