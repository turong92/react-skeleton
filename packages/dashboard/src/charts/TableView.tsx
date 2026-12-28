import type { ReactNode } from 'react'
import styles from './TableView.module.css'

export type TableViewProps = {
  /** 「표로 보기」 단추 글자 */
  summary: string
  /** 표의 제목 - 화면 읽기에만(눈에는 숨김) */
  caption: string
  /** `<thead>` · `<tbody>` */
  children: ReactNode
}

/** 그림 카드 밑의 「표로 보기」 - 접힌 `<details>` 안의 표 한 장(히트맵 · 흐름도가 같이 쓴다). */
export function TableView({ summary, caption, children }: TableViewProps) {
  return (
    <details className={styles.table}>
      <summary>{summary}</summary>
      <table>
        <caption className={styles.caption}>{caption}</caption>
        {children}
      </table>
    </details>
  )
}
