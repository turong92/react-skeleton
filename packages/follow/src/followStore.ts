import { ApiRequestError, ErrorCodes, isErrorCode } from '@skeleton/api-client'
import type { FollowsApi, FollowState } from './followsApi'

export const NOT_FOLLOWING: FollowState = { following: false, alert: false, since: null }

export type FollowError = {
  /** 어느 부품이 알릴지 */
  at: 'follow' | 'alert'
  reason: 'limit' | 'notFollowing' | 'notFound' | 'rateLimited' | 'failed'
}

export type FollowSnapshot = {
  /** 보이는 값 — 누른 뜻이 바로 비친다 */
  following: boolean
  alert: boolean
  /** 서버가 확인한 팔로우라 알림을 바꿀 수 있다 */
  canAlert: boolean
  pending: boolean
  error: FollowError | null
}

/** 마지막으로 누른 뜻. `alert` 가 없으면 서버가 정한다(새 팔로우는 켬) */
type Intent = { following: boolean; alert?: boolean }
type Step = 'follow' | 'unfollow' | 'alert'
type Send = { api: FollowsApi; onChange?: (state: FollowState) => void }

const same = (a: FollowState, b: FollowState) =>
  a.following === b.following && a.alert === b.alert && a.since === b.since

function nextStep(confirmed: FollowState, want: Intent): Step | null {
  if (want.following !== confirmed.following) return want.following ? 'follow' : 'unfollow'
  if (want.following && want.alert !== undefined && want.alert !== confirmed.alert) return 'alert'
  return null
}

function reasonOf(error: unknown): FollowError['reason'] {
  if (isErrorCode(error, ErrorCodes.FOLLOW_LIMIT_REACHED)) return 'limit'
  const status = error instanceof ApiRequestError ? error.apiError.status : 0
  return status === 404 ? 'notFound' : status === 429 ? 'rateLimited' : 'failed'
}

/**
 * 대상 하나의 팔로우 상태(React 를 모른다). 요청은 한 번에 하나만 보내고, 끝났을 때 마지막 뜻이 다르면 이어 보낸다 —
 * 답이 뒤바뀌어 와도 화면과 서버가 마지막에 누른 것으로 맞는다.
 */
export function createFollowStore(kind: string, id: string, initial: FollowState) {
  let confirmed = initial
  let intent: Intent | null = null
  let error: FollowError | null = null
  let sending = false
  /** 화면에 붙어 있다 — 아니면 아직 안 보낸 것은 버린다 */
  let attached = false
  /** 계정이 바뀌었다 — 이미 나간 요청의 답도 알리지 않는다 */
  let abandoned = false
  /** 보내는 중에 앱이 준 상태. 그 뒤에 서버의 답이 오면 답이 더 새것이라 버린다 */
  let held: FollowState | null = null
  /** 아직 보내지 않은 「팔로우」를 사용자가 눌렀다(알림 스위치가 만든 뜻이 아니다) */
  let followPressed = false
  const listeners = new Set<() => void>()

  const read = (): FollowSnapshot => ({
    following: intent?.following ?? confirmed.following,
    alert: intent?.alert ?? confirmed.alert,
    canAlert: confirmed.following && (intent?.following ?? true),
    pending: sending,
    error,
  })
  let snapshot = read()
  const emit = () => {
    snapshot = read()
    listeners.forEach((listener) => listener())
  }

  const perform = async (step: Step, want: Intent, api: FollowsApi): Promise<FollowState> => {
    if (step === 'alert') return api.setAlert(kind, id, want.alert === true)
    if (step === 'follow') {
      return api.follow(kind, id, want.alert === undefined ? {} : { alert: want.alert })
    }
    await api.unfollow(kind, id)
    return NOT_FOLLOWING
  }

  const drain = async () => {
    /** 실패한 걸음 — 서버가 받았는지 알 수 없어 다음에는 확인된 값과 비교하지 않고 최신 뜻을 그대로 보낸다 */
    let uncertain: Step | null = null
    while (intent && attached) {
      const want: Intent = intent
      const step: Step | null = !uncertain
        ? nextStep(confirmed, want)
        : !want.following
          ? 'unfollow'
          : uncertain === 'alert'
            ? 'alert'
            : 'follow'
      if (!step) break
      try {
        const result = await perform(step, want, latest.api)
        confirmed = result
        held = null
        uncertain = null
        if (step === 'follow') followPressed = false
      } catch (cause) {
        if (isErrorCode(cause, ErrorCodes.FOLLOW_NOT_FOLLOWING)) {
          // 다른 곳에서 취소한 것 — 사용자가 팔로우를 새로 눌렀을 때만 다시 팔로우한다. 그사이 여기서도 취소했으면 알릴 것이 없다
          confirmed = NOT_FOLLOWING
          held = null
          uncertain = null
          if (followPressed) continue
          error = intent.following ? { at: 'alert', reason: 'notFollowing' } : null
          break
        }
        if (intent === want) {
          error = { at: step === 'alert' ? 'alert' : 'follow', reason: reasonOf(cause) }
          break
        }
        uncertain = step
      }
    }
  }

  let latest: Send
  const want = async (next: Intent, send: Send) => {
    latest = send
    intent = next
    error = null
    if (sending) return emit()
    sending = true
    emit()
    const before = confirmed
    await drain()
    const answered = confirmed
    const fromApp = held
    if (fromApp) {
      confirmed = fromApp
      // 실패로 보였지만 서버에는 뜻대로 되어 있다
      if (intent && !nextStep(fromApp, intent)) error = null
    }
    held = null
    intent = null
    followPressed = false
    sending = false
    emit()
    const changed = answered.following !== before.following || answered.alert !== before.alert
    if (!abandoned && !fromApp && changed) latest.onChange?.(answered)
  }

  return {
    subscribe(listener: () => void) {
      listeners.add(listener)
      return () => void listeners.delete(listener)
    },
    getSnapshot: () => snapshot,
    /** 화면 값이 아니라 마지막 뜻을 뒤집는다 — 다시 그리기 전에 두 번 눌러도 맞다 */
    toggle(send: Send) {
      const alert = intent ? intent.alert : confirmed.following ? confirmed.alert : undefined
      followPressed = !snapshot.following
      void want({ following: followPressed, alert }, send)
    },
    setAlert(on: boolean, send: Send) {
      if (snapshot.canAlert) void want({ following: true, alert: on }, send)
    },
    /** 앱이 새로 받은 상태. 보내는 중이면 들고 있다가 끝난 뒤 맞춘다 */
    accept(state: FollowState) {
      if (sending) {
        held = state
        return
      }
      if (same(confirmed, state)) return
      confirmed = state
      error = null
      emit()
    },
    attach() {
      attached = true
    },
    /** 화면에서 내려갔다. 아직 안 보낸 것만 버리고, 이미 나간 요청의 답은 알린다 */
    detach() {
      attached = false
    },
    /** 계정이 바뀌었다. 이미 나간 요청의 답도 알리지 않는다 */
    abandon() {
      attached = false
      abandoned = true
    },
  }
}

export type FollowStore = ReturnType<typeof createFollowStore>
