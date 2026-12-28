import { describe, expect, it } from 'vitest'
import {
  deltaOf,
  formatPointLabel,
  formatValue,
  parseTargetInput,
  regionLabel,
  targetInputText,
  targetProgress,
} from './format'
import type { DashboardMetric } from './types'

const base: DashboardMetric = {
  key: 'k',
  label: 'K',
  unit: 'COUNT',
  source: 'db',
  status: 'OK',
  freshness: null,
  value: [{ amount: 120, currency: null }],
  previousValue: [{ amount: 100, currency: null }],
  series: null,
  previousSeries: null,
  link: null,
  canSetTarget: false,
  target: null,
}

describe('deltaOf', () => {
  it('is nothing when the comparison is off', () => {
    expect(deltaOf(base, false)).toEqual({ kind: 'off' })
  })

  it('is a percent with a direction, one decimal', () => {
    expect(deltaOf(base, true)).toEqual({ kind: 'up', percent: 20 })
    expect(
      deltaOf(
        {
          ...base,
          value: [{ amount: 87, currency: null }],
          previousValue: [{ amount: 91, currency: null }],
        },
        true,
      ),
    ).toEqual({
      kind: 'down',
      percent: 4.4,
    })
  })

  it('says unavailable when the server gave no previous value (active users) or the value is missing', () => {
    expect(deltaOf({ ...base, previousValue: null }, true)).toEqual({ kind: 'unavailable' })
    expect(deltaOf({ ...base, status: 'NOT_CONNECTED', value: null }, true)).toEqual({
      kind: 'unavailable',
    })
  })

  it('has no percent from a zero base', () => {
    expect(deltaOf({ ...base, previousValue: [{ amount: 0, currency: null }] }, true)).toEqual({
      kind: 'new',
    })
    expect(
      deltaOf(
        {
          ...base,
          value: [{ amount: 0, currency: null }],
          previousValue: [{ amount: 0, currency: null }],
        },
        true,
      ),
    ).toEqual({
      kind: 'flat',
      percent: 0,
    })
  })

  it('gives no delta when the previous period has no value in the same currency (never compares KRW with USD)', () => {
    const money: DashboardMetric = {
      ...base,
      unit: 'MONEY',
      value: [{ amount: 200, currency: 'KRW' }],
      previousValue: [{ amount: 100, currency: 'USD' }],
    }
    expect(deltaOf(money, true)).toEqual({ kind: 'unavailable' })
  })

  it('compares money in the same currency, not the first one it finds', () => {
    const money: DashboardMetric = {
      ...base,
      unit: 'MONEY',
      value: [{ amount: 200, currency: 'USD' }],
      previousValue: [
        { amount: 1000, currency: 'KRW' },
        { amount: 100, currency: 'USD' },
      ],
    }
    expect(deltaOf(money, true)).toEqual({ kind: 'up', percent: 100 })
  })
})

describe('formatValue', () => {
  it('writes money in the currency minor units (KRW 0 digits, USD 2)', () => {
    expect(formatValue({ amount: 4_610_000, currency: 'KRW' }, 'MONEY', { locale: 'en-US' })).toBe(
      '₩4,610,000',
    )
    expect(formatValue({ amount: 99_000, currency: 'USD' }, 'MONEY', { locale: 'en-US' })).toBe(
      '$990.00',
    )
    expect(
      formatValue({ amount: 4_610_000, currency: 'KRW' }, 'MONEY', {
        locale: 'ko-KR',
        currencySuffix: { KRW: '원' },
      }),
    ).toBe('4,610,000원')
  })

  it('writes a percent from basis points (the contract does not fix the scale; see format.ts)', () => {
    expect(formatValue({ amount: 3820, currency: null }, 'PERCENT', { locale: 'en-US' })).toBe(
      '38.2%',
    )
  })
})

describe('regionLabel', () => {
  it('names an ISO country code in the viewer language and leaves anything else as it is', () => {
    expect(regionLabel('KR', 'en-US')).toBe('South Korea')
    expect(regionLabel('kr', 'ko-KR')).toBe('대한민국')
    expect(regionLabel('XX', 'en-US')).toBe('XX')
    expect(regionLabel('T1', 'en-US')).toBe('T1')
    expect(regionLabel('South Korea', 'en-US')).toBe('South Korea')
  })
})

describe('formatPointLabel', () => {
  it('writes the time in the dashboard zone: hours for HOUR, month/day for DAY, with a tilde for WEEK', () => {
    expect(formatPointLabel('2026-10-25T15:00:00Z', 'HOUR', 'Asia/Seoul', 'en-US')).toBe('00:00')
    expect(formatPointLabel('2026-10-25T15:00:00Z', 'DAY', 'Asia/Seoul', 'en-US')).toBe('10/26')
    expect(formatPointLabel('2026-10-25T15:00:00Z', 'WEEK', 'Asia/Seoul', 'en-US')).toBe('10/26~')
  })
})

describe('targetProgress', () => {
  const withTarget = (over: Partial<DashboardMetric>): DashboardMetric => ({
    ...base,
    canSetTarget: true,
    target: { perDay: 20, value: { amount: 140, currency: null }, series: null },
    ...over,
  })

  it('is the value over the period target', () => {
    expect(targetProgress(withTarget({ value: [{ amount: 70, currency: null }] }))).toBe(0.5)
  })

  it('goes past 1 above the target, is 0 at zero and below 0 for a negative net revenue', () => {
    expect(targetProgress(withTarget({ value: [{ amount: 210, currency: null }] }))).toBe(1.5)
    expect(targetProgress(withTarget({ value: [{ amount: 0, currency: null }] }))).toBe(0)
    expect(
      targetProgress(
        withTarget({
          unit: 'MONEY',
          value: [{ amount: -14_000, currency: 'KRW' }],
          target: { perDay: 20_000, value: { amount: 140_000, currency: 'KRW' }, series: null },
        }),
      ),
    ).toBe(-0.1)
  })

  it('is null without a target, without a number, or when the first currency is not the target currency', () => {
    expect(targetProgress(withTarget({ target: null }))).toBeNull()
    expect(targetProgress(withTarget({ status: 'ERROR', value: null }))).toBeNull()
    expect(
      targetProgress(
        withTarget({
          unit: 'MONEY',
          value: [{ amount: 100, currency: 'USD' }],
          target: { perDay: 100, value: { amount: 700, currency: 'KRW' }, series: null },
        }),
      ),
    ).toBeNull()
  })
})

describe('target input (major units on screen, minor units on the wire)', () => {
  it('reads KRW with no decimals and USD with two', () => {
    expect(parseTargetInput('100,000', 'KRW')).toBe(100_000)
    expect(parseTargetInput('19.99', 'USD')).toBe(1999)
    expect(parseTargetInput('20', 'USD')).toBe(2000)
    expect(parseTargetInput('12', null)).toBe(12)
  })

  it('rejects empty, zero, negative, too many decimals and non-numbers', () => {
    for (const text of ['', '0', '-5', '1.5', 'abc', '1e3'])
      expect(parseTargetInput(text, 'KRW')).toBeNull()
    expect(parseTargetInput('1.999', 'USD')).toBeNull()
    expect(parseTargetInput('0.5', null)).toBeNull()
  })

  it('writes a stored target back in major units', () => {
    expect(targetInputText(1999, 'USD')).toBe('19.99')
    expect(targetInputText(2000, 'USD')).toBe('20.00')
    expect(targetInputText(100_000, 'KRW')).toBe('100000')
    expect(targetInputText(12, null)).toBe('12')
  })
})
