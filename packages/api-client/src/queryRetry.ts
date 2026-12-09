const MAX_RETRIES = 3

/**
 * TanStack Query 의 `retry` 에 그대로 꽂는다 — 4xx(`ApiRequestError` 의 status 400~499)는 다시 불러도 같은 답이라 재시도하지 않고,
 * 그 밖(5xx · 네트워크)은 기본값처럼 3번까지 다시 부른다. `createQueryClient` 가 쿼리 기본값으로 쓴다.
 */
export function retryUnlessClientError(failureCount: number, error: unknown): boolean {
  const status = (error as { apiError?: { status?: number } } | null)?.apiError?.status
  // 408 · 429 도 멈춘다: 즉시 재시도는 과부하를 키우고 `Retry-After` 를 따르는 재시도는 `createApiClient` 의 `retry` 옵션 몫이다
  if (typeof status === 'number' && status >= 400 && status <= 499) return false
  return failureCount < MAX_RETRIES
}
