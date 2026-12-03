import type { ApiClient } from '@skeleton/api-client'
import type {
  CursorPage,
  ModerationTarget,
  QueueItem,
  QueueQuery,
  TargetRef,
  TargetsQuery,
} from './types'

export type ModerationAdminApi = {
  /** 기준 경로의 전체 주소(클라이언트 baseUrl 포함, 끝 `/` 없이) - 화면의 캐시 키가 앱마다 갈리도록 쓴다 */
  basePath: string
  /** `GET {basePath}/queue?kind&cursor&limit` (`moderation.read`) - 열린 신고가 있는 대상, 최근 신고 순 */
  queue(query?: QueueQuery): Promise<CursorPage<QueueItem>>
  /** `GET {basePath}/targets?status&kind&cursor&limit` (`moderation.read`) */
  targets(query?: TargetsQuery): Promise<CursorPage<ModerationTarget>>
  /** `POST {basePath}/targets/{kind}/{id}/uphold` (`moderation.manage`) - 신고 인정(숨김 유지). 열린 신고가 없으면 404 */
  uphold(ref: TargetRef): Promise<ModerationTarget>
  /** `POST …/dismiss` (`moderation.manage`) - 신고 기각(되살릴 수 있으면 풀린다). 열린 신고가 없으면 404 */
  dismiss(ref: TargetRef): Promise<ModerationTarget>
  /** `POST …/hide` (`moderation.manage`) */
  hide(ref: TargetRef): Promise<ModerationTarget>
  /** `POST …/unhide` (`moderation.manage`) - 되살릴 수 없는 대상은 409 `MODERATION.NOT_RESTORABLE` */
  unhide(ref: TargetRef): Promise<ModerationTarget>
}

export type ModerationAdminApiOptions = {
  /** 운영 컨트롤러의 경로(기본 `/admin/moderation`, `/api/v1` 은 클라이언트의 baseUrl). 여러 프로젝트를 다루는 어드민은 프로젝트마다 `apiClient` 를 `baseUrl: /apps/{id}/api/v1` 로 만들어 넘기고 이 값은 기본으로 둔다(서버 경로 모드는 `/apps/{id}/api/v1/...` 를 `/api/v1/...` 로 읽는다). 모듈의 `admin.enabled` 가 꺼져 있으면 404 */
  basePath?: string
}

const defined = (params: Record<string, string | number | undefined>) =>
  Object.fromEntries(Object.entries(params).filter(([, v]) => v !== undefined && v !== ''))

/** 신고 운영 호출 모음. 토큰은 클라이언트의 `getAuthHeaders` 가 붙인다 */
export function createModerationAdminApi(
  client: Pick<ApiClient, 'value' | 'cursor' | 'endpoint'>,
  { basePath = '/admin/moderation' }: ModerationAdminApiOptions = {},
): ModerationAdminApi {
  const base = basePath.replace(/\/+$/, '')
  const page = async <T>(path: string, params: Record<string, string | number | undefined>) => {
    const { values, cursor } = await client.cursor<T>(path, { params: defined(params) })
    return { items: values, nextCursor: cursor.hasNext ? (cursor.nextCursor ?? null) : null }
  }
  const act = (ref: TargetRef, action: string) =>
    client.value<ModerationTarget>(
      `${base}/targets/${encodeURIComponent(ref.kind)}/${encodeURIComponent(ref.id)}/${action}`,
      { method: 'POST' },
    )
  return {
    basePath: client.endpoint(base),
    queue: (query = {}) => page<QueueItem>(`${base}/queue`, { ...query }),
    targets: (query = {}) => page<ModerationTarget>(`${base}/targets`, { ...query }),
    uphold: (ref) => act(ref, 'uphold'),
    dismiss: (ref) => act(ref, 'dismiss'),
    hide: (ref) => act(ref, 'hide'),
    unhide: (ref) => act(ref, 'unhide'),
  }
}
