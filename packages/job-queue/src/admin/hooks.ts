import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { JobAdminApi } from '../jobAdminApi'
import type { JobStatus } from '../types'

/** 목록 한 쪽의 줄 수 */
export const JOB_ADMIN_PAGE_SIZE = 20

/** 캐시 키 - `scope` 는 api 의 기준 경로라 한 어드민이 여러 앱을 보여도 캐시가 섞이지 않는다 */
export const jobQueueKeys = {
  all: (scope: string) => ['job-queue', scope] as const,
  list: (scope: string, status: JobStatus | undefined, type: string | undefined, page: number) =>
    [...jobQueueKeys.all(scope), 'list', status ?? 'all', type ?? '', page] as const,
  detail: (scope: string, id: number) => [...jobQueueKeys.all(scope), 'detail', id] as const,
}

/** 운영 조회의 공통 옵션 - 404(도구가 꺼진 서버)는 토스트 없이 화면이 제자리에서 말한다 */
const READ = {
  staleTime: 60_000,
  refetchOnWindowFocus: false,
  retry: 1,
  meta: { quietStatuses: [404] },
} as const

type Api<K extends keyof JobAdminApi> = Pick<JobAdminApi, 'basePath' | K>

export const useJobList = (
  api: Api<'list'>,
  filter: { status?: JobStatus; type?: string },
  page: number,
) =>
  useQuery({
    queryKey: jobQueueKeys.list(api.basePath, filter.status, filter.type, page),
    queryFn: () =>
      api.list({
        ...(filter.status ? { status: filter.status } : {}),
        ...(filter.type ? { type: filter.type } : {}),
        page,
        size: JOB_ADMIN_PAGE_SIZE,
      }),
    ...READ,
  })

export const useJobDetail = (api: Api<'get'>, id: number) =>
  useQuery({ queryKey: jobQueueKeys.detail(api.basePath, id), queryFn: () => api.get(id), ...READ })

/** 다시 시도 - 끝나면(실패해도: 409 는 상세가 낡았다는 뜻) 이 앱의 조회를 다시 읽는다 */
export function useJobRetry(api: Pick<JobAdminApi, 'basePath' | 'retry'>) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => api.retry(id),
    onSettled: () => client.invalidateQueries({ queryKey: jobQueueKeys.all(api.basePath) }),
  })
}
