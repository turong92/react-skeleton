import type { JobStatus } from '../types'

/** 화면의 모든 문구 - 기본 영어(`labels.en.ts`), 한국어는 `koJobQueueLabels`. 일부만 넘기면 나머지는 기본값 */
export type JobQueueLabels = {
  loading: string
  loadFailed: string
  retry: string
  errors: {
    /** DEAD 가 아닌 작업을 다시 시도(409) */
    notRetryable: string
    notFound: string
    forbidden: string
    /** 목록 조회의 404 - 서버에서 이 도구가 꺼져 있음 */
    notEnabled: string
    generic: string
  }
  status: Record<JobStatus, string>
  list: {
    caption: string
    empty: string
    filterStatus: string
    allStatuses: string
    filterType: string
    apply: string
    columns: {
      id: string
      type: string
      status: string
      attempts: string
      nextRun: string
      open: string
    }
    open: string
    openTitle: (id: number) => string
    pagination: { label: string; previous: string; next: string; page: (n: number) => string }
  }
  detail: {
    /** 상세의 속성 칸 이름 */
    facts: string
    type: string
    status: string
    attempts: string
    nextRun: string
    created: string
    updated: string
    lane: string
    logContext: string
    lastError: string
    noError: string
    retry: string
  }
}
