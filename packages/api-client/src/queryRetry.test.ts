import { describe, expect, it } from 'vitest'
import { retryUnlessClientError } from './queryRetry'

const apiError = (status: number) =>
  Object.assign(new Error('x'), { apiError: { status, code: 'X', title: 'x', timestamp: 't' } })

describe('retryUnlessClientError — TanStack Query `retry` that stops at 4xx', () => {
  it('never retries a 4xx (400..499)', () => {
    for (const status of [400, 401, 403, 404, 409, 429, 499])
      expect(retryUnlessClientError(0, apiError(status))).toBe(false)
  })

  it('retries 5xx and errors without a status (network) up to 3 times', () => {
    for (const error of [apiError(500), apiError(503), new Error('network down')]) {
      expect(retryUnlessClientError(0, error)).toBe(true)
      expect(retryUnlessClientError(2, error)).toBe(true)
      expect(retryUnlessClientError(3, error)).toBe(false)
    }
  })

  it('does not treat 399 or 500 as client errors', () => {
    expect(retryUnlessClientError(0, apiError(399))).toBe(true)
    expect(retryUnlessClientError(0, apiError(500))).toBe(true)
  })
})
