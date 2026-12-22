import type { ReactNode } from 'react'
import styles from './StatGroup.module.css'

export type StatGroupProps = {
  /** `Stat` 들 */
  children: ReactNode
}

/** 숫자 여러 개를 한 줄에 — 칸은 상자를 벗고 간격으로만 나뉘며, 모자라면 줄을 바꾼다 */
export function StatGroup({ children }: StatGroupProps) {
  return (
    <div className={styles.group} data-stat-group>
      {children}
    </div>
  )
}
