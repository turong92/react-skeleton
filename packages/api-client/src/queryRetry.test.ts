import { describe, expect, it } from 'vitest'
import { isQuietError, retryUnlessClientError } from './queryRetry'

const apiError = (status: number) =>
  Object.assign(new Error('x'), { apiError: { status, code: 'X', title: 'x', timestamp: 't' } })

describe('isQuietError — statuses a query or mutation declared as expected', () => {
  it('is true only for a status listed in meta.quietStatuses', () => {
    expect(isQuietError(apiError(409), { quietStatuses: [409, 429] })).toBe(true)
    expect(isQuietError(apiError(500), { quietStatuses: [409, 429] })).toBe(false)
    expect(isQuietError(apiError(409), undefined)).toBe(false)
    expect(isQuietError(new Error('network down'), { quietStatuses: [409] })).toBe(false)
  })
})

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
