import { Tooltip } from '@skeleton/ui'
import { formatCount, formatPercent } from '../format'
import type { DashboardLabels } from '../labels'
import type { DashboardFlow, DashboardFlowNode } from '../types'
import { bandPath, flowLayout, spreadLabels } from './flow'
import styles from './FlowDiagram.module.css'

export type FlowDiagramProps = {
  flow: DashboardFlow
  labels: Pick<DashboardLabels, 'flow' | 'flowNodes' | 'funnelSteps'>
  locale?: string
}

const NODE = 3 // 노드 막대 너비(가로 100 중)
const LABEL_GAP = 9 // 라벨 사이 최소 간격(세로 100 중, 220px 높이에서 글자 한 줄쯤)
const pct = (value: number) => `${value}%`

/**
 * 유입 흐름도 - 왼쪽 출처, 오른쪽 어디까지 갔나, 노드 높이 ∝ 사람, 띠 두께 ∝ 사람(`flowLayout`). SVG 로 직접 그린다(차트 라이브러리 없음).
 * 띠는 강조색 하나의 농도로만 칠한다(멀리 간 단계일수록 진하게) — 색으로 가르지 않고, 띠마다 짚으면 툴팁(출발 → 도착 · 수 · 출발 대비 %),
 * 같은 글자가 아래 「표로 보기」에도 있다(터치 · 낭독기). 노드 이름은 서버 영어 대신 `flowNodes` · `funnelSteps` 로.
 */
export function FlowDiagram({ flow, labels, locale }: FlowDiagramProps) {
  const { left, right, bands } = flowLayout(flow)
  const reached = flow.nodes.filter((n) => n.column === 'reached')
  const name = (node: DashboardFlowNode) => {
    const own = labels.flowNodes[node.id]
    if (own) return own
    const index = reached.indexOf(node)
    // 첫 단계 노드는 묶음(가입만) — 그 뒤 단계는 「~까지」
    if (index <= 0) return node.label
    const key = node.id.slice('reached:'.length)
    return labels.flow.upTo(labels.funnelSteps[key] ?? node.label)
  }
  const names = new Map(flow.nodes.map((n) => [n.id, name(n)]))
  const sourceValue = new Map(left.map((n) => [n.id, n.value]))
  const depth = new Map(right.map((n, i) => [n.id, right.length > 1 ? i / (right.length - 1) : 1]))
  const rows = bands.map((band) => {
    const from = names.get(band.from) ?? band.from
    const to = names.get(band.to) ?? band.to
    const rate = formatPercent(
      (band.value / (sourceValue.get(band.from) ?? band.value)) * 100,
      locale,
    )
    const count = formatCount(band.value, locale)
    return { band, from, to, count, rate, text: labels.flow.link(from, to, count, rate) }
  })
  const side = (nodes: typeof left, className: string) => {
    const tops = spreadLabels(
      nodes.map((node) => node.y + node.height / 2),
      LABEL_GAP,
    )
    return (
      <ol className={className} aria-hidden>
        {nodes.map((node, i) => (
          <li key={node.id} style={{ top: pct(tops[i]) }}>
            <span>{names.get(node.id)}</span>
            <span className={styles.count}>{formatCount(node.value, locale)}</span>
          </li>
        ))}
      </ol>
    )
  }

  return (
    <figure className={styles.figure}>
      <div className={styles.heads} aria-hidden>
        <span>{labels.flow.source}</span>
        <span>{labels.flow.reached}</span>
      </div>
      <div className={styles.body}>
        {side(left, styles.left)}
        <div className={styles.chart}>
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
            {rows.map(({ band }) => (
              <path
                key={`${band.from}>${band.to}`}
                className={styles.band}
                d={bandPath(band, NODE, 100 - NODE)}
                style={{ fillOpacity: 0.2 + 0.45 * (depth.get(band.to) ?? 1) }}
              />
            ))}
            {[
              ...left.map((n) => [n, 0] as const),
              ...right.map((n) => [n, 100 - NODE] as const),
            ].map(([node, x]) => (
              <rect
                key={node.id}
                className={styles.node}
                x={x}
                y={node.y}
                width={NODE}
                height={Math.max(node.height, 0.5)}
                data-empty={node.value === 0 || undefined}
              />
            ))}
          </svg>
          {rows.map(({ band, text }) => (
            <div
              key={`${band.from}>${band.to}`}
              className={styles.hit}
              style={{ top: pct((band.y0 + band.y1) / 2), height: pct(band.width) }}
            >
              <Tooltip content={text} delayMs={0}>
                {(aria) => (
                  <span
                    {...aria}
                    className={styles.target}
                    role="img"
                    aria-label={text}
                    tabIndex={0}
                  />
                )}
              </Tooltip>
            </div>
          ))}
        </div>
        {side(right, styles.right)}
      </div>
      <details className={styles.table}>
        <summary>{labels.flow.table}</summary>
        <table>
          <caption className={styles.caption}>{labels.flow.chart}</caption>
          <thead>
            <tr>
              <th scope="col">{labels.flow.source}</th>
              <th scope="col">{labels.flow.reached}</th>
              <th scope="col">{labels.flow.people}</th>
              <th scope="col">{labels.flow.share}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ band, from, to, count, rate }) => (
              <tr key={`${band.from}>${band.to}`}>
                <td>{from}</td>
                <td>{to}</td>
                <td>{count}</td>
                <td>{rate}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  )
}
