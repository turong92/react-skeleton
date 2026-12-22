import { useCallback, useEffect, useRef } from 'react'
import { useBlocker, useLocation } from 'react-router-dom'

/**
 * 저장 안 된 변경이 있을 때 나가면 막는다 — 화면 안 이동(라우터)은 `blocker`(확인 창을 직접 띄운다), 탭 닫기 · 새로고침은 브라우저 경고.
 * 저장하고 곧바로 이동하는 곳(첫 저장 뒤 주소 바꾸기 · 삭제 뒤 목록)은 `allowLeave()` 를 먼저 부른다 —
 * 상태 갱신이 렌더에 닿기 전에 이동이 일어나 옛 값(저장 안 됨)으로 막히는 것을 피한다.
 * 같은 주소 안의 이동(검색어 · 해시)은 막지 않는다. data router(`createBrowserRouter` 등)에서만 동작한다.
 */
export function useUnsavedGuard(unsaved: boolean) {
  const allowed = useRef(false)
  const { pathname } = useLocation()
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      unsaved && !allowed.current && currentLocation.pathname !== nextLocation.pathname,
  )

  useEffect(() => {
    // 한 번의 `allowLeave()` 는 지금 화면 · 지금 상태의 몫이다
    allowed.current = false
    if (!unsaved) return
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      if (allowed.current) return
      event.preventDefault()
      event.returnValue = '' // 옛 브라우저용
    }
    window.addEventListener('beforeunload', onBeforeUnload)
    return () => window.removeEventListener('beforeunload', onBeforeUnload)
  }, [unsaved, pathname])

  const allowLeave = useCallback(() => {
    allowed.current = true
  }, [])
  return { blocker, allowLeave }
}
