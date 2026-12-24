import { describe, expect, it } from 'vitest'
import { formatMoney } from './formatMoney'

describe('formatMoney', () => {
  it('reads minor units with the digits of the currency', () => {
    expect(formatMoney(1250, 'USD', { locale: 'en-US' })).toBe('$12.50')
    expect(formatMoney(3000, 'KRW', { locale: 'en-US' })).toBe('₩3,000')
  })

  it('writes the suffix instead of the symbol when the currency has one', () => {
    const currencySuffix = { KRW: '원', USD: '' }
    expect(formatMoney(3000, 'KRW', { locale: 'ko-KR', currencySuffix })).toBe('3,000원')
    expect(formatMoney(1250, 'USD', { locale: 'en-US', currencySuffix })).toBe('$12.50')
  })

  it('an unknown currency code still shows the number', () => {
    expect(formatMoney(3000, 'not-a-code')).toBe('3000 not-a-code')
  })
})
