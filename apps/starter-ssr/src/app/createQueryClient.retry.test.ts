import { describe, expect, it, vi } from 'vitest'
import { createQueryClient } from './createQueryClient'

const failingWith = (status: number) =>
  vi.fn(() =>
    Promise.reject(
      Object.assign(new Error('x'), {
        apiError: { status, code: 'X', title: 'x', timestamp: 't' },
      }),
    ),
  )
const run = (queryFn: () => Promise<unknown>, server = false) =>
  createQueryClient({ onError: vi.fn(), server })
    .fetchQuery({ queryKey: ['retry'], queryFn, retryDelay: 0 })
    .catch(() => undefined)

describe('createQueryClient — default retry stops at 4xx', () => {
  it('a 403 is asked once', async () => {
    const queryFn = failingWith(403)
    await run(queryFn)
    expect(queryFn).toHaveBeenCalledTimes(1)
  })

  it('a 500 is retried up to 3 times', async () => {
    const queryFn = failingWith(500)
    await run(queryFn)
    expect(queryFn).toHaveBeenCalledTimes(4)
  })

  it('on the server nothing is retried (prefetch must not hang on an outage)', async () => {
    const queryFn = failingWith(500)
    await run(queryFn, true)
    expect(queryFn).toHaveBeenCalledTimes(1)
  })
})
