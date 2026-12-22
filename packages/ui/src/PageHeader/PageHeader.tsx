import type { ReactNode } from 'react'
import { Icon } from '../Icon/Icon'
import styles from './PageHeader.module.css'

export type PageHeaderProps = {
  /** 화면의 `h1` — 화면마다 하나 */
  title: string
  description?: string
  /** 오른쪽 액션(보통 `<Button>` 들). 좁은 화면에서는 제목 아래로 내려온다 */
  actions?: ReactNode
  /** 제목 위 자리 — 돌아가기 링크 */
  back?: ReactNode
  /** `back` 앞에 꺾쇠를 그린다 — 링크 글에 화살표(`←`)가 없을 때 켠다 */
  backIcon?: boolean
  /** 제목 옆 자리 — 상태 `<Badge>` */
  badge?: ReactNode
}

/** 돌아가기 줄만 — 제목을 아직 모르는 화면(로딩 · 오류 · 없음)에서 `PageHeader` 와 같은 모양으로 */
export type PageBackProps = Pick<PageHeaderProps, 'back' | 'backIcon'>

export function PageBack({ back, backIcon = false }: PageBackProps) {
  if (!back) return null
  return (
    <div className={styles.back}>
      {backIcon && <Icon name="chevron-left" />}
      {back}
    </div>
  )
}

/** 화면의 첫 줄: 돌아가기 · 제목 · 설명 · 액션 */
export function PageHeader(props: PageHeaderProps) {
  const { title, description, actions, back, backIcon = false, badge } = props
  return (
    <header className={styles.header}>
      <PageBack back={back} backIcon={backIcon} />
      <div className={styles.row}>
        <div className={styles.text}>
          <div className={styles.title}>
            <h1>{title}</h1>
            {badge}
          </div>
          {description && <p className={styles.description}>{description}</p>}
        </div>
        {actions && <div className={styles.actions}>{actions}</div>}
      </div>
    </header>
  )
}
