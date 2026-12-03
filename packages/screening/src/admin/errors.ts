import { ApiRequestError } from '@skeleton/api-client'
import type { ScreeningLabels } from './labels'
import { defaultScreeningLabels } from './labels.en'

export function mergeScreeningLabels(given?: Partial<ScreeningLabels>): ScreeningLabels {
  const base = defaultScreeningLabels
  if (!given) return base
  const out: Record<string, unknown> = { ...base }
  for (const [key, value] of Object.entries(given)) {
    const original = (base as Record<string, unknown>)[key]
    out[key] =
      typeof original === 'object' && original !== null && typeof value === 'object'
        ? { ...original, ...value }
        : value
  }
  return out as ScreeningLabels
}

/** 처리 호출의 실패를 한 문장으로 - 400 은 「더할 수 없는 낱말」, 404 는 「이미 없음」 */
export function screeningErrorMessage(error: unknown, labels: ScreeningLabels): string {
  if (!(error instanceof ApiRequestError)) return labels.errors.generic
  const { status } = error.apiError
  if (status === 400) return labels.errors.invalidTerm
  if (status === 404) return labels.errors.alreadyGone
  if (status === 403) return labels.errors.forbidden
  return labels.errors.generic
}

/** 목록 조회의 404 - 모듈의 `admin.enabled` 가 꺼진 서버(경로가 없다) */
export const isToolOff = (error: unknown) =>
  error instanceof ApiRequestError && error.apiError.status === 404
