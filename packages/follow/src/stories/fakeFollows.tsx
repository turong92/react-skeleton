import { ApiRequestError } from '@skeleton/api-client'
import { FollowAlertToggle } from '../FollowAlertToggle'
import { FollowButton } from '../FollowButton'
import type { FollowsApi, FollowState } from '../followsApi'
import type { FollowAlertLabels, FollowButtonLabels } from '../labels'
import { useFollow } from '../useFollow'
import { ON } from './states'

/** 바로 답하는 서버 흉내. `code` 를 주면 모든 요청이 그 409 로 실패한다 */
function fakeFollowsApi(code?: string): FollowsApi {
  const answer = async <T,>(value: T): Promise<T> => {
    if (!code) return value
    throw new ApiRequestError(
      { code, title: code, status: 409, timestamp: '2026-01-01T00:00:00Z' },
      'trace',
      'span',
      'traceparent',
    )
  }
  return {
    follow: (_kind, _id, input) => answer({ ...ON, alert: input?.alert ?? true }),
    unfollow: () => answer(undefined),
    setAlert: (_kind, _id, on) => answer({ ...ON, alert: on }),
    list: () => answer({ items: [], nextCursor: null }),
  }
}

export type FollowDemoProps = {
  state: FollowState
  signedIn?: boolean
  /** 모든 요청을 이 코드로 실패시킨다 */
  failWith?: string
  onSignInRequired: () => void
  buttonLabels?: Partial<FollowButtonLabels>
  alertLabels?: Partial<FollowAlertLabels>
}

/** 앱이 하는 조립 — 훅 하나를 두 부품이 나눠 쓴다 */
export function FollowDemo({
  state,
  signedIn = true,
  failWith,
  onSignInRequired,
  buttonLabels,
  alertLabels,
}: FollowDemoProps) {
  const follow = useFollow(fakeFollowsApi(failWith), {
    kind: 'author',
    id: '7',
    accountId: signedIn ? 'me' : null,
    state,
  })
  return (
    <div style={{ display: 'grid', gap: 'var(--space-md)' }}>
      <FollowButton follow={follow} onSignInRequired={onSignInRequired} labels={buttonLabels} />
      <FollowAlertToggle follow={follow} labels={alertLabels} />
    </div>
  )
}
