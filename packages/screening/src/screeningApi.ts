import type { ApiClient } from '@skeleton/api-client'
import type {
  CursorPage,
  RejectionsQuery,
  ScreeningRejection,
  ScreeningStat,
  ScreeningTerm,
  StatsQuery,
  TermRef,
  TermsQuery,
} from './types'

export type ScreeningAdminApi = {
  /** 기준 경로의 전체 주소(클라이언트 baseUrl 포함, 끝 `/` 없이) - 화면의 캐시 키가 앱마다 갈리도록 쓴다 */
  basePath: string
  /** `GET {basePath}/terms?kind` (`screening.read`) - 사전 전체(쪽 없음) */
  terms(query?: TermsQuery): Promise<ScreeningTerm[]>
  /** `POST {basePath}/terms` (`screening.manage`) - 정규화한 길이가 설정 밖이거나 kind 모양이 틀리면 400 */
  addTerm(ref: TermRef): Promise<ScreeningTerm>
  /** `DELETE {basePath}/terms?kind&term` (`screening.manage`) - 없는 낱말이면 404 */
  removeTerm(ref: TermRef): Promise<void>
  /** `GET {basePath}/stats?days` (`screening.read`) - days 는 1..90(기본 7) */
  stats(query?: StatsQuery): Promise<ScreeningStat[]>
  /** `GET {basePath}/rejections?cursor&size` (`screening.read`) - 최근 거절 순 */
  rejections(query?: RejectionsQuery): Promise<CursorPage<ScreeningRejection>>
}

export type ScreeningAdminApiOptions = {
  /** 운영 컨트롤러의 경로(기본 `/admin/screening`, `/api/v1` 은 클라이언트의 baseUrl). 여러 프로젝트를 다루는 어드민은 프로젝트마다 `apiClient` 를 `baseUrl: /apps/{id}/api/v1` 로 만들어 넘기고 이 값은 기본으로 둔다(서버 경로 모드는 `/apps/{id}/api/v1/...` 를 `/api/v1/...` 로 읽는다). 모듈의 `admin.enabled` 가 꺼져 있으면 404 */
  basePath?: string
}

const defined = (params: Record<string, string | number | undefined>) =>
  Object.fromEntries(Object.entries(params).filter(([, v]) => v !== undefined && v !== ''))

/** 금칙어 검수 운영 호출 모음. 토큰은 클라이언트의 `getAuthHeaders` 가 붙인다 */
export function createScreeningAdminApi(
  client: Pick<ApiClient, 'value' | 'list' | 'noContent' | 'cursor' | 'endpoint'>,
  { basePath = '/admin/screening' }: ScreeningAdminApiOptions = {},
): ScreeningAdminApi {
  const base = basePath.replace(/\/+$/, '')
  return {
    basePath: client.endpoint(base),
    terms: (query = {}) =>
      client.list<ScreeningTerm>(`${base}/terms`, { params: defined({ ...query }) }),
    addTerm: (ref) =>
      client.value<ScreeningTerm>(`${base}/terms`, { method: 'POST', json: ref }),
    removeTerm: (ref) =>
      client.noContent(`${base}/terms`, { method: 'DELETE', params: { ...ref } }),
    stats: (query = {}) =>
      client.list<ScreeningStat>(`${base}/stats`, { params: defined({ ...query }) }),
    rejections: async ({ cursor, limit } = {}) => {
      const { values, cursor: next } = await client.cursor<ScreeningRejection>(
        `${base}/rejections`,
        { params: defined({ cursor, size: limit }) },
      )
      return { items: values, nextCursor: next.hasNext ? (next.nextCursor ?? null) : null }
    },
  }
}
