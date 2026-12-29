import { TagChip } from './TagChip'
import styles from './tagging.module.css'
import type { Tag } from './tagsApi'

export type TagFilterProps = {
  tags: Tag[]
  /** 고른 코드 하나. 없으면 null. `tags` 에 없는 코드면 눌린 단추가 없어 풀 수 없다 — 앱이 null 로 바꿔 준다 */
  value: string | null
  /** 고른 것을 다시 누르면 null */
  onChange: (code: string | null) => void
  /** 줄의 낭독 이름 */
  label?: string
}

/** 목록 위 한 줄 거르기 — 넘치면 줄 안에서만 옆으로 밀린다 */
export function TagFilter({ tags, value, onChange, label = 'Filter by tag' }: TagFilterProps) {
  if (tags.length === 0) return null
  return (
    <div role="group" aria-label={label} className={styles.filter}>
      {tags.map((tag) => {
        const pressed = tag.code === value
        return (
          <TagChip
            key={tag.code}
            tag={tag}
            pressed={pressed}
            onPress={() => onChange(pressed ? null : tag.code)}
          />
        )
      })}
    </div>
  )
}
