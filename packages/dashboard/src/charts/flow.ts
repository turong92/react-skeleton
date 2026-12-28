import type { DashboardFlow, DashboardFlowNode } from '../types'

/** 열 하나 안의 노드 — y · height 는 열 높이(기본 100) 단위 */
export type FlowNodeBox = DashboardFlowNode & { value: number; y: number; height: number }

/** 띠 하나 — y0 는 출발 노드 안 윗변, y1 은 도착 노드 안 윗변, width 는 두께(∝ 사람 수) */
export type FlowBand = {
  from: string
  to: string
  value: number
  y0: number
  y1: number
  width: number
}

export type FlowLayout = { left: FlowNodeBox[]; right: FlowNodeBox[]; bands: FlowBand[] }

/**
 * 두 열 흐름도 배치. 노드 값 = 그 노드의 띠 합(출처는 나가는 띠, 단계는 들어오는 띠), 노드 높이 ∝ 값,
 * 노드 높이 합 + 틈 = `height`(두 열 모두). 값 0 노드는 높이 0 으로 자리만 둔다. 0 이하 · 모르는 노드의 띠는 버린다.
 * 띠는 출발 노드 안에서 받은 순서대로, 도착 노드 안에서 출발 노드 순서대로 쌓는다.
 */
export function flowLayout(flow: DashboardFlow, height = 100, gap = 4): FlowLayout {
  const sources = flow.nodes.filter((n) => n.column === 'source')
  const steps = flow.nodes.filter((n) => n.column === 'reached')
  const sourceIds = new Set(sources.map((n) => n.id))
  const stepIds = new Set(steps.map((n) => n.id))
  const links = flow.links.filter((l) => l.value > 0 && sourceIds.has(l.from) && stepIds.has(l.to))
  const total = links.reduce((sum, l) => sum + l.value, 0)

  // 한 사람의 높이는 두 열이 같다 — 노드가 많은 열이 틈 `gap` 으로 차고, 적은 열은 남는 자리를 틈으로 나눈다
  const most = Math.max(sources.length, steps.length, 1)
  const perPerson = total > 0 ? (height - gap * (most - 1)) / total : 0
  const column = (nodes: DashboardFlowNode[], valueOf: (id: string) => number): FlowNodeBox[] => {
    const spare = nodes.length > 1 ? (height - total * perPerson) / (nodes.length - 1) : 0
    const between = total > 0 ? spare : gap
    let y = 0
    return nodes.map((node) => {
      const value = valueOf(node.id)
      const box = { ...node, value, y, height: value * perPerson }
      y += box.height + between
      return box
    })
  }
  const sumOf = (pick: (l: (typeof links)[number]) => string) => (id: string) =>
    links.filter((l) => pick(l) === id).reduce((sum, l) => sum + l.value, 0)
  const left = column(
    sources,
    sumOf((l) => l.from),
  )
  const right = column(
    steps,
    sumOf((l) => l.to),
  )
  if (total === 0) return { left, right, bands: [] }

  const outY = new Map(left.map((n) => [n.id, n.y]))
  const inY = new Map(right.map((n) => [n.id, n.y]))
  const order = new Map(sources.map((n, i) => [n.id, i]))
  const placed = links.map((l) => {
    const width = l.value * perPerson
    const y0 = outY.get(l.from) ?? 0
    outY.set(l.from, y0 + width)
    return { from: l.from, to: l.to, value: l.value, y0, y1: 0, width }
  })
  // 도착 쪽은 출발 노드 순서대로 쌓아야 띠가 서로 덜 꼬인다
  const inOrder = [...placed].sort((a, b) => (order.get(a.from) ?? 0) - (order.get(b.from) ?? 0))
  for (const band of inOrder) {
    band.y1 = inY.get(band.to) ?? 0
    inY.set(band.to, band.y1 + band.width)
  }
  return { left, right, bands: placed }
}

/**
 * 노드 라벨 자리(가운데 y, 위에서 아래 순) — 앞 라벨과 `minGap` 보다 가까우면 아래로 밀고,
 * 밀다가 `max` 를 넘으면 끝에서부터 위로 되민다(작은 노드가 이어져 글자가 포개지지 않게).
 */
export function spreadLabels(centers: number[], minGap: number, max = 100): number[] {
  const out = [...centers]
  for (let i = 1; i < out.length; i++) out[i] = Math.max(out[i], out[i - 1] + minGap)
  for (let i = out.length - 1; i >= 0; i--) {
    const limit = i === out.length - 1 ? max : out[i + 1] - minGap
    out[i] = Math.max(0, Math.min(out[i], limit))
  }
  return out
}

const n = (value: number) => Math.round(value * 100) / 100

/** 띠 모양 — 위 곡선으로 가서 도착 쪽을 내려오고 아래 곡선으로 돌아오는 닫힌 도형 */
export function bandPath(
  band: Pick<FlowBand, 'y0' | 'y1' | 'width'>,
  x0: number,
  x1: number,
): string {
  const xm = n((x0 + x1) / 2)
  const [t0, t1, b0, b1] = [band.y0, band.y1, band.y0 + band.width, band.y1 + band.width].map(n)
  return `M${x0} ${t0}C${xm} ${t0} ${xm} ${t1} ${x1} ${t1}L${x1} ${b1}C${xm} ${b1} ${xm} ${b0} ${x0} ${b0}Z`
}
