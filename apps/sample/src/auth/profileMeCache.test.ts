import type { AccountMe, MeCache } from '@skeleton/auth'
import { describe, expect, it } from 'vitest'
import { rememberMyProfile } from './profileMeCache'

const fakeCache = () => {
  const calls: string[] = []
  const cache: MeCache<AccountMe> = {
    read: () => undefined,
    write: (accountId) => void calls.push(`write:${accountId}`),
    clear: () => void calls.push('clear'),
  }
  return { cache, calls }
}
const me = { id: 'a1' } as AccountMe

describe('rememberMyProfile — what the last /account/me answer does to the cache', () => {
  it('stores a successful answer under the account that asked', async () => {
    const { cache, calls } = fakeCache()
    await expect(
      rememberMyProfile(
        cache,
        () => 'A',
        () => Promise.resolve(me),
      ),
    ).resolves.toBe(me)
    expect(calls).toEqual(['write:A'])
  })

  it('a late answer is dropped when the signed-in account changed or went away meanwhile', async () => {
    let current: string | null = 'A'
    const { cache, calls } = fakeCache()
    await rememberMyProfile(
      cache,
      () => current,
      () => {
        current = null // 로그아웃 — 응답은 그 뒤에 온다
        return Promise.resolve(me)
      },
    )
    expect(calls).toEqual([])
  })

  it('clears on "not signed in" (null) and on any error, and rethrows the error', async () => {
    const a = fakeCache()
    await rememberMyProfile(
      a.cache,
      () => 'A',
      () => Promise.resolve(null),
    )
    expect(a.calls).toEqual(['clear'])
    const b = fakeCache()
    await expect(
      rememberMyProfile(
        b.cache,
        () => 'A',
        () => Promise.reject(new Error('401')),
      ),
    ).rejects.toThrow('401')
    expect(b.calls).toEqual(['clear'])
  })
})
