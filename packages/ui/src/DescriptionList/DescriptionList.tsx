import type { ReactNode } from 'react'
import styles from './DescriptionList.module.css'

export type DescriptionItem = { key: string; label: string; value: ReactNode }

export type DescriptionListProps = { items: DescriptionItem[] }

/** 이름 — 값 목록(상세 화면의 속성) */
export function DescriptionList({ items }: DescriptionListProps) {
  return (
    <dl className={styles.list}>
      {items.map((item) => (
        <div key={item.key} className={styles.row}>
          <dt className={styles.label}>{item.label}</dt>
          <dd className={styles.value}>{item.value}</dd>
        </div>
      ))}
    </dl>
  )
}
