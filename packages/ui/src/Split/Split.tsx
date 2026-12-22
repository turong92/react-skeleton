import { Children, type ReactNode } from 'react'
import styles from './Split.module.css'

export type SplitProps = {
  /** 칸 — 보통 `SectionCard` 하나씩(판 안에서는 상자를 벗는다) */
  children: ReactNode
  /** 칸 폭 비율(예: `[3, 2]`). 없으면 고르게 */
  columns?: readonly number[]
}

/**
 * 판 하나를 세로 hairline 으로 나눈다 — 판이 좁으면 위아래로 쌓이고 가로 hairline 으로 나뉜다.
 * 칸을 조건부로 빼지 말 것: `false` · `null` 은 걸러져 `columns` 비율이 앞으로 밀린다(빼야 하면 `columns` 도 같이 바꾼다).
 */
export function Split({ children, columns }: SplitProps) {
  return (
    <div className={styles.split}>
      <div className={styles.cells}>
        {Children.toArray(children).map((child, index) => (
          <div key={index} className={styles.cell} style={{ flexGrow: columns?.[index] }}>
            {child}
          </div>
        ))}
      </div>
    </div>
  )
}
