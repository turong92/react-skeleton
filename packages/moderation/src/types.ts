/** 대상 상태 - 백엔드 `ModerationStatus` 그대로 */
export const MODERATION_STATUSES = ['OPEN', 'HIDDEN'] as const
export type ModerationStatus = (typeof MODERATION_STATUSES)[number]

/** 누가 가렸나 - 문턱을 넘어 자동으로(AUTO) 또는 운영자가(OPERATOR) */
export type HiddenBy = 'AUTO' | 'OPERATOR'

/** 신고 대상 하나 - `kind` 는 앱이 정한 이름(`post` · `comment` …), `id` 는 앱 쪽 id */
export type TargetRef = { kind: string; id: string }

/** 대기열 한 줄 - 열린 신고가 있는 대상 하나(`GET /queue`) */
export type QueueItem = {
  targetKind: string
  targetId: string
  openReports: number
  latestReportAt: string
  /** 사유별 열린 신고 수 */
  reasons: Record<string, number>
  /** 가장 최근 신고가 남긴 글 사본 */
  latestSnapshot: string | null
  status: ModerationStatus
  hiddenBy: HiddenBy | null
  restorable: boolean
}

/** 대상 한 줄(`GET /targets`, 처리 결과도 이 모양) - `restorable` 이 거짓이면 운영자가 풀 수 없다 */
export type ModerationTarget = {
  kind: string
  id: string
  status: ModerationStatus
  hiddenBy: HiddenBy | null
  restorable: boolean
  updatedAt: string
  updatedBy: string | null
}

/** 키셋 커서 쪽 - `nextCursor` 가 null 이면 마지막 쪽 */
export type CursorPage<T> = { items: T[]; nextCursor: string | null }

export type QueueQuery = { kind?: string; cursor?: string; limit?: number }
export type TargetsQuery = {
  status?: ModerationStatus
  kind?: string
  cursor?: string
  limit?: number
}
