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
const ann: Me = { email: 'a@example.com', apps: ['x'] }

describe('createMeCache — last /me answer for the next first paint', () => {
  it('reads back what was written for the same account', () => {
    const cache = make()
    cache.write('A', ann)
    expect(cache.read('A')).toEqual(ann)
  })

  it('never hands one account the answer of another — and forgets it', () => {
    const storage = fakeStorage()
    const cache = make(storage)
    cache.write('A', ann)
    expect(cache.read('B')).toBeUndefined()
    expect(storage.map.size).toBe(0)
    expect(cache.read(null)).toBeUndefined()
  })

  it('an empty answer is not stored, and wipes the older stored answer', () => {
    const storage = fakeStorage()
    const cache = make(storage)
    cache.write('A', ann)
    cache.write('A', { email: 'a@example.com', apps: [] })
    expect(storage.map.size).toBe(0)
    expect(cache.read('A')).toBeUndefined()
  })

  it('an empty value found in storage is dropped on read', () => {
    const storage = fakeStorage()
    storage.map.set('app.me', JSON.stringify({ accountId: 'A', value: { email: 'e', apps: [] } }))
    expect(make(storage).read('A')).toBeUndefined()
  })

  it('clear() forgets the answer', () => {
    const cache = make()
    cache.write('A', ann)
    cache.clear()
    expect(cache.read('A')).toBeUndefined()
  })

  it('different keys (entrances) do not read each other', () => {
    const storage = fakeStorage()
    make(storage, 'admin.me').write('A', ann)
    expect(make(storage, 'studio.me').read('A')).toBeUndefined()
  })

  it('ignores corrupt or wrong-shaped values', () => {
    const storage = fakeStorage()
    storage.map.set('app.me', '{nope')
    expect(make(storage).read('A')).toBeUndefined()
    storage.map.set('app.me', JSON.stringify({ accountId: 'A', value: { email: 1 } }))
    expect(make(storage).read('A')).toBeUndefined()
  })

  it('works without a storage (server render) and survives a throwing one', () => {
    const none = createMeCache<Me>({ storage: undefined, key: 'k', isValid: isMe })
    none.write('A', ann)
    expect(none.read('A')).toBeUndefined()
    const blocked = () => {
      throw new Error('blocked')
    }
    const cache = createMeCache<Me>({
      storage: { getItem: blocked, setItem: blocked, removeItem: blocked },
      key: 'k',
      isValid: isMe,
    })
    expect(() => cache.write('A', ann)).not.toThrow()
    expect(cache.read('A')).toBeUndefined()
    expect(() => cache.clear()).not.toThrow()
  })
})
