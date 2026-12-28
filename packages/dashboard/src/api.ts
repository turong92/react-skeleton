import type { ApiClient } from '@skeleton/api-client'
import type {
  DashboardHeatmap,
  DashboardLayout,
  DashboardOverview,
  DashboardRanking,
  DashboardRealtime,
  DashboardTargetInput,
  DashboardTargetLine,
  DateSpan,
} from './types'

export type DashboardApi = {
  /** `GET {basePath}?from&to&compare` — 타일 · 순위 · 퍼널을 한 번에. `span` 이 null 이면 기간을 보내지 않는다(서버가 오늘 하루로 읽고 응답의 `range.zone` 으로 대시보드 시간대를 알려 준다) */
  overview(span: DateSpan | null, compare: boolean): Promise<DashboardOverview>
  /** `GET {basePath}/rankings/{key}?from&to&limit` — 「전체 보기」(limit ≤ 500) */
  ranking(key: string, span: DateSpan, limit?: number): Promise<DashboardRanking>
  /** `GET {basePath}/heatmap/{key}?from&to` - `hourly` 타일만, 아니면 404 `DASHBOARD.HEATMAP_NOT_FOUND` */
  heatmap(key: string, span: DateSpan): Promise<DashboardHeatmap>
  /** `GET {basePath}/realtime` — 지금 보는 사람 · 페이지 · 국가. 이 경로를 여는 모듈이 없으면 404 */
  realtime(): Promise<DashboardRealtime>
  /** `GET {basePath}/layout` — 저장소(`dashboard-jdbc`)가 없으면 404 `DASHBOARD.LAYOUT_UNAVAILABLE` */
  layout(): Promise<DashboardLayout>
  /** `PUT {basePath}/layout` */
  saveLayout(layout: DashboardLayout): Promise<DashboardLayout>
  /** `GET {basePath}/targets` - 저장된 목표 전부. 저장소가 없으면 404 `DASHBOARD.TARGETS_UNAVAILABLE` */
  targets(): Promise<DashboardTargetLine[]>
  /** `PUT {basePath}/targets/{metricKey}`(`dashboard.manage`) - 넣거나 덮는다. 검증 실패는 400 `DASHBOARD.TARGET_INVALID` */
  saveTarget(metricKey: string, input: DashboardTargetInput): Promise<DashboardTargetLine>
  /** `DELETE {basePath}/targets/{metricKey}`(`dashboard.manage`) - 204, 없던 목표여도 */
  deleteTarget(metricKey: string): Promise<void>
}

export type DashboardApiOptions = {
  /** 관리 API 의 경로(기본 `/admin/dashboard`, `/api/v1` 은 클라이언트의 baseUrl) */
  basePath?: string
}

/** 대시보드 HTTP 호출 모음. 토큰은 클라이언트의 `getAuthHeaders` 가 붙인다 */
export function createDashboardApi(
  client: Pick<ApiClient, 'value' | 'list' | 'noContent'>,
  { basePath = '/admin/dashboard' }: DashboardApiOptions = {},
): DashboardApi {
  const base = basePath.replace(/\/+$/, '')
  return {
    overview: (span, compare) =>
      client.value<DashboardOverview>(base, {
        params: span ? { from: span.from, to: span.to, compare } : { compare },
      }),
    ranking: (key, span, limit = 100) =>
      client.value<DashboardRanking>(`${base}/rankings/${encodeURIComponent(key)}`, {
        params: { from: span.from, to: span.to, limit },
      }),
    heatmap: (key, span) =>
      client.value<DashboardHeatmap>(`${base}/heatmap/${encodeURIComponent(key)}`, {
        params: { from: span.from, to: span.to },
      }),
    realtime: () => client.value<DashboardRealtime>(`${base}/realtime`),
    layout: () => client.value<DashboardLayout>(`${base}/layout`),
    saveLayout: (layout) =>
      client.value<DashboardLayout>(`${base}/layout`, { method: 'PUT', json: layout }),
    targets: () => client.list<DashboardTargetLine>(`${base}/targets`),
    saveTarget: (metricKey, input) =>
      client.value<DashboardTargetLine>(`${base}/targets/${encodeURIComponent(metricKey)}`, {
        method: 'PUT',
        json: input,
      }),
    deleteTarget: (metricKey) =>
      client.noContent(`${base}/targets/${encodeURIComponent(metricKey)}`, { method: 'DELETE' }),
  }
}
