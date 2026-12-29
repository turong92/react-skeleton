import { Badge } from '@skeleton/ui'
import type { ReactNode } from 'react'
import styles from './tagging.module.css'
import type { Tag } from './tagsApi'

export type TagListProps = {
  tags: Tag[]
  /** 태그마다 링크를 만든다(예: `@skeleton/ui/router` 의 `LinkButton`). 없으면 눌리지 않는 글자 */
  renderLink?: (tag: Tag) => ReactNode
  /** 목록의 낭독 이름 */
  label?: string
}

/** 대상에 달린 태그. 하나도 없으면 아무것도 그리지 않는다 */
export function TagList({ tags, renderLink, label = 'Tags' }: TagListProps) {
  if (tags.length === 0) return null
  return (
    <ul aria-label={label} className={styles.list}>
      {tags.map((tag) => (
        <li key={tag.code}>{renderLink ? renderLink(tag) : <Badge>{tag.label}</Badge>}</li>
      ))}
    </ul>
  )
}
