import { FilterChip, Icon } from '@skeleton/ui'
import type { Tag } from './tagsApi'

type Props = { tag: Tag; pressed: boolean; onPress: () => void; blockedBy?: string }

/** 고르는 알약 — 고른 것은 색과 함께 체크 그림으로도 알린다(안쪽 전용) */
export function TagChip({ tag, pressed, onPress, blockedBy }: Props) {
  return (
    <FilterChip
      pressed={pressed}
      onClick={onPress}
      aria-disabled={blockedBy !== undefined}
      aria-describedby={blockedBy}
    >
      {pressed && <Icon name="check" size={12} />}
      {tag.label}
    </FilterChip>
  )
}
