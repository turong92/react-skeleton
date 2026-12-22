import type { ReactNode } from 'react'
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
  /** 묶음 이름 — 낭독기는 이 이름 아래 범례의 이름 · 값을 읽는다(막대는 숨긴다) */
  label: string
  segments: readonly StackedBarSegment[]
  /** 범례 숫자 표시 — 기본은 천 단위 구분(`1,234`) */
  formatValue?: (value: number) => ReactNode
}

const defaultFormat = (value: number) => value.toLocaleString()

/** 부분/전체 — 얇은 비율 막대 하나와 범례(색 견본 · 이름 · 숫자). 값이 0 인 칸은 범례에만 남는다 */
export function StackedBar({ label, segments, formatValue = defaultFormat }: StackedBarProps) {
  return (
    <div className={styles.stacked} role="group" aria-label={label}>
      <div className={styles.bar} aria-hidden="true">
        {segments
          .filter((segment) => segment.value > 0)
          .map((segment, index) => (
            <span
              key={`${index}-${segment.label}`}
              className={styles.part}
              data-tone={segment.tone ?? 'accent'}
              style={{ flexGrow: segment.value }}
            />
          ))}
      </div>
      <StatGroup>
        {segments.map((segment, index) => (
          <Stat
            key={`${index}-${segment.label}`}
            label={
              <>
                <span className={styles.swatch} data-tone={segment.tone ?? 'accent'} aria-hidden />
                {segment.label}
              </>
            }
            value={formatValue(segment.value)}
          />
        ))}
      </StatGroup>
    </div>
  )
}
