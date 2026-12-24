import { describe, expect, it, vi } from 'vitest'
import { createChunk } from './chunk'

describe('createChunk', () => {
  it('fetches once however many ask, and keeps what it got', async () => {
    const importer = vi.fn(async () => ({ page: 'account' }))
    const chunk = createChunk(importer)
    expect(chunk.loaded()).toBeUndefined()
    const [a, b] = await Promise.all([chunk.load(), chunk.load()])
    expect(a).toBe(b)
    expect(chunk.loaded()).toBe(a)
    await chunk.load()
    expect(importer).toHaveBeenCalledTimes(1)
  })

  it('a failure is not remembered: the next ask fetches again', async () => {
    const importer = vi
      .fn<() => Promise<{ page: string }>>()
      .mockRejectedValueOnce(new TypeError('Failed to fetch dynamically imported module'))
      .mockResolvedValueOnce({ page: 'account' })
    const chunk = createChunk(importer)
    await expect(chunk.load()).rejects.toThrow('dynamically imported')
    expect(chunk.loaded()).toBeUndefined()
    await expect(chunk.load()).resolves.toEqual({ page: 'account' })
  })

  it('waits (neither done nor failed) when the stale-chunk reload took the error over: vite resolves the import with undefined', async () => {
    const settled = vi.fn()
    const chunk = createChunk(async () => undefined)
    void chunk.load().then(settled, settled)
    await new Promise((resolve) => setTimeout(resolve, 5))
    expect(settled).not.toHaveBeenCalled()
    expect(chunk.loaded()).toBeUndefined()
  })
})
