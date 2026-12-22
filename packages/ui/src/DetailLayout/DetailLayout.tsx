import type { ReactNode } from 'react'
import { StackedContext } from '../DescriptionList/stackedContext'
import styles from './DetailLayout.module.css'

export type DetailLayoutProps = {
  /** 본문 */
  children: ReactNode
  /** 오른쪽 속성 칸(보통 `DescriptionList`) */
  aside: ReactNode
  /** 속성 칸의 이름 */
  asideLabel: string
}

/** 상세 화면 — 본문 + 오른쪽 속성 칸. 화면이 좁으면 속성 칸이 아래로 내려간다 */
export function DetailLayout({ children, aside, asideLabel }: DetailLayoutProps) {
  return (
    <div className={styles.layout}>
      <div className={styles.body}>{children}</div>
      <aside className={styles.aside} aria-label={asideLabel}>
        <StackedContext.Provider value={true}>{aside}</StackedContext.Provider>
      </aside>
    </div>
  )
}
