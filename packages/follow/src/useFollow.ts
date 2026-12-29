import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import type { FollowsApi, FollowState } from './followsApi'
import {
  createFollowStore,
  NOT_FOLLOWING,
  type FollowSnapshot,
  type FollowStore,
} from './followStore'

export type UseFollowOptions = {
  /** 대상의 종류와 id(백엔드 `FollowTargetSource` 가 아는 것) */
  kind: string
  id: string
  /** 로그인한 계정의 id, 안 했으면 null. 바뀌면 앞 계정의 상태와 아직 안 보낸 요청을 버린다 */
  accountId: string | null
  /** 앱의 응답이 준 내 상태. 값이 달라지면 따라간다(보내는 중이면 끝난 뒤) */
  state: FollowState
  /**
   * 서버가 확인한 상태가 바뀐 뒤 — 앱의 조회를 고치거나 다시 읽는다. `state` 를 다시 읽는 앱은 꼭 준다:
   * 안 주면 `state` 가 누르기 전 값에 머물러, 나중에 같은 값으로 다시 읽은 것을 알아보지 못한다
   */
  onChange?: (state: FollowState) => void
}

export type Follow = FollowSnapshot & {
  signedIn: boolean
  toggle(): void
  setAlert(on: boolean): void
}

/** 대상 하나의 팔로우. 답을 `FollowButton` 과 `FollowAlertToggle` 에 같이 넘긴다 */
export function useFollow(
  api: FollowsApi,
  { kind, id, accountId, state, onChange }: UseFollowOptions,
): Follow {
  const signedIn = accountId !== null
  const { following, alert, since } = signedIn ? state : NOT_FOLLOWING

  const key = JSON.stringify([accountId, kind, id])
  const open = () => ({ key, store: createFollowStore(kind, id, { following, alert, since }) })
  const [held, setHeld] = useState(open)
  let current = held
  if (held.key !== key) {
    current = open()
    setHeld(current)
  }
  const { store } = current
  const snapshot = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot)

  // 대상만 바뀌면 계정이 그대로임을 아니 앞 대상의 마지막 뜻까지 보낸다. 계정이 바뀌면 앞 계정의 것을 모두 뗀다
  const opened = useRef<{ accountId: string | null; stores: Set<FollowStore> } | null>(null)
  useEffect(() => {
    if (opened.current?.accountId !== accountId) {
      opened.current?.stores.forEach((old) => old.abandon())
      opened.current = { accountId, stores: new Set() }
    }
    opened.current?.stores.add(store)
    store.attach()
  }, [accountId, store])
  // 화면에서 내려가면 그 뒤에 계정이 바뀌어도 알 수 없다 — 더 보내지 않는다(StrictMode 는 위 effect 가 다시 붙인다)
  useEffect(
    () => () => {
      opened.current?.stores.forEach((old) => old.detach())
      opened.current = null
    },
    [],
  )

  useEffect(() => store.accept({ following, alert, since }), [store, following, alert, since])

  return {
    ...snapshot,
    signedIn,
    toggle: () => {
      if (signedIn) store.toggle({ api, onChange })
    },
    setAlert: (on) => {
      if (signedIn) store.setAlert(on, { api, onChange })
    },
  }
}
