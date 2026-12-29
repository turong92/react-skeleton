import type { ApiClient } from '@skeleton/api-client'

/** 고를 수 있는 태그 하나. 저장하고 주고받는 것은 `code`, `label` 은 보이는 글자 */
export type Tag = { code: string; label: string }

/** 한 종류의 태그 묶음(서버가 정한 순서 그대로) */
export type TagGroup = { code: string; label: string; tags: Tag[] }

export type TagsApi = {
  /** `GET {basePath}/{kind}` — 그 종류에서 고를 수 있는 묶음. 모르는 종류는 404 */
  groups(kind: string): Promise<TagGroup[]>
}

export type TagsApiOptions = {
  /** 태그 컨트롤러의 경로(기본 `/tags`, `/api/v1` 은 클라이언트의 baseUrl) */
  basePath?: string
}

/** 태그 목록 호출. 대상에 태그를 다는 요청은 앱이 자기 저장 경로에 코드 배열로 싣는다 */
export function createTagsApi(
  client: Pick<ApiClient, 'list'>,
  { basePath = '/tags' }: TagsApiOptions = {},
): TagsApi {
  const base = basePath.replace(/\/+$/, '')
  return {
    groups: (kind) => client.list<TagGroup>(`${base}/${encodeURIComponent(kind)}`),
  }
}
