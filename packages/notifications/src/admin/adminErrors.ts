import { ApiRequestError, ErrorCodes } from '@skeleton/api-client'
import { mergeLabels } from '@skeleton/ui'
import type { BroadcastAdminLabels } from './labels'
import { defaultBroadcastAdminLabels } from './labels.en'

export { isToolOff } from '@skeleton/api-client'

export function mergeBroadcastLabels(given?: Partial<BroadcastAdminLabels>): BroadcastAdminLabels {
  return mergeLabels(defaultBroadcastAdminLabels, given)
}

/** 운영 호출의 실패를 한 문장으로 - 서버 코드마다 문구가 있고, 나머지는 상태 코드로 */
export function broadcastErrorMessage(error: unknown, labels: BroadcastAdminLabels): string {
  if (!(error instanceof ApiRequestError)) return labels.errors.generic
  const { code, status } = error.apiError
  const t = labels.errors
  const byCode: Record<string, string> = {
    [ErrorCodes.BROADCAST_NOT_FOUND]: t.notFound,
    [ErrorCodes.BROADCAST_INVALID_STATE]: t.invalidState,
    [ErrorCodes.BROADCAST_UNKNOWN_TYPE]: t.unknownType,
    [ErrorCodes.BROADCAST_UNKNOWN_CHANNEL]: t.unknownChannel,
    [ErrorCodes.BROADCAST_UNKNOWN_AUDIENCE]: t.unknownAudience,
    [ErrorCodes.BROADCAST_INVALID_AUDIENCE]: t.invalidAudience,
    [ErrorCodes.BROADCAST_INVALID_LINK]: t.invalidLink,
    [ErrorCodes.BROADCAST_INVALID_SCHEDULE]: t.invalidSchedule,
    [ErrorCodes.BROADCAST_TEST_TOO_SOON]: t.testTooSoon,
  }
  const known = byCode[code]
  if (known) return known
  if (status === 403) return t.forbidden
  if (status === 404) return t.notFound
  if (status === 400 || code === ErrorCodes.COMMON_VALIDATION_FAILED) return t.validation
  return t.generic
}
