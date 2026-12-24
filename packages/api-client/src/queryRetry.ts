const MAX_RETRIES = 3

const statusOf = (error: unknown) =>
  (error as { apiError?: { status?: number } } | null)?.apiError?.status

/**
 * TanStack Query 의 `retry` 에 그대로 꽂는다 — 4xx(`ApiRequestError` 의 status 400~499)는 다시 불러도 같은 답이라 재시도하지 않고,
 * 그 밖(5xx · 네트워크)은 기본값처럼 3번까지 다시 부른다. `createQueryClient` 가 쿼리 기본값으로 쓴다.
 */
export function retryUnlessClientError(failureCount: number, error: unknown): boolean {
  const status = statusOf(error)
  // 408 · 429 도 멈춘다: 즉시 재시도는 과부하를 키우고 `Retry-After` 를 따르는 재시도는 `createApiClient` 의 `retry` 옵션 몫이다
  if (typeof status === 'number' && status >= 400 && status <= 499) return false
  return failureCount < MAX_RETRIES
}

/**
 * 쿼리 · 뮤테이션이 `meta.quietStatuses` 로 「정상으로 칠」 상태 코드를 적었고 이 오류가 그것인가 — 앱의 `createQueryClient` 가 전역 토스트에서 뺀다.
 * 예: legal 모듈이 없는 백엔드의 404 · 401 은 오류가 아니라 「그 기능이 없다」, 화면이 칸 아래에서 말하는 409 · 429.
 */
export function isQuietError(error: unknown, meta: Record<string, unknown> | undefined): boolean {
  const quiet = meta?.quietStatuses
  const status = statusOf(error)
  return Array.isArray(quiet) && status !== undefined && quiet.includes(status)
}
