import type { DashboardWaterfallStep } from '../types'

/** 겹 하나의 위치 — 0 에서부터 쌓는다(`from` → `to`) */
export type WaterfallSegment = {
  key: string
  label: string
  amount: number
  from: number
  to: number
}

/** 막대 하나의 위치 — `from` · `to` 는 금액 축의 값(위아래 순서는 그리는 쪽이 정한다) */
export type WaterfallBar = {
  key: string
  label: string
  kind: DashboardWaterfallStep['kind']
  amount: number
  from: number
  to: number
  parts: WaterfallSegment[] | null
}

export type WaterfallGeometry = { bars: WaterfallBar[]; min: number; max: number }

/**
 * 계단 막대의 위치 — `START` · `SUBTOTAL` · `TOTAL` 은 0 에서 서고 누계를 서버가 준 값으로 다시 맞춘다(금액이 어긋난 줄이 있어도 다리가 닫힌다),
 * `DELTA` 는 누계에서 떠서 누계를 옮긴다(음수는 아래로). 합계의 `parts` 는 주어진 순서대로 양수는 0 위로, 음수는 0 아래로 쌓는다(합 = 합계). 축은 늘 0 을 품는다.
 */
export function waterfallBars(steps: readonly DashboardWaterfallStep[]): WaterfallGeometry {
  let running = 0
  const bars = steps.map((step): WaterfallBar => {
    const from = step.kind === 'DELTA' ? running : 0
    const to = from + step.amount
    running = to
    // 양수 겹은 0 에서 위로, 음수 겹(그 기간에 돌려준 몫이 더 큼)은 0 에서 아래로 따로 쌓는다 - 서로 겹치지 않는다
    let up = 0
    let down = 0
    const parts =
      step.parts?.map((part) => {
        const from = part.amount < 0 ? down : up
        const segment = { ...part, from, to: from + part.amount }
        if (part.amount < 0) down = segment.to
        else up = segment.to
        return segment
      }) ?? null
    return {
      key: step.key,
      label: step.label,
      kind: step.kind,
      amount: step.amount,
      from,
      to,
      parts,
    }
  })
  const ends = bars.flatMap((b) => [b.from, b.to, ...(b.parts?.map((p) => p.to) ?? [])])
  const min = Math.min(0, ...ends)
  const max = Math.max(0, ...ends)
  return { bars, min, max: max === min ? min + 1 : max }
}
