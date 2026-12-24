import { ApiRequestError } from '@skeleton/api-client'
import { mergeLabels } from '@skeleton/ui'
import type { ScreeningLabels } from './labels'
import { defaultScreeningLabels } from './labels.en'

export { isToolOff } from '@skeleton/api-client'

export function mergeScreeningLabels(given?: Partial<ScreeningLabels>): ScreeningLabels {
  return mergeLabels(defaultScreeningLabels, given)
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
