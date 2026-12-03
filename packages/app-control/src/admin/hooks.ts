import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { AppControlAdminApi } from './appControlAdminApi'

/** 캐시 키 — `scope` 는 api 의 기준 경로(클라이언트 baseUrl 포함)라 한 어드민이 여러 앱을 보여도 캐시가 섞이지 않는다 */
export const appControlAdminKeys = {
  all: (scope: string) => ['app-control-admin', scope] as const,
  state: (scope: string) => [...appControlAdminKeys.all(scope), 'state'] as const,
}

/** 전체 상태 — 60초 신선 · 창에 돌아와도 다시 읽지 않음. 404(`admin.enabled` 가 꺼진 서버)는 토스트 없이 화면이 말한다 */
export const useAppControlState = (api: Pick<AppControlAdminApi, 'basePath' | 'state'>) =>
  useQuery({
    queryKey: appControlAdminKeys.state(api.basePath),
    queryFn: () => api.state(),
    staleTime: 60_000,
    refetchOnWindowFocus: false,
    retry: 1,
    meta: { quietStatuses: [404] },
  })

/** 바꾸기 하나 — 끝나면(실패해도) 이 앱의 상태를 다시 읽는다. 예: `useAppControlAction(api, (v: FlagInput) => api.setFlag(key, v))` */
export function useAppControlAction<V>(
  api: Pick<AppControlAdminApi, 'basePath'>,
  run: (value: V) => Promise<unknown>,
) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: run,
    onSettled: () => client.invalidateQueries({ queryKey: appControlAdminKeys.all(api.basePath) }),
  })
}
