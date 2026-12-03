/** 화면의 모든 문구 - 기본 영어(`labels.en.ts`), 한국어는 `koModerationLabels`. 일부만 넘기면 나머지는 기본값 */
export type ModerationLabels = {
  loading: string
  loadFailed: string
  retry: string
  loadMore: string
  /** 「더 보기」가 실패했을 때 표 아래 한 줄(받은 줄은 그대로 둔다) */
  loadMoreFailed: string
  status: { OPEN: string; HIDDEN: string }
  hiddenBy: { AUTO: string; OPERATOR: string }
  errors: {
    notRestorable: string
    alreadyHandled: string
    forbidden: string
    notEnabled: string
    generic: string
  }
  queue: {
    caption: string
    empty: string
    columns: {
      target: string
      reports: string
      reasons: string
      snapshot: string
      status: string
      actions: string
    }
    noSnapshot: string
    reasonCount: (reason: string, count: number) => string
    uphold: string
    dismiss: string
    upholdTitle: (kind: string, id: string) => string
    dismissTitle: (kind: string, id: string) => string
  }
  targets: {
    caption: string
    empty: string
    filter: string
    allStatuses: string
    columns: { target: string; status: string; updated: string; actions: string }
    updatedBy: (who: string) => string
    hide: string
    unhide: string
    hideTitle: (kind: string, id: string) => string
    unhideTitle: (kind: string, id: string) => string
    notRestorable: string
  }
}
