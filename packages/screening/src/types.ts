/** 사전의 낱말 하나 - `kind` 는 앱이 정한 사전 이름(`profanity` …), `normalized` 는 서버가 비교하려고 다듬은 꼴 */
export type ScreeningTerm = { kind: string; term: string; normalized: string }

/** 검수 통계 한 줄 - 그날 그 낱말에 걸린 수(`GET /stats`) */
export type ScreeningStat = { day: string; kind: string; term: string; count: number }

/** 거절 기록 한 줄 - `ref` 는 앱이 넘긴 참조(없을 수 있다), `terms` 는 걸린 낱말을 쉼표로 이은 글 */
export type ScreeningRejection = {
  id: number
  ref: string | null
  terms: string
  createdAt: string
}

/** 키셋 커서 쪽 - `nextCursor` 가 null 이면 마지막 쪽 */
export type CursorPage<T> = { items: T[]; nextCursor: string | null }

export type TermsQuery = { kind?: string }
export type TermRef = { kind: string; term: string }
export type StatsQuery = { days?: number }
export type RejectionsQuery = { cursor?: string; limit?: number }
