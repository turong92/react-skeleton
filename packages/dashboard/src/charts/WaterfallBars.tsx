import { formatMoney, Tooltip } from '@skeleton/ui'
import { useId } from 'react'
import type { DashboardLabels } from '../labels'
import type { DashboardWaterfallCurrency, DashboardWaterfallPart } from '../types'
import { waterfallBars, type WaterfallSegment } from './waterfall'
import styles from './WaterfallBars.module.css'

export type WaterfallBarsProps = {
  bridge: DashboardWaterfallCurrency
  labels: Pick<DashboardLabels, 'waterfall' | 'waterfallSteps' | 'currencySuffix'>
  locale?: string
}

/**
 * 겹의 무늬 - 확정은 꽉 찬 막대, 정산 전은 빗금, 수수료를 안 알려 주는 결제사는 격자 빗금(색만으로 가르지 않는다).
 * 처음 보는 겹 키는 「모름」(정산 전과 같은 빗금)으로 — 확정처럼 보이지 않게.
 */
type Pattern = 'solid' | 'hatch' | 'cross'
const kindOf = (part: DashboardWaterfallPart) =>
  part.key.startsWith('unreported.') ? 'unreported' : part.key === 'settled' ? 'settled' : 'pending'
const patternOf = {
  settled: 'solid',
  pending: 'hatch',
  unreported: 'cross',
} as const satisfies Record<string, Pattern>

const BAR = 0.6 // 칸 너비 중 막대 몫

/**
 * 매출 계단 막대 - SVG 로 직접 그린다(차트 라이브러리 없음). 막대 위치는 `waterfallBars`(순수 함수), 0 선 아래로도 내려간다.
 * 마지막 합계 막대는 겹(`parts`)으로 나뉘고, 겹마다 무늬가 다르며 짚으면 사유가 툴팁으로 뜬다. 같은 사유는 아래 범례에 글자로도 남는다(터치에는 툴팁이 없다).
 * 단계 이름 · 금액은 막대 아래 목록(낭독기는 이것을 읽는다 — 막대는 숨긴다).
 */
export function WaterfallBars({ bridge, labels, locale }: WaterfallBarsProps) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, '')
  const { bars, min, max } = waterfallBars(bridge.steps)
  const money = (amount: number) =>
    formatMoney(amount, bridge.currency, { locale, currencySuffix: labels.currencySuffix })
  const name = (key: string, label: string) => labels.waterfallSteps[key] ?? label
  const top = (value: number) => ((max - value) / (max - min)) * 100
  const box = (index: number, a: number, b: number) => ({
    x: ((index + (1 - BAR) / 2) / bars.length) * 100,
    y: top(Math.max(a, b)),
    width: (BAR / bars.length) * 100,
    height: Math.max(0.5, top(Math.min(a, b)) - top(Math.max(a, b))),
  })
  const reason = (part: WaterfallSegment) => {
    const kind = kindOf(part)
    if (kind === 'pending') return labels.waterfall.pending(money(part.amount))
    if (kind === 'unreported') return labels.waterfall.unreported(part.label, money(part.amount))
    return labels.waterfall.settled(money(part.amount))
  }
  const fill = (pattern: Pattern) => (pattern === 'solid' ? undefined : `url(#${id}-${pattern})`)
  const total = bars.find((bar) => bar.parts?.length)
  const totalIndex = total ? bars.indexOf(total) : -1
  // 겹이 0 위아래로 갈리면 막대 끝이 합계가 아니다 - 합계 높이에 가는 표시선
  const split = total?.parts?.some((part) => part.amount < 0)
  const mark = total && split ? box(totalIndex, total.to, total.to) : null

  return (
    <figure className={styles.figure}>
      <div className={styles.chart}>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <pattern
              id={`${id}-hatch`}
              width="3"
              height="3"
              patternUnits="userSpaceOnUse"
              patternTransform="rotate(45)"
            >
              <line className={styles.stroke} x1="0" y1="0" x2="0" y2="3" />
            </pattern>
            <pattern id={`${id}-cross`} width="3" height="3" patternUnits="userSpaceOnUse">
              <path className={styles.stroke} d="M0 0L3 3M3 0L0 3" />
            </pattern>
          </defs>
          <line className={styles.zero} data-zero="" x1="0" x2="100" y1={top(0)} y2={top(0)} />
          {bars.map((bar, index) =>
            bar.parts?.length ? (
              bar.parts.map((part) => {
                const pattern = patternOf[kindOf(part)]
                return (
                  <rect
                    key={part.key}
                    {...box(index, part.from, part.to)}
                    className={styles.part}
                    data-part={kindOf(part)}
                    data-pattern={pattern}
                    fill={fill(pattern)}
                    vectorEffect="non-scaling-stroke"
                  />
                )
              })
            ) : (
              <rect
                key={bar.key}
                {...box(index, bar.from, bar.to)}
                className={styles.bar}
                data-kind={bar.kind}
                data-down={bar.to < bar.from ? 'true' : undefined}
              />
            ),
          )}
          {mark && (
            <line
              className={styles.total}
              data-total=""
              x1={mark.x - mark.width * 0.1}
              x2={mark.x + mark.width * 1.1}
              y1={mark.y}
              y2={mark.y}
            />
          )}
        </svg>
        {total?.parts?.map((part) => {
          const { x, y, width, height } = box(totalIndex, part.from, part.to)
          const text = reason(part)
          return (
            <div
              key={part.key}
              className={styles.hit}
              style={{ left: `${x}%`, top: `${y}%`, width: `${width}%`, height: `${height}%` }}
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
          )
        })}
      </div>
      <ol className={styles.steps} aria-label={labels.waterfall.chart(bridge.currency)}>
        {bars.map((bar) => (
          <li key={bar.key} className={styles.step} data-kind={bar.kind}>
            <span>{name(bar.key, bar.label)}</span>
            <b>{money(bar.amount)}</b>
          </li>
        ))}
      </ol>
      {total?.parts && (
        <ul className={styles.legend} aria-label={name(total.key, total.label)}>
          {total.parts.map((part) => (
            <li key={part.key}>
              <svg className={styles.swatch} viewBox="0 0 12 12" aria-hidden="true">
                <rect
                  x="0.5"
                  y="0.5"
                  width="11"
                  height="11"
                  className={styles.part}
                  data-pattern={patternOf[kindOf(part)]}
                  fill={fill(patternOf[kindOf(part)])}
                />
              </svg>
              {reason(part)}
            </li>
          ))}
        </ul>
      )}
    </figure>
  )
}
