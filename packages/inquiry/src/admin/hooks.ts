import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { InquiryAdminApi } from './adminApi'
import type { AdminInquiryStatus } from './types'

/** 목록 한 쪽의 줄 수 */
export const INQUIRY_ADMIN_PAGE_SIZE = 20

/** 캐시 키 - `scope` 는 api 의 기준 경로라 한 어드민이 여러 앱을 보여도 캐시가 섞이지 않는다 */
export const inquiryAdminKeys = {
  all: (scope: string) => ['inquiry-admin', scope] as const,
  list: (scope: string, status: AdminInquiryStatus | undefined, page: number) =>
    [...inquiryAdminKeys.all(scope), 'list', status ?? 'all', page] as const,
  detail: (scope: string, id: number) => [...inquiryAdminKeys.all(scope), 'detail', id] as const,
}

/** 운영 조회의 공통 옵션 - 404(`admin.enabled` 가 꺼진 서버)는 토스트 없이 화면이 제자리에서 말한다 */
const READ = {
  staleTime: 60_000,
  refetchOnWindowFocus: false,
  retry: 1,
  meta: { quietStatuses: [404] },
} as const

type Api<K extends keyof InquiryAdminApi> = Pick<InquiryAdminApi, 'basePath' | K>

export const useInquiryAdminList = (
  api: Api<'list'>,
  status: AdminInquiryStatus | undefined,
  page: number,
) =>
  useQuery({
    queryKey: inquiryAdminKeys.list(api.basePath, status, page),
    queryFn: () =>
      api.list({ ...(status ? { status } : {}), page, size: INQUIRY_ADMIN_PAGE_SIZE }),
    ...READ,
  })

export const useInquiryAdminDetail = (api: Api<'get'>, id: number) =>
  useQuery({
    queryKey: inquiryAdminKeys.detail(api.basePath, id),
    queryFn: () => api.get(id),
    ...READ,
  })

/** 변경 호출 하나 - 끝나면(실패해도: 409 는 상세가 낡았다는 뜻) 이 앱의 조회를 다시 읽는다 */
export function useInquiryAdminMutation<V, R>(
  api: Pick<InquiryAdminApi, 'basePath'>,
  run: (variables: V) => Promise<R>,
) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: run,
    onSettled: () => client.invalidateQueries({ queryKey: inquiryAdminKeys.all(api.basePath) }),
  })
}
