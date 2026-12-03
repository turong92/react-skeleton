import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { ScreeningAdminApi } from '../screeningApi'

/** 거절 기록을 한 번에 읽는 줄 수 - 키셋 커서(OFFSET 없음) */
export const SCREENING_PAGE_SIZE = 50

/** 통계 기간 고르기(서버는 1..90) */
export const SCREENING_STAT_DAYS = [7, 30, 90] as const

/** 캐시 키 - `scope` 는 api 의 기준 경로라 한 어드민이 여러 앱을 보여도 캐시가 섞이지 않는다 */
export const screeningKeys = {
  all: (scope: string) => ['screening', scope] as const,
  terms: (scope: string) => [...screeningKeys.all(scope), 'terms'] as const,
  stats: (scope: string, days: number) => [...screeningKeys.all(scope), 'stats', days] as const,
  rejections: (scope: string) => [...screeningKeys.all(scope), 'rejections'] as const,
}

/**
 * 운영 조회의 공통 옵션(통합 어드민 계획 7절) - 60초 신선 · 창에 돌아와도 다시 읽지 않음 · 한 번만 다시 시도 · 폴링 없음.
 * 404(`admin.enabled` 가 꺼진 서버)는 오류 토스트 없이 화면이 제자리에서 말한다(`meta.quietStatuses`)
 */
const READ = {
  staleTime: 60_000,
  refetchOnWindowFocus: false,
  retry: 1,
  meta: { quietStatuses: [404] },
} as const

type Api<K extends keyof ScreeningAdminApi> = Pick<ScreeningAdminApi, 'basePath' | K>

export const useScreeningTerms = (api: Api<'terms'>) =>
  useQuery({ queryKey: screeningKeys.terms(api.basePath), queryFn: () => api.terms(), ...READ })

export const useScreeningStats = (api: Api<'stats'>, days: number) =>
  useQuery({
    queryKey: screeningKeys.stats(api.basePath, days),
    queryFn: () => api.stats({ days }),
    ...READ,
  })

export const useScreeningRejections = (api: Api<'rejections'>) =>
  useInfiniteQuery({
    queryKey: screeningKeys.rejections(api.basePath),
    queryFn: ({ pageParam }) =>
      api.rejections({ ...(pageParam ? { cursor: pageParam } : {}), limit: SCREENING_PAGE_SIZE }),
    initialPageParam: '',
    getNextPageParam: (last) => last.nextCursor ?? undefined,
    ...READ,
  })

/**
 * 사전을 바꾸는 호출 하나(더하기 · 빼기 중 `run` 이 부르는 것) - 끝나면(실패해도: 404 는 목록이 낡았다는 뜻)
 * 이 앱의 조회를 다시 읽는다. 예: `useScreeningMutation(api, (ref) => api.removeTerm(ref))`
 */
export function useScreeningMutation<V>(
  api: Pick<ScreeningAdminApi, 'basePath'>,
  run: (variables: V) => Promise<unknown>,
) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: run,
    onSettled: () => client.invalidateQueries({ queryKey: screeningKeys.all(api.basePath) }),
  })
}
