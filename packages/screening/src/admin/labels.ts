/** 화면의 모든 문구 - 기본 영어(`labels.en.ts`), 한국어는 `koScreeningLabels`. 일부만 넘기면 나머지는 기본값 */
export type ScreeningLabels = {
  loading: string
  loadFailed: string
  retry: string
  loadMore: string
  /** 「더 보기」가 실패했을 때 표 아래 한 줄(받은 줄은 그대로 둔다) */
  loadMoreFailed: string
  errors: {
    /** 더하기 400 - 낱말 길이가 설정 밖이거나 종류 이름 모양이 틀림 */
    invalidTerm: string
    alreadyGone: string
    forbidden: string
    notEnabled: string
    generic: string
  }
  terms: {
    caption: string
    empty: string
    filter: string
    allKinds: string
    columns: { kind: string; term: string; normalized: string; actions: string }
    addKind: string
    addTerm: string
    /** 종류나 낱말이 빈 채 더하기를 누르면 칸 옆에 보이는 이유 */
    emptyInput: string
    add: string
    remove: string
    removeTitle: (kind: string, term: string) => string
  }
  stats: {
    caption: string
    empty: string
    period: string
    periodOption: (days: number) => string
    columns: { day: string; kind: string; term: string; count: string }
  }
  rejections: {
    caption: string
    empty: string
    columns: { time: string; ref: string; terms: string }
    noRef: string
  }
}
