import { describe, expect, it } from 'vitest'
import { bookingNoticeOf } from './bookingNotice'

describe('bookingNoticeOf', () => {
  it('an open order of the same hold is not a failure: it says to finish that payment', () => {
    expect(bookingNoticeOf({ kind: 'open-order', orderId: 'ord_open' })).toBe('openOrder')
  })

  it('a payment already paid or being confirmed says it is being checked (the hold is read again)', () => {
    expect(bookingNoticeOf({ kind: 'settled', orderId: 'ord_c' })).toBe('confirming')
  })

  it('a closed window says nothing, anything else that did not open is a failure', () => {
    expect(bookingNoticeOf({ kind: 'canceled' })).toBeNull()
    expect(bookingNoticeOf({ kind: 'order-failed', error: new Error('x') })).toBe('failed')
    expect(bookingNoticeOf({ kind: 'unavailable' })).toBe('failed')
  })
})
