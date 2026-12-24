import { ApiRequestError, ErrorCodes } from '@skeleton/api-client'
import { mergeLabels } from '@skeleton/ui'
import type { RewardsAdminLabels } from './labels'
import { defaultRewardsAdminLabels } from './labels.admin.en'

export { isToolOff } from '@skeleton/api-client'

export function mergeAdminLabels(given?: Partial<RewardsAdminLabels>): RewardsAdminLabels {
  return mergeLabels(defaultRewardsAdminLabels, given)
}

/** 운영 호출의 실패를 한 문장으로 - `POINT.INSUFFICIENT` 는 잔액 문구, 404 는 꺼진 도구(또는 없는 항목) */
export function adminErrorMessage(error: unknown, labels: RewardsAdminLabels): string {
  if (!(error instanceof ApiRequestError)) return labels.errors.generic
  const { code, status } = error.apiError
  if (code === ErrorCodes.POINT_INSUFFICIENT) return labels.errors.insufficient
  if (code === ErrorCodes.BADGE_CODE_TAKEN) return labels.errors.codeTaken
  if (code === ErrorCodes.BADGE_ARCHIVED) return labels.errors.badgeArchived
  if (code === ErrorCodes.COUPON_ISSUE_CLOSED) return labels.errors.issueClosed
  if (code === ErrorCodes.COUPON_DEFINITION_INVALID) return labels.errors.definitionInvalid
  if (code === ErrorCodes.CAMPAIGN_REFERRAL_NOT_PENDING) return labels.errors.referralNotPending
  if (code === ErrorCodes.CAMPAIGN_REFERRAL_NOT_CANCELABLE)
    return labels.errors.referralNotCancelable
  if (code === ErrorCodes.COMMON_VALIDATION_FAILED || status === 400)
    return labels.errors.validation
  if (status === 404) return labels.errors.notFound
  return labels.errors.generic
}
