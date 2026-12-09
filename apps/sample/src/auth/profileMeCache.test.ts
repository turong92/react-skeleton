import type { AccountMe, MeCache } from '@skeleton/auth'
import { describe, expect, it } from 'vitest'
import { rememberMyProfile } from './profileMeCache'

const fakeCache = () => {
  const calls: string[] = []
  const cache: MeCache<AccountMe> = {
    read: () => undefined,
    write: () => void calls.push('write'),
    clear: () => void calls.push('clear'),
  }
  return { cache, calls }
}
const me = { id: 'a1' } as AccountMe

describe('rememberMyProfile — what the last /account/me answer does to the cache', () => {
  it('stores a successful answer', async () => {
    const { cache, calls } = fakeCache()
    await expect(rememberMyProfile(cache, () => Promise.resolve(me))).resolves.toBe(me)
    expect(calls).toEqual(['write'])
  })

  it('clears on "not signed in" (null) and on any error, and rethrows the error', async () => {
    const a = fakeCache()
    await rememberMyProfile(a.cache, () => Promise.resolve(null))
    expect(a.calls).toEqual(['clear'])
    const b = fakeCache()
    await expect(
      rememberMyProfile(b.cache, () => Promise.reject(new Error('401'))),
    ).rejects.toThrow('401')
    expect(b.calls).toEqual(['clear'])
  })
})
