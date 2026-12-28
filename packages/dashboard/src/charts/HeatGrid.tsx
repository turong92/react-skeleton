import { Tooltip } from '@skeleton/ui'
import { formatCount } from '../format'
import type { DashboardLabels } from '../labels'
import { HEAT_LEVELS, heatAverages, heatLevel, weekdayNames } from './heat'
import styles from './HeatGrid.module.css'

export type HeatGridProps = {
  /** 7 × 24 합(행 0 = 월요일) */
  totals: number[][]
  /** 7 × 24 그 칸에 든 시간 수 - 0 은 빈 칸 */
  hours: number[][]
  /** 표의 제목(화면 읽기) */
  caption: string
  locale?: string
  labels: Pick<DashboardLabels, 'heatmap'>
}

const HOURS = Array.from({ length: 24 }, (_, h) => h)
const average = (value: number, locale?: string) =>
  new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(value)

/**
 * 요일 × 시간 칸 - 진짜 `<table>`(행 = 요일, 열 = 시)이라 화면 읽기는 표로 읽고, 눈으로는 강조색 하나의 농도 5단.
 * 칸 평균 = 합 ÷ 시간 수로 칠하고(요일마다 든 횟수가 달라도 기울지 않는다), 시간이 0 인 칸은 비운다. 값은 칸 툴팁에도 있다.
 */
export function HeatGrid({ totals, hours, caption, locale, labels }: HeatGridProps) {
  const averages = heatAverages(totals, hours)
  const max = Math.max(0, ...averages.flat().map((value) => value ?? 0))
  const days = weekdayNames(locale)
  return (
    <div className={styles.wrap}>
      <table className={styles.grid}>
        <caption className={styles.srOnly}>{caption}</caption>
        <thead>
          <tr>
            <td className={styles.corner} />
            {HOURS.map((h) => (
              <th key={h} scope="col" className={styles.hour}>
                <span className={h % 6 === 0 ? undefined : styles.srOnly}>
                  {labels.heatmap.hour(h)}
                </span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {averages.map((row, d) => (
            <tr key={d}>
              <th scope="row" className={styles.day}>
                {days[d]}
              </th>
              {row.map((value, h) => {
                const hour = labels.heatmap.hour(h)
                const tip =
                  value === null
                    ? labels.heatmap.emptyCell(days[d], hour)
                    : labels.heatmap.cell(
                        days[d],
                        hour,
                        average(value, locale),
                        hours[d][h],
                        formatCount(totals[d][h], locale),
                      )
                return (
                  <td key={h} className={styles.cell}>
                    <Tooltip content={tip}>
                      {(aria) => (
                        <span
                          {...aria}
                          className={styles.swatch}
                          data-level={heatLevel(value, max) ?? 'empty'}
                        >
                          <span className={styles.srOnly}>
                            {value === null ? '-' : average(value, locale)}
                          </span>
                        </span>
                      )}
                    </Tooltip>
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
    </div>
  )
}
