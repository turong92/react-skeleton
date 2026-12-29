export type TagPickerLabels = {
  /** 고른 수 */
  count(selected: number, max: number): string
  /** 상한에 닿아 나머지를 못 누르는 이유. `over` 는 상한을 넘긴 수(딱 닿았으면 0) */
  limit(max: number, over: number): string
}

export const defaultTagPickerLabels: TagPickerLabels = {
  count: (selected, max) => `${selected} of ${max} selected.`,
  limit: (max, over) =>
    over > 0 ? `Remove ${over} to get down to ${max}.` : 'Remove one to pick another.',
}

export const koTagPickerLabels: TagPickerLabels = {
  count: (selected, max) => `${max}개 중 ${selected}개 골랐어요.`,
  limit: (max, over) =>
    over > 0
      ? `${max}개까지 고를 수 있으니 ${over}개를 빼 주세요.`
      : '다른 태그를 고르려면 하나를 빼 주세요.',
}
