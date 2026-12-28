import { describe, expect, it } from 'vitest'
import type { DashboardFlow } from '../types'
import { bandPath, flowLayout, spreadLabels } from './flow'

const flow = (
  links: DashboardFlow['links'],
  extra: DashboardFlow['nodes'] = [],
): DashboardFlow => ({
  status: 'OK',
  columns: ['source', 'reached'],
  nodes: [
    { id: 'source:google', column: 'source', label: 'google' },
    { id: 'source:naver', column: 'source', label: 'naver' },
    { id: 'source:(unknown)', column: 'source', label: 'Unknown source' },
    { id: 'reached:account.signed-up', column: 'reached', label: 'Signed up' },
    { id: 'reached:payment.paid', column: 'reached', label: 'Paid' },
    ...extra,
  ],
  links,
})

const sample = flow([
  { from: 'source:google', to: 'reached:account.signed-up', value: 30 },
  { from: 'source:google', to: 'reached:payment.paid', value: 10 },
  { from: 'source:naver', to: 'reached:account.signed-up', value: 20 },
  { from: 'source:(unknown)', to: 'reached:payment.paid', value: 40 },
])

const sum = (values: number[]) => values.reduce((a, b) => a + b, 0)

describe('flowLayout', () => {
  it('fills each column: node heights plus the gaps between them = the column height', () => {
    const { left, right } = flowLayout(sample, 100, 4)
    expect(left.map((n) => n.id)).toEqual(['source:google', 'source:naver', 'source:(unknown)'])
    expect(right.map((n) => n.id)).toEqual(['reached:account.signed-up', 'reached:payment.paid'])
    // 노드가 많은 열은 틈이 4, 적은 열은 남는 자리를 틈으로 나눈다 — 두 열 모두 끝까지 찬다
    expect(sum(left.map((n) => n.height)) + 4 * 2).toBeCloseTo(100)
    expect(right[1].y + right[1].height).toBeCloseTo(100)
    // 한 사람의 높이는 두 열이 같다(띠가 양쪽 노드에 꼭 맞는다)
    expect(right[0].height / right[0].value).toBeCloseTo(left[0].height / left[0].value)
    // 노드 값 = 그 노드의 띠 합(왼쪽은 나가는 띠, 오른쪽은 들어오는 띠)
    expect(left.map((n) => n.value)).toEqual([40, 20, 40])
    expect(right.map((n) => n.value)).toEqual([50, 50])
    // 노드는 위에서 아래로, 틈을 두고 이어진다
    expect(left[1].y).toBeCloseTo(left[0].y + left[0].height + 4)
  })

  it('makes a band as thick as its share of people', () => {
    const { bands, left } = flowLayout(sample, 100, 4)
    const perPerson = bands[0].width / bands[0].value
    for (const band of bands) expect(band.width / band.value).toBeCloseTo(perPerson)
    // 한 출처의 띠를 다 쌓으면 그 노드 높이
    const google = bands.filter((b) => b.from === 'source:google')
    expect(sum(google.map((b) => b.width))).toBeCloseTo(left[0].height)
    expect(google[0].y0).toBeCloseTo(left[0].y)
    expect(google[1].y0).toBeCloseTo(left[0].y + google[0].width)
  })

  it('stacks the bands into a step node in source order', () => {
    const { bands, right } = flowLayout(sample, 100, 4)
    const paid = bands.filter((b) => b.to === 'reached:payment.paid')
    expect(paid.map((b) => b.from)).toEqual(['source:google', 'source:(unknown)'])
    expect(paid[0].y1).toBeCloseTo(right[1].y)
    expect(paid[1].y1).toBeCloseTo(right[1].y + paid[0].width)
  })

  it('draws no band for 0, a negative value or a node it does not know', () => {
    const { bands } = flowLayout(
      flow([
        { from: 'source:google', to: 'reached:account.signed-up', value: 5 },
        { from: 'source:naver', to: 'reached:account.signed-up', value: 0 },
        { from: 'source:naver', to: 'reached:payment.paid', value: -2 },
        { from: 'source:gone', to: 'reached:payment.paid', value: 3 },
      ]),
    )
    expect(bands.map((b) => [b.from, b.value])).toEqual([['source:google', 5]])
  })

  it('keeps a node nobody reached with value 0 and no height', () => {
    const { right } = flowLayout(
      flow([{ from: 'source:google', to: 'reached:account.signed-up', value: 5 }]),
      100,
      4,
    )
    expect(right[1]).toMatchObject({ id: 'reached:payment.paid', value: 0, height: 0 })
    expect(right[1].y + right[1].height).toBeCloseTo(100)
  })

  it('has no heights when nobody is in the cohort', () => {
    const { left, bands } = flowLayout(flow([]))
    expect(left.every((n) => n.height === 0)).toBe(true)
    expect(bands).toEqual([])
  })
})

describe('spreadLabels', () => {
  it('keeps labels that already have room where they are', () => {
    expect(spreadLabels([10, 40, 80], 8)).toEqual([10, 40, 80])
  })

  it('pushes crowded labels apart by at least the gap and keeps them inside the column', () => {
    // 큰 출처 하나(900) 뒤에 작은 출처 일곱(각 5) — 작은 노드 가운데가 아래 끝에 몰린다
    const nodes = [
      { id: 'source:big', column: 'source' as const, label: 'big' },
      ...Array.from({ length: 7 }, (_, i) => ({
        id: `source:s${i}`,
        column: 'source' as const,
        label: `s${i}`,
      })),
      { id: 'reached:account.signed-up', column: 'reached' as const, label: 'Signed up' },
    ]
    const links = nodes
      .filter((node) => node.column === 'source')
      .map((node) => ({
        from: node.id,
        to: 'reached:account.signed-up',
        value: node.id === 'source:big' ? 900 : 5,
      }))
    const { left } = flowLayout({ status: 'OK', columns: ['source', 'reached'], nodes, links })
    const centers = left.map((node) => node.y + node.height / 2)
    const spread = spreadLabels(centers, 8)
    for (let i = 1; i < spread.length; i++)
      expect(spread[i] - spread[i - 1]).toBeGreaterThanOrEqual(8 - 1e-9)
    expect(spread[spread.length - 1]).toBeLessThanOrEqual(100)
    expect(spread[0]).toBeGreaterThanOrEqual(0)
  })
})

describe('bandPath', () => {
  it('is a closed ribbon of two curves between the columns', () => {
    const d = bandPath({ y0: 10, y1: 50, width: 20 }, 10, 90)
    expect(d).toBe('M10 10C50 10 50 50 90 50L90 70C50 70 50 30 10 30Z')
  })
})
