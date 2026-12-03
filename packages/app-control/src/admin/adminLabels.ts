import { ApiRequestError } from '@skeleton/api-client'

/** 운영 화면의 모든 문구 — 기본 영어(`defaultAppControlAdminLabels`), 한국어는 `koAppControlAdminLabels`. 일부만 넘기면 나머지는 기본값 */
export type AppControlAdminLabels = {
  loading: string
  loadFailed: string
  retry: string
  notEnabled: string
  save: string
  saved: string
  errors: { forbidden: string; invalid: string; generic: string }
  flags: {
    title: string
    empty: string
    clientVisible: string
    serverOnly: string
    updatedBy: (who: string, when: string) => string
    add: string
    keyLabel: string
    descriptionLabel: string
    clientVisibleLabel: string
    addAction: string
  }
  maintenance: {
    title: string
    switchTitle: string
    messageLabel: string
    endsAtLabel: string
    endsAtHint: string
  }
  platforms: {
    title: string
    empty: string
    nameLabel: string
    minVersionLabel: string
    recommendedVersionLabel: string
    storeUrlLabel: string
    add: string
    addAction: string
    saveTitle: (platform: string) => string
  }
}

export const defaultAppControlAdminLabels: AppControlAdminLabels = {
  loading: 'Loading',
  loadFailed: 'Could not load. Please try again.',
  retry: 'Try again',
  notEnabled: 'This tool is turned off on the server.',
  save: 'Save',
  saved: 'Saved.',
  errors: {
    forbidden: 'You do not have permission to do this.',
    invalid: 'Check the values and try again.',
    generic: 'Something went wrong. Please try again.',
  },
  flags: {
    title: 'Feature switches',
    empty: 'No switches yet.',
    clientVisible: 'Visible to clients',
    serverOnly: 'Server only',
    updatedBy: (who, when) => `${who} · ${when}`,
    add: 'Add a switch',
    keyLabel: 'Key',
    descriptionLabel: 'Description',
    clientVisibleLabel: 'Let clients read this switch',
    addAction: 'Add switch',
  },
  maintenance: {
    title: 'Maintenance mode',
    switchTitle: 'Maintenance mode is on',
    messageLabel: 'Message shown to users',
    endsAtLabel: 'Expected end',
    endsAtHint: 'Leave empty if unknown.',
  },
  platforms: {
    title: 'Minimum versions',
    empty: 'No platforms yet.',
    nameLabel: 'Platform',
    minVersionLabel: 'Minimum version (forces an update)',
    recommendedVersionLabel: 'Recommended version',
    storeUrlLabel: 'Store address',
    add: 'Add a platform',
    addAction: 'Add platform',
    saveTitle: (platform) => `Save: ${platform}`,
  },
}

export const koAppControlAdminLabels: AppControlAdminLabels = {
  loading: '불러오는 중',
  loadFailed: '불러오지 못했어요. 다시 시도해 주세요.',
  retry: '다시 시도',
  notEnabled: '서버에서 이 도구가 꺼져 있어요.',
  save: '저장',
  saved: '저장했어요.',
  errors: {
    forbidden: '이 작업을 할 권한이 없어요.',
    invalid: '값을 확인하고 다시 시도해 주세요.',
    generic: '문제가 생겼어요. 다시 시도해 주세요.',
  },
  flags: {
    title: '기능 스위치',
    empty: '아직 스위치가 없어요.',
    clientVisible: '클라이언트에 보임',
    serverOnly: '서버 전용',
    updatedBy: (who, when) => `${who} · ${when}`,
    add: '스위치 더하기',
    keyLabel: '키',
    descriptionLabel: '설명',
    clientVisibleLabel: '클라이언트가 이 스위치를 읽게 하기',
    addAction: '스위치 더하기',
  },
  maintenance: {
    title: '점검 모드',
    switchTitle: '점검 중으로 두기',
    messageLabel: '사용자에게 보일 안내',
    endsAtLabel: '끝날 예정 시각',
    endsAtHint: '모르면 비워 두세요.',
  },
  platforms: {
    title: '최소 버전',
    empty: '아직 플랫폼이 없어요.',
    nameLabel: '플랫폼',
    minVersionLabel: '최소 버전 (낮으면 강제 업데이트)',
    recommendedVersionLabel: '권장 버전',
    storeUrlLabel: '스토어 주소',
    add: '플랫폼 더하기',
    addAction: '플랫폼 더하기',
    saveTitle: (platform) => `저장: ${platform}`,
  },
}

export function mergeAppControlAdminLabels(
  given?: Partial<AppControlAdminLabels>,
): AppControlAdminLabels {
  const base = defaultAppControlAdminLabels
  if (!given) return base
  const out: Record<string, unknown> = { ...base }
  for (const [key, value] of Object.entries(given)) {
    const original = (base as Record<string, unknown>)[key]
    out[key] =
      typeof original === 'object' && original !== null && typeof value === 'object'
        ? { ...original, ...value }
        : value
  }
  return out as AppControlAdminLabels
}

/** 바꾸기 호출의 실패를 한 문장으로 — 403 권한 · 400 값 · 나머지 */
export function appControlAdminErrorMessage(error: unknown, labels: AppControlAdminLabels): string {
  if (!(error instanceof ApiRequestError)) return labels.errors.generic
  const { status } = error.apiError
  if (status === 403) return labels.errors.forbidden
  if (status === 400) return labels.errors.invalid
  return labels.errors.generic
}

/** 조회의 404 — 모듈의 `admin.enabled` 가 꺼진 서버(경로가 없다) */
export const isToolOff = (error: unknown) =>
  error instanceof ApiRequestError && error.apiError.status === 404
