import type { ReactNode } from 'react'
import { Button } from '../Button/Button'
import styles from './FilterChip.module.css'

export type FilterChipProps = {
  pressed: boolean
  onClick: () => void
  /** 걸러 낸 개수 */
  count?: number
  children: ReactNode
}

/** 목록 거르기 알약 — 눌림은 `aria-pressed`. `Badge` 는 상태 표시라 눌리지 않는다 */
export function FilterChip({ pressed, onClick, count, children }: FilterChipProps) {
  return (
    <Button
      variant={pressed ? 'primary' : 'secondary'}
      size="sm"
      aria-pressed={pressed}
      className={styles.chip}
      onClick={onClick}
    >
      {children}
      {count !== undefined && <span className={styles.count}>{count}</span>}
    </Button>
  )
}
