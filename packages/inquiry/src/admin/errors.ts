import { ApiRequestError, ErrorCodes } from '@skeleton/api-client'
import { mergeLabels } from '@skeleton/ui'
import type { InquiryAdminLabels } from './labels'
import { defaultInquiryAdminLabels } from './labels.en'

export { isToolOff } from '@skeleton/api-client'

export function mergeInquiryAdminLabels(given?: Partial<InquiryAdminLabels>): InquiryAdminLabels {
  return mergeLabels(defaultInquiryAdminLabels, given)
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
