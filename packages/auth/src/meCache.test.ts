import { describe, expect, it } from 'vitest'
import { createMeCache } from './meCache'

type Me = { email: string; apps: string[] }
const isMe = (value: unknown): value is Me => {
  const me = value as Partial<Me> | null
  return !!me && typeof me.email === 'string' && Array.isArray(me.apps)
}
const fakeStorage = () => {
  const map = new Map<string, string>()
  return {
    map,
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => void map.set(key, value),
    removeItem: (key: string) => void map.delete(key),
  }
}
const make = (storage = fakeStorage(), key = 'app.me') =>
  createMeCache<Me>({ storage, key, isValid: isMe, isEmpty: (me) => me.apps.length === 0 })

describe('createMeCache — last /me answer for the next first paint', () => {
  it('reads back what was written', () => {
    const cache = make()
    cache.write({ email: 'a@example.com', apps: ['x'] })
    expect(cache.read()).toEqual({ email: 'a@example.com', apps: ['x'] })
  })

  it('does not store an empty answer (the next first paint would be blank)', () => {
    const storage = fakeStorage()
    make(storage).write({ email: 'a@example.com', apps: [] })
    expect(storage.map.size).toBe(0)
  })

  it('clear() forgets the answer', () => {
    const cache = make()
    cache.write({ email: 'a@example.com', apps: ['x'] })
    cache.clear()
    expect(cache.read()).toBeUndefined()
  })

  it('different keys (entrances) do not read each other', () => {
    const storage = fakeStorage()
    make(storage, 'admin.me').write({ email: 'a@example.com', apps: ['x'] })
    expect(make(storage, 'studio.me').read()).toBeUndefined()
  })

  it('ignores corrupt or wrong-shaped values', () => {
    const storage = fakeStorage()
    storage.map.set('app.me', '{nope')
    expect(make(storage).read()).toBeUndefined()
    storage.map.set('app.me', JSON.stringify({ email: 1 }))
    expect(make(storage).read()).toBeUndefined()
  })

  it('works without a storage (server render) and survives a throwing one', () => {
    const none = createMeCache<Me>({ storage: undefined, key: 'k', isValid: isMe })
    none.write({ email: 'a', apps: ['x'] })
    expect(none.read()).toBeUndefined()
    const broken = {
      getItem: () => {
        throw new Error('blocked')
      },
      setItem: () => {
        throw new Error('blocked')
      },
      removeItem: () => {
        throw new Error('blocked')
      },
    }
    const cache = createMeCache<Me>({ storage: broken, key: 'k', isValid: isMe })
    expect(() => cache.write({ email: 'a', apps: ['x'] })).not.toThrow()
    expect(cache.read()).toBeUndefined()
    expect(() => cache.clear()).not.toThrow()
  })
})
