import type { ApiClient } from '@skeleton/api-client'

/** 운영자가 보는 스위치 하나 — 클라이언트에 보이지 않는(`clientVisible: false`) 것도 온다 */
export type AdminFlag = {
  key: string
  enabled: boolean
  clientVisible: boolean
  description: string | null
  updatedBy: string
  updatedAt: string
}

export type AdminMaintenance = {
  enabled: boolean
  message: string | null
  /** 점검 끝 예정(ISO `...Z`) */
  endsAt: string | null
  updatedBy: string | null
  updatedAt: string | null
}

export type AdminPlatform = {
  platform: string
  minVersion: string | null
  recommendedVersion: string | null
  storeUrl: string | null
  updatedBy: string
  updatedAt: string
}

/** `GET {basePath}` 의 `value` — 운영 화면이 한 번에 읽는 전체 상태 */
export type AdminAppControlState = {
  flags: AdminFlag[]
  maintenance: AdminMaintenance
  platforms: AdminPlatform[]
}

export type FlagInput = { enabled: boolean; clientVisible: boolean; description: string | null }
export type MaintenanceInput = { enabled: boolean; message: string | null; endsAt: string | null }
/** `PUT` 은 통째로 바꾼다 — 비운 칸(null)은 그 규칙을 없앤다. 셋 다 null 이면 서버가 400 */
export type PlatformInput = {
  minVersion: string | null
  recommendedVersion: string | null
  storeUrl: string | null
}

export type AppControlAdminApi = {
  /** 기준 경로의 전체 주소(클라이언트 baseUrl 포함) — 화면의 캐시 키가 앱마다 갈리도록 쓴다 */
  basePath: string
  /** `GET {basePath}` (`app-control.read`) */
  state(): Promise<AdminAppControlState>
  /** `PUT {basePath}/flags/{key}` (`app-control.write`) — 없는 키면 만든다 */
  setFlag(key: string, input: FlagInput): Promise<AdminFlag>
  /** `PUT {basePath}/maintenance` (`app-control.write`) */
  setMaintenance(input: MaintenanceInput): Promise<AdminMaintenance>
  /** `PUT {basePath}/platforms/{platform}` (`app-control.write`) */
  setPlatform(platform: string, input: PlatformInput): Promise<AdminPlatform>
}

export type AppControlAdminApiOptions = {
  /** 백엔드 `skeleton.app-control.admin.base-path` 의 `/api/v1` 뒤 부분(기본 `/admin/app-control`). 여러 프로젝트를 다루는 어드민은 프로젝트마다 `baseUrl: /apps/{id}/api/v1` 인 클라이언트를 넘기고 이 값은 기본으로 둔다. 모듈의 `admin.enabled` 가 꺼져 있으면 404 */
  basePath?: string
}

/** 운영 호출 모음. 토큰은 클라이언트의 `getAuthHeaders` 가 붙인다 */
export function createAppControlAdminApi(
  client: Pick<ApiClient, 'value' | 'endpoint'>,
  { basePath = '/admin/app-control' }: AppControlAdminApiOptions = {},
): AppControlAdminApi {
  const base = basePath.replace(/\/+$/, '')
  const put = <T>(path: string, json: unknown) =>
    client.value<T>(`${base}${path}`, { method: 'PUT', json })
  return {
    basePath: client.endpoint(base),
    state: () => client.value<AdminAppControlState>(base),
    setFlag: (key, input) => put<AdminFlag>(`/flags/${encodeURIComponent(key)}`, input),
    setMaintenance: (input) => put<AdminMaintenance>('/maintenance', input),
    setPlatform: (platform, input) =>
      put<AdminPlatform>(`/platforms/${encodeURIComponent(platform)}`, input),
  }
}
