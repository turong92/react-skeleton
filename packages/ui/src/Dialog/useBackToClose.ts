import { useEffect, useRef } from 'react'

/** `history.state` 에 남기는 표시 — 이 칸까지 열린 창의 수. 공유 상태 없이 이 값만으로 누가 맨 위인지 안다 */
const STAMP = 'skeletonBackLayer'

const depthNow = () =>
  (window.history.state as Record<string, number> | null | undefined)?.[STAMP] ?? 0

/**
 * 열려 있는 동안 history 에 한 칸을 쌓고, 뒤로 가기로 그 칸이 빠지면 `onClose` 를 부른다. 코드로 닫으면 쌓은 칸을 거둔다.
 */
export function useBackToClose(enabled: boolean, onClose: () => void) {
  const latest = useRef(onClose)
  /** 이 창이 쌓은 칸. StrictMode 의 effect 재실행에서 같은 칸을 다시 쓴다 */
  const layer = useRef<{ depth: number; alive: boolean } | null>(null)

  useEffect(() => {
    latest.current = onClose
  })

  useEffect(() => {
    if (!enabled) return
    let mine = layer.current
    if (!mine || depthNow() !== mine.depth) {
      mine = { depth: depthNow() + 1, alive: true }
      // 라우터가 쓰는 state 를 지우지 않는다
      window.history.pushState(
        { ...(window.history.state as object | null), [STAMP]: mine.depth },
        '',
      )
      layer.current = mine
    }
    const own = mine
    own.alive = true
    const onPop = () => {
      if (depthNow() >= own.depth) return
      layer.current = null
      latest.current()
    }
    window.addEventListener('popstate', onPop)

    return () => {
      window.removeEventListener('popstate', onPop)
      own.alive = false
      queueMicrotask(() => {
        if (own.alive || layer.current !== own) return
        layer.current = null
        /** 내 칸이 맨 위면 거둔다. 더 위에 칸이 있으면 `false` — 그 칸이 빠진 뒤에 다시 본다 */
        const retire = () => {
          const depth = depthNow()
          if (depth > own.depth) return false
          if (depth === own.depth) window.history.back()
          return true
        }
        if (retire()) return
        const wait = () => {
          if (retire()) window.removeEventListener('popstate', wait)
        }
        window.addEventListener('popstate', wait)
      })
    }
  }, [enabled])
}
