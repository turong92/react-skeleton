import { useContext, type ReactNode } from 'react'
import styles from './DescriptionList.module.css'
import { StackedContext } from './stackedContext'

export type DescriptionItem = { key: string; label: string; value: ReactNode }

export type DescriptionListProps = { items: DescriptionItem[] }

/** 이름 — 값 목록(상세 화면의 속성). `DetailLayout` 옆 칸에서는 이름을 값 위에 쌓는다 */
export function DescriptionList({ items }: DescriptionListProps) {
  const stacked = useContext(StackedContext)
  return (
    <dl className={[styles.list, stacked && styles.stacked].filter(Boolean).join(' ')}>
      {items.map((item) => (
        <div key={item.key} className={styles.row}>
          <dt className={styles.label}>{item.label}</dt>
          <dd className={styles.value}>{item.value}</dd>
        </div>
      ))}
    </dl>
  )
}
