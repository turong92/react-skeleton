import { isQuietError, retryUnlessClientError } from '@skeleton/api-client'
import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query'

/**
 * 모든 쿼리/뮤테이션 에러를 `onError`(보통 토스트)로 모은다 — 컴포넌트마다 에러 처리를 쓰지 않아도 된다.
 * 특정 쿼리 · 뮤테이션의 어떤 상태 코드만 조용히 하려면 그 자리에서 `meta.quietStatuses` 로 적는다.
 */
export function createQueryClient({ onError }: { onError: (error: unknown) => void }): QueryClient {
  // 캐시는 onError 에 (error, query …) 여러 인자를 넘긴다 — 핸들러에는 에러만 건넨다
  const report = (error: unknown, source: { meta?: Record<string, unknown> }) => {
    if (!isQuietError(error, source.meta)) onError(error)
  }
  return new QueryClient({
    queryCache: new QueryCache({ onError: report }),
    mutationCache: new MutationCache({
      onError: (error, _variables, _context, mutation) => report(error, mutation),
    }),
    // 4xx 는 다시 불러도 같은 답이다 — 재시도는 그 밖(5xx · 네트워크)만
    defaultOptions: { queries: { retry: retryUnlessClientError } },
  })
}
