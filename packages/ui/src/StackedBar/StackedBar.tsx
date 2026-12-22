import { Stat } from '../Stat/Stat'
import { StatGroup } from '../Stat/StatGroup'
import styles from './StackedBar.module.css'

export type StackedBarSegment = {
  label: string
  value: number
  /** 색 — 강조색 명도 셋(기본 `accent`), 중립, 경고 */
  tone?: 'accent' | 'accent-mid' | 'accent-soft' | 'neutral' | 'warning'
}

export type StackedBarProps = {
  /** 막대 이름 — 낭독기는 「이름: 칸 값, …」으로 읽는다 */
  label: string
  segments: readonly StackedBarSegment[]
}

/** 부분/전체 — 얇은 비율 막대 하나와 범례(색 견본 · 이름 · 숫자). 값이 0 인 칸은 범례에만 남는다 */
export function StackedBar({ label, segments }: StackedBarProps) {
  const spoken = segments.map((segment) => `${segment.label} ${segment.value}`).join(', ')
  return (
    <div className={styles.stacked}>
      <div className={styles.bar} role="img" aria-label={`${label}: ${spoken}`}>
        {segments
          .filter((segment) => segment.value > 0)
          .map((segment) => (
            <span
              key={segment.label}
              className={styles.part}
              data-tone={segment.tone ?? 'accent'}
              style={{ flexGrow: segment.value }}
            />
          ))}
      </div>
      <StatGroup>
        {segments.map((segment) => (
          <Stat
            key={segment.label}
            label={
              <>
                <span className={styles.swatch} data-tone={segment.tone ?? 'accent'} aria-hidden />
                {segment.label}
              </>
            }
            value={segment.value}
          />
        ))}
      </StatGroup>
    </div>
  )
}
