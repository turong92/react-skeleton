import { describe, expect, it } from 'vitest'
import type { DashboardWaterfallStep } from '../types'
import { waterfallBars } from './waterfall'

const step = (
  key: string,
  amount: number,
  kind: DashboardWaterfallStep['kind'],
  parts: DashboardWaterfallStep['parts'] = null,
): DashboardWaterfallStep => ({ key, label: key, amount, kind, parts })

describe('waterfallBars', () => {
  it('starts, subtotals and totals stand on zero; a delta floats from the running total', () => {
    const { bars } = waterfallBars([
      step('gross', 18000, 'START'),
      step('discount', -3000, 'DELTA'),
      step('paid', 15000, 'SUBTOTAL'),
      step('refunds', -1000, 'DELTA'),
      step('net', 14000, 'SUBTOTAL'),
      step('fees', 200, 'DELTA'),
      step('payout', 14200, 'TOTAL'),
    ])
    expect(bars.map((b) => [b.key, b.from, b.to])).toEqual([
      ['gross', 0, 18000],
      ['discount', 18000, 15000],
      ['paid', 0, 15000],
      ['refunds', 15000, 14000],
      ['net', 0, 14000],
      ['fees', 14000, 14200],
      ['payout', 0, 14200],
    ])
  })

  it('a subtotal resets the running total to what the server says, so a mismatched step still closes', () => {
    const { bars } = waterfallBars([
      step('gross', 100, 'START'),
      step('discount', -10, 'DELTA'),
      step('paid', 95, 'SUBTOTAL'),
      step('refunds', -5, 'DELTA'),
    ])
    expect(bars[3]).toMatchObject({ from: 95, to: 90 })
  })

  it('goes below the zero line when refunds exceed payments, and the scale keeps zero inside', () => {
    const geometry = waterfallBars([
      step('gross', 1000, 'START'),
      step('paid', 1000, 'SUBTOTAL'),
      step('refunds', -1500, 'DELTA'),
      step('net', -500, 'SUBTOTAL'),
      step('payout', -500, 'TOTAL', [{ key: 'settled', label: 'Settled', amount: -500 }]),
    ])
    expect(geometry.bars[2]).toMatchObject({ from: 1000, to: -500 })
    expect(geometry.bars[3]).toMatchObject({ from: 0, to: -500 })
    expect(geometry.min).toBe(-500)
    expect(geometry.max).toBe(1000)
  })

  it('stacks the total parts from zero in the given order and the last part ends on the total', () => {
    const { bars } = waterfallBars([
      step('net', 14000, 'SUBTOTAL'),
      step('fees', -132, 'DELTA'),
      step('payout', 13868, 'TOTAL', [
        { key: 'settled', label: 'Settled', amount: 3868 },
        { key: 'pending', label: 'Not settled yet', amount: 5000 },
        { key: 'unreported.naverpay', label: 'naverpay', amount: 5000 },
      ]),
    ])
    const parts = bars[2].parts!
    expect(parts.map((p) => [p.key, p.from, p.to])).toEqual([
      ['settled', 0, 3868],
      ['pending', 3868, 8868],
      ['unreported.naverpay', 8868, 13868],
    ])
    expect(parts[parts.length - 1].to).toBe(bars[2].amount)
    expect(bars[0].parts).toBeNull()
  })

  it('a negative part (more paid back than known) goes below zero on its own, never overlapping the others', () => {
    const geometry = waterfallBars([
      step('net', 3000, 'SUBTOTAL'),
      step('payout', 3000, 'TOTAL', [
        { key: 'settled', label: 'Settled', amount: 4000 },
        { key: 'pending', label: 'Not settled yet', amount: -1500 },
        { key: 'unreported.naverpay', label: 'naverpay', amount: 500 },
      ]),
    ])
    const parts = geometry.bars[1].parts!
    expect(parts.map((p) => [p.key, p.from, p.to])).toEqual([
      ['settled', 0, 4000],
      ['pending', 0, -1500],
      ['unreported.naverpay', 4000, 4500],
    ])
    // 겹의 합 = 합계(위로 쌓은 것 + 아래로 쌓은 것)
    expect(parts.reduce((sum, p) => sum + p.amount, 0)).toBe(geometry.bars[1].amount)
    expect(geometry.min).toBe(-1500)
    expect(geometry.max).toBe(4500)
  })

  it('an empty bridge has a scale that is not zero wide', () => {
    expect(waterfallBars([])).toEqual({ bars: [], min: 0, max: 1 })
  })
})
