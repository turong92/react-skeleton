import { ApiRequestError, ErrorCodes } from '@skeleton/api-client'
import { mergeLabels } from '@skeleton/ui'
import type { JobQueueLabels } from './labels'
import { defaultJobQueueLabels } from './labels.en'

export { isToolOff } from '@skeleton/api-client'

export function mergeJobQueueLabels(given?: Partial<JobQueueLabels>): JobQueueLabels {
  return mergeLabels(defaultJobQueueLabels, given)
}

/** 다시 시도 호출과 상세 조회의 실패를 한 문장으로 */
export function jobErrorMessage(error: unknown, labels: JobQueueLabels): string {
  if (!(error instanceof ApiRequestError)) return labels.errors.generic
  const { code, status } = error.apiError
  if (code === ErrorCodes.JOB_NOT_RETRYABLE) return labels.errors.notRetryable
  if (code === ErrorCodes.JOB_NOT_FOUND) return labels.errors.notFound
  if (status === 403) return labels.errors.forbidden
  return labels.errors.generic
}

export const isJobNotFound = (error: unknown) =>
  error instanceof ApiRequestError && error.apiError.code === ErrorCodes.JOB_NOT_FOUND
