import { Tooltip } from '@skeleton/ui'
import { formatCount } from '../format'
import type { DashboardLabels } from '../labels'
import { HEAT_LEVELS, heatAverages, heatLevel, weekdayNames } from './heat'
import styles from './HeatGrid.module.css'

export type HeatGridProps = {
  /** 7 × 24 합(행 0 = 월요일) - 없으면(받는 중) 툴팁 · 표 없이 빈 틀만 */
  totals?: number[][]
  /** 7 × 24 그 칸에 든 시간 수 - 0 은 빈 칸 */
  hours?: number[][]
  /** 표의 제목(화면 읽기) */
  caption: string
  locale?: string
  labels: Pick<DashboardLabels, 'heatmap'>
}

const HOURS = Array.from({ length: 24 }, (_, h) => h)
const EMPTY: null[][] = Array.from({ length: 7 }, () => Array<null>(24).fill(null))
const average = (value: number, locale?: string) =>
  new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(value)

/**
 * 요일 × 시간 칸 - 눈으로는 강조색 하나의 농도 5단(마우스를 올리면 칸 툴팁). 색 판은 화면 읽기에서 숨기고,
 * 값은 「표로 보기」(`<details>`) 안의 평균 표(행 = 시, 열 = 요일)로 키보드 · 터치 · 화면 읽기에 준다 - 168칸을 탭 순서에 넣지 않는다.
 * 칸 평균 = 합 ÷ 시간 수로 칠하고(요일마다 든 횟수가 달라도 기울지 않는다), 시간이 0 인 칸은 비운다.
 */
export function HeatGrid({ totals, hours, caption, locale, labels }: HeatGridProps) {
  const filled = totals && hours ? { totals, hours } : null
  const averages = filled ? heatAverages(filled.totals, filled.hours) : EMPTY
  const max = Math.max(0, ...averages.flat().map((value) => value ?? 0))
  const days = weekdayNames(locale)
  const text = (value: number | null) => (value === null ? '-' : average(value, locale))
  return (
    <div className={styles.wrap}>
      <table className={styles.grid} aria-hidden="true">
        <thead>
          <tr>
            <td className={styles.corner} />
            {HOURS.map((h) => (
              <th key={h} className={styles.hour}>
                {h % 6 === 0 ? labels.heatmap.hour(h) : null}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {averages.map((row, d) => (
            <tr key={d}>
              <th className={styles.day}>{days[d]}</th>
              {row.map((value, h) => {
                const swatch = (aria?: object) => (
                  <span
                    {...aria}
                    className={styles.swatch}
                    data-level={heatLevel(value, max) ?? 'empty'}
                  />
                )
                if (!filled)
                  return (
                    <td key={h} className={styles.cell}>
                      {swatch()}
                    </td>
                  )
                const hour = labels.heatmap.hour(h)
                const tip =
                  value === null
                    ? labels.heatmap.emptyCell(days[d], hour)
                    : labels.heatmap.cell(
                        days[d],
                        hour,
                        average(value, locale),
                        filled.hours[d][h],
                        formatCount(filled.totals[d][h], locale),
                      )
                return (
                  <td key={h} className={styles.cell}>
                    <Tooltip content={tip}>{swatch}</Tooltip>
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <div className={styles.legend} aria-hidden="true">
        <span>{labels.heatmap.fewer}</span>
        {Array.from({ length: HEAT_LEVELS + 1 }, (_, level) => (
          <span key={level} className={styles.swatch} data-level={level} />
        ))}
        <span>{labels.heatmap.more}</span>
      </div>
      {filled && (
        <details className={styles.table}>
          <summary>{labels.heatmap.table}</summary>
          <table>
            <caption className={styles.srOnly}>{caption}</caption>
            <thead>
              <tr>
                <td />
                {days.map((day) => (
                  <th key={day} scope="col">
                    {day}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {HOURS.map((h) => (
                <tr key={h}>
                  <th scope="row">{labels.heatmap.hour(h)}</th>
                  {averages.map((row, d) => (
                    <td key={d}>{text(row[h])}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </details>
      )}
    </div>
  )
}
