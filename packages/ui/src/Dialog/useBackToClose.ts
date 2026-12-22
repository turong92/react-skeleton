import { useEffect, useRef } from 'react'

/** `history.state` 에 남기는 표시 — 이 칸까지 열린 창의 수. 공유 상태 없이 이 값만으로 누가 맨 위인지 안다 */
const STAMP = 'skeletonBackLayer'

/** 지금 칸까지 쌓은 창들의 고유 표(아래부터) — 깊이가 같아도 다른 화면에서 쌓은 칸을 가른다 */
const TOKENS = 'skeletonBackTokens'

type BackState = { [STAMP]?: number; [TOKENS]?: string[]; key?: string }

const stateNow = () => (window.history.state ?? {}) as BackState
const depthNow = () => stateNow()[STAMP] ?? 0

type Layer = {
  depth: number
  token: string
  /** 쌓을 때의 주소 · 라우터 key — 거둘 때 달라졌으면 누가 옮긴 것이라 `back()` 을 부르지 않는다 */
  href: string
  key: string | undefined
  alive: boolean
}

/**
 * 열려 있는 동안 history 에 한 칸을 쌓고, 뒤로 가기로 그 칸이 빠지면 `onClose` 를 부른다. 코드로 닫으면 쌓은 칸을 거둔다.
 */
export function useBackToClose(enabled: boolean, onClose: () => void) {
  const latest = useRef(onClose)
  /** 이 창이 쌓은 칸. StrictMode 의 effect 재실행에서 같은 칸을 다시 쓴다 */
  const layer = useRef<Layer | null>(null)

  useEffect(() => {
    latest.current = onClose
  })

  useEffect(() => {
    if (!enabled) return
    let mine = layer.current
    if (!mine || depthNow() !== mine.depth) {
      const depth = depthNow() + 1
      const token = Math.random().toString(36).slice(2)
      const below = (stateNow()[TOKENS] ?? []).slice(0, depth - 1)
      // 라우터가 쓰는 state 를 지우지 않는다
      window.history.pushState({ ...stateNow(), [STAMP]: depth, [TOKENS]: [...below, token] }, '')
      mine = {
        depth,
        token,
        href: window.location.href,
        key: stateNow().key,
        alive: true,
      }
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
          // 내 칸이 지금 칸의 아래에 없다(빠졌거나 다른 화면에서 쌓은 칸) — 더 기다리지 않는다
          if (depth < own.depth || stateNow()[TOKENS]?.[own.depth - 1] !== own.token) return true
          if (depth > own.depth) return false
          if (window.location.href === own.href && stateNow().key === own.key) window.history.back()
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
