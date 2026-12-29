import { mergeLabels } from '@skeleton/ui'
import { useId } from 'react'
import { defaultTagPickerLabels, type TagPickerLabels } from './labels'
import { knownTagCodes } from './knownTagCodes'
import { TagChip } from './TagChip'
import styles from './tagging.module.css'
import type { TagGroup } from './tagsApi'

export type TagPickerProps = {
  /** `createTagsApi().groups(kind)` 의 답. 아직 비어 있으면 아무것도 그리지 않는다 */
  groups: TagGroup[]
  /** 고른 코드 */
  value: string[]
  /** 사용자가 누를 때만 부른다. 코드는 목록 순서이고, 목록에서 빠진 옛 코드는 여기서 빠진다 */
  onChange: (codes: string[]) => void
  /** 고를 수 있는 수(서버 설정과 같은 값) */
  max: number
  labels?: Partial<TagPickerLabels>
}

/** 묶음별로 태그를 고른다. 상한에 닿으면 안 고른 것은 못 누르고 이유를 보인다 */
export function TagPicker({ groups, value, onChange, max, labels }: TagPickerProps) {
  const id = useId()
  const text = mergeLabels(defaultTagPickerLabels, labels)
  if (groups.every((group) => group.tags.length === 0)) return null

  const picked = knownTagCodes(groups, value)
  const full = picked.length >= max
  const toggle = (code: string) =>
    onChange(
      picked.includes(code)
        ? picked.filter((other) => other !== code)
        : knownTagCodes(groups, [...picked, code]),
    )

  return (
    <div className={styles.picker}>
      {groups.map((group) => (
        <div
          key={group.code}
          role="group"
          aria-labelledby={`${id}-${group.code}`}
          className={styles.group}
        >
          <span id={`${id}-${group.code}`} className={styles.groupName}>
            {group.label}
          </span>
          <div className={styles.chips}>
            {group.tags.map((tag) => {
              const pressed = picked.includes(tag.code)
              return (
                <TagChip
                  key={tag.code}
                  tag={tag}
                  pressed={pressed}
                  blockedBy={full && !pressed ? `${id}-status` : undefined}
                  onPress={() => toggle(tag.code)}
                />
              )
            })}
          </div>
        </div>
      ))}
      <p id={`${id}-status`} role="status" className={styles.status}>
        {text.count(picked.length, max)}
        {full && ` ${text.limit(max, picked.length - max)}`}
      </p>
    </div>
  )
}
