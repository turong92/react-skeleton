import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import type { ModerationAdminApi } from '../moderationApi'
import type { ModerationStatus, TargetRef } from '../types'

/** 한 번에 읽는 줄 수 - 키셋 커서(OFFSET 없음) */
export const MODERATION_PAGE_SIZE = 50

/** 캐시 키 - `scope` 는 api 의 기준 경로라 한 어드민이 여러 앱을 보여도 캐시가 섞이지 않는다 */
export const moderationKeys = {
  all: (scope: string) => ['moderation', scope] as const,
  queue: (scope: string) => [...moderationKeys.all(scope), 'queue'] as const,
  targets: (scope: string, status: ModerationStatus | '') =>
    [...moderationKeys.all(scope), 'targets', status] as const,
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

type Api<K extends keyof ModerationAdminApi> = Pick<ModerationAdminApi, 'basePath' | K>

export const useModerationQueue = (api: Api<'queue'>) =>
  useInfiniteQuery({
    queryKey: moderationKeys.queue(api.basePath),
    queryFn: ({ pageParam }) =>
      api.queue({ ...(pageParam ? { cursor: pageParam } : {}), limit: MODERATION_PAGE_SIZE }),
    initialPageParam: '',
    getNextPageParam: (last) => last.nextCursor ?? undefined,
    ...READ,
  })

export const useModerationTargets = (api: Api<'targets'>, status: ModerationStatus | '' = '') =>
  useInfiniteQuery({
    queryKey: moderationKeys.targets(api.basePath, status),
    queryFn: ({ pageParam }) =>
      api.targets({
        ...(status ? { status } : {}),
        ...(pageParam ? { cursor: pageParam } : {}),
        limit: MODERATION_PAGE_SIZE,
      }),
    initialPageParam: '',
    getNextPageParam: (last) => last.nextCursor ?? undefined,
    ...READ,
  })

/**
 * 처리 하나(인정 · 기각 · 가리기 · 풀기 중 `run` 이 부르는 것) - 끝나면(실패해도: 409 · 404 는 목록이 낡았다는 뜻)
 * 이 앱의 조회를 다시 읽는다. 예: `useModerationAction(api, (ref) => api.uphold(ref))`
 */
export function useModerationAction(
  api: Pick<ModerationAdminApi, 'basePath'>,
  run: (ref: TargetRef) => Promise<unknown>,
) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: run,
    onSettled: () => client.invalidateQueries({ queryKey: moderationKeys.all(api.basePath) }),
  })
}
