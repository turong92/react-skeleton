import type { ReactNode } from 'react'
import { Button } from '../Button/Button'
import styles from './FilterChip.module.css'

export type FilterChipProps = {
  pressed: boolean
  onClick: () => void
  /** 걸러 낸 개수 */
  count?: number
  /** 지금은 못 누름 — 초점은 남아 이유(`aria-describedby`)를 읽을 수 있고, 눌러도 `onClick` 은 불리지 않는다 */
  'aria-disabled'?: boolean
  /** 못 누르는 이유 같은 설명의 id */
  'aria-describedby'?: string
  children: ReactNode
}

/** 목록 거르기 알약 — 눌림은 `aria-pressed`. `Badge` 는 상태 표시라 눌리지 않는다 */
export function FilterChip({
  pressed,
  onClick,
  count,
  'aria-disabled': blocked = false,
  'aria-describedby': describedBy,
  children,
}: FilterChipProps) {
  return (
    <Button
      variant={pressed ? 'primary' : 'secondary'}
      size="sm"
      aria-pressed={pressed}
      aria-disabled={blocked || undefined}
      aria-describedby={describedBy}
      className={styles.chip}
      onClick={blocked ? undefined : onClick}
    >
      {children}
      {count !== undefined && <span className={styles.count}>{count}</span>}
    </Button>
  )
}
