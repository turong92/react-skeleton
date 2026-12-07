import { ApiRequestError, ErrorCodes } from '@skeleton/api-client'
import type { JobQueueLabels } from './labels'
import { defaultJobQueueLabels } from './labels.en'

export function mergeJobQueueLabels(given?: Partial<JobQueueLabels>): JobQueueLabels {
  const base = defaultJobQueueLabels
  if (!given) return base
  const out: Record<string, unknown> = { ...base }
  for (const [key, value] of Object.entries(given)) {
    const original = (base as Record<string, unknown>)[key]
    out[key] =
      typeof original === 'object' && original !== null && typeof value === 'object'
        ? { ...original, ...value }
        : value
  }
  return out as JobQueueLabels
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

/** 목록 조회의 404 - 운영 경로가 없는 서버(도구가 꺼짐) */
export const isToolOff = (error: unknown) =>
  error instanceof ApiRequestError && error.apiError.status === 404

export const isJobNotFound = (error: unknown) =>
  error instanceof ApiRequestError && error.apiError.code === ErrorCodes.JOB_NOT_FOUND
