import { ApiRequestError, ErrorCodes } from '@skeleton/api-client'
import type { ModerationLabels } from './labels'
import { defaultModerationLabels } from './labels.en'

export function mergeModerationLabels(given?: Partial<ModerationLabels>): ModerationLabels {
  const base = defaultModerationLabels
  if (!given) return base
  const out: Record<string, unknown> = { ...base }
  for (const [key, value] of Object.entries(given)) {
    const original = (base as Record<string, unknown>)[key]
    out[key] =
      typeof original === 'object' && original !== null && typeof value === 'object'
        ? { ...original, ...value }
        : value
  }
  return out as ModerationLabels
}

/** 처리 호출의 실패를 한 문장으로 - 409 는 「되살릴 수 없음」, 404 는 「이미 처리됨」(열린 신고가 없다) */
export function moderationErrorMessage(error: unknown, labels: ModerationLabels): string {
  if (!(error instanceof ApiRequestError)) return labels.errors.generic
  const { code, status } = error.apiError
  if (code === ErrorCodes.MODERATION_NOT_RESTORABLE) return labels.errors.notRestorable
  if (status === 404) return labels.errors.alreadyHandled
  if (status === 403) return labels.errors.forbidden
  return labels.errors.generic
}

/** 목록 조회의 404 - 모듈의 `admin.enabled` 가 꺼진 서버(경로가 없다) */
export const isToolOff = (error: unknown) =>
  error instanceof ApiRequestError && error.apiError.status === 404
