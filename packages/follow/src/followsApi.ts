import type { ApiClient } from '@skeleton/api-client'

/** 한 대상에 대한 내 상태. `since` 는 팔로우한 시각(ISO), 안 하면 null */
export type FollowState = { following: boolean; alert: boolean; since: string | null }

/** 내가 팔로우하는 대상 하나 */
export type FollowedTarget = { targetId: string; alert: boolean; since: string }

export type FollowListQuery = { cursor?: string; size?: number }

export type FollowsApi = {
  /** `PUT {basePath}/{kind}/{id}` — 여러 번 보내도 같다. `alert` 를 빼면 새 팔로우는 켬, 하던 것은 그대로. 상한이면 409 `FOLLOW.LIMIT_REACHED` */
  follow(kind: string, id: string, input?: { alert?: boolean }): Promise<FollowState>
  /** `DELETE {basePath}/{kind}/{id}` — 204, 안 하고 있어도 같다 */
  unfollow(kind: string, id: string): Promise<void>
  /** `PUT {basePath}/{kind}/{id}/alert` — 팔로우하지 않으면 409 `FOLLOW.NOT_FOLLOWING` */
  setAlert(kind: string, id: string, on: boolean): Promise<FollowState>
  /** `GET {basePath}/{kind}?cursor&size` — 내가 팔로우하는 대상, 최근 것부터. `nextCursor` 가 null 이면 끝 */
  list(
    kind: string,
    query?: FollowListQuery,
  ): Promise<{ items: FollowedTarget[]; nextCursor: string | null }>
}

export type FollowsApiOptions = {
  /** 팔로우 컨트롤러의 경로(기본 `/follows`, `/api/v1` 은 클라이언트의 baseUrl) */
  basePath?: string
}

/** 팔로우 호출 모음. 모두 로그인이 필요하다(토큰은 클라이언트의 `getAuthHeaders`) */
export function createFollowsApi(
  client: Pick<ApiClient, 'value' | 'noContent' | 'cursor'>,
  { basePath = '/follows' }: FollowsApiOptions = {},
): FollowsApi {
  const base = basePath.replace(/\/+$/, '')
  const target = (kind: string, id: string) =>
    `${base}/${encodeURIComponent(kind)}/${encodeURIComponent(id)}`
  return {
    follow: (kind, id, input = {}) =>
      client.value<FollowState>(target(kind, id), { method: 'PUT', data: input }),
    unfollow: (kind, id) => client.noContent(target(kind, id), { method: 'DELETE' }),
    setAlert: (kind, id, on) =>
      client.value<FollowState>(`${target(kind, id)}/alert`, { method: 'PUT', data: { on } }),
    list: async (kind, { cursor: from, size } = {}) => {
      const { values, cursor } = await client.cursor<FollowedTarget>(
        `${base}/${encodeURIComponent(kind)}`,
        {
          params: {
            ...(from === undefined ? {} : { cursor: from }),
            ...(size === undefined ? {} : { size }),
          },
        },
      )
      return { items: values, nextCursor: cursor.hasNext ? (cursor.nextCursor ?? null) : null }
    },
  }
}
