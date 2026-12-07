import { ApiRequestError, ErrorCodes } from '@skeleton/api-client'
import type { InquiryAdminLabels } from './labels'
import { defaultInquiryAdminLabels } from './labels.en'

export function mergeInquiryAdminLabels(given?: Partial<InquiryAdminLabels>): InquiryAdminLabels {
  const base = defaultInquiryAdminLabels
  if (!given) return base
  const out: Record<string, unknown> = { ...base }
  for (const [key, value] of Object.entries(given)) {
    const original = (base as Record<string, unknown>)[key]
    out[key] =
      typeof original === 'object' && original !== null && typeof value === 'object'
        ? { ...original, ...value }
        : value
  }
  return out as InquiryAdminLabels
}

/** 처리 호출과 상세 조회의 실패를 한 문장으로 */
export function inquiryAdminErrorMessage(error: unknown, labels: InquiryAdminLabels): string {
  if (!(error instanceof ApiRequestError)) return labels.errors.generic
  const { code, status } = error.apiError
  if (code === ErrorCodes.INQUIRY_ALREADY_REPLIED) return labels.errors.alreadyReplied
  if (code === ErrorCodes.INQUIRY_NOT_FOUND) return labels.errors.notFound
  if (status === 400) return labels.errors.invalid
  if (status === 403) return labels.errors.forbidden
  return labels.errors.generic
}

/** 목록 조회의 404 - 모듈의 `admin.enabled` 가 꺼진 서버(경로가 없다) */
export const isToolOff = (error: unknown) =>
  error instanceof ApiRequestError && error.apiError.status === 404
