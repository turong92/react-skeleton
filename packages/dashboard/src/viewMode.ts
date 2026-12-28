/**
 * 요약 / 상세 보기 - 「요약」은 헤더 + 타일 줄만, 「상세」는 전부(기본). 고른 값은 브라우저에 둔다 - 기기마다 달라도 자연스럽고(폰은 요약)
 * 서버의 화면 설정(`PUT /layout`)을 넓히지 않는다. 키에 `layoutKey`(보통 계정 id)를 넣어 같은 브라우저의 다른 계정과 섞이지 않는다.
 */
export type DashboardViewMode = 'summary' | 'detail'

export const DASHBOARD_VIEW_MODES: readonly DashboardViewMode[] = ['summary', 'detail']

export const viewModeKey = (storageKey: string) => `dashboard-view:${storageKey}`

/** 저장 값이 없거나 모르는 값이면 「상세」 */
export function parseViewMode(raw: string | null): DashboardViewMode {
  return raw === 'summary' ? 'summary' : 'detail'
}

/** 브라우저 저장이 없거나(서버 렌더) 막혔으면 「상세」 */
export function readViewMode(storageKey: string): DashboardViewMode {
  try {
    return parseViewMode(window.localStorage.getItem(viewModeKey(storageKey)))
  } catch {
    return 'detail'
  }
}

export function writeViewMode(storageKey: string, mode: DashboardViewMode) {
  try {
    window.localStorage.setItem(viewModeKey(storageKey), mode)
  } catch {
    // 저장이 막힌 브라우저(사생활 보호 모드) - 이 화면에서만 유지된다
  }
}
