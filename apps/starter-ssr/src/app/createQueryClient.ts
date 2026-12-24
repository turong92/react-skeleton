import { isQuietError, retryUnlessClientError } from '@skeleton/api-client'
import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query'

/**
 * 모든 쿼리/뮤테이션 에러를 `onError`(보통 토스트)로 모은다 — 컴포넌트마다 에러 처리를 쓰지 않아도 된다.
 * 특정 쿼리 · 뮤테이션의 어떤 상태 코드만 조용히 하려면 그 자리에서 `meta.quietStatuses` 로 적는다.
 * 서버 렌더는 `onError` 가 필요 없다(토스트는 브라우저의 것) — 생략하면 에러는 조용히 캐시에만 남는다.
 * `staleTime` 이 있으면 그 시간 동안 데이터를 신선하게 본다 — 서버가 채워 보낸 데이터를 하이드레이션 직후에 다시 부르지 않는다.
 */
export function createQueryClient({
  onError,
  staleTime,
  server = false,
}: {
  onError?: (error: unknown) => void
  staleTime?: number
  /** 서버 렌더 — 재시도하지 않는다(prefetch 가 장애 때 상한까지 매달리고 백엔드 부하만 키운다). 재시도는 브라우저만 */
  server?: boolean
} = {}): QueryClient {
  // 캐시는 onError 에 (error, query …) 여러 인자를 넘긴다 — 핸들러에는 에러만 건넨다
  const report = (error: unknown, source: { meta?: Record<string, unknown> }) => {
    if (!isQuietError(error, source.meta)) onError?.(error)
  }
  return new QueryClient({
    queryCache: new QueryCache({ onError: report }),
    mutationCache: new MutationCache({
      onError: (error, _variables, _context, mutation) => report(error, mutation),
    }),
    // 4xx 는 다시 불러도 같은 답이다 — 재시도는 그 밖(5xx · 네트워크)만
    defaultOptions: {
      queries: {
        retry: server ? false : retryUnlessClientError,
        ...(staleTime === undefined ? {} : { staleTime }),
      },
    },
  })
}
