// 새 웹 버전 감지 — 빌드가 남긴 version.json(`@skeleton/app-control/vite`)을 내 빌드 번호와 견준다.
// 서버 설정(최소 · 권장 버전, AppControlGate)과 따로다 — 서버 없이 「새 판이 배포됐다」만 안다. 무엇을 할지는 앱이 정한다.
import { useEffect, useState } from 'react'

/** 배포된 빌드 번호가 내 것과 다르면 true — 개발(`dev`) · 못 읽음은 false */
export function isNewerBuild(mine: string, served: unknown): boolean {
  if (mine === 'dev' || typeof served !== 'object' || served === null) return false
  const build = (served as { build?: unknown }).build
  return typeof build === 'string' && build !== mine
}

export type NewBuildOptions = {
  /** 이 화면의 빌드 번호 — `appBuild()` 플러그인을 썼으면 `__APP_BUILD__` */
  current: string
  url?: string
  intervalMs?: number
}

/** 새 버전이 배포됐으면 true. 화면이 다시 보일 때 · 창에 돌아올 때 · `intervalMs`(기본 5분)마다 확인한다 */
export function useNewBuild({
  current,
  url = '/version.json',
  intervalMs = 5 * 60_000,
}: NewBuildOptions): boolean {
  const [stale, setStale] = useState(false)
  useEffect(() => {
    // 개발 빌드는 견줄 것이 없고, 새 판을 안 뒤에는 더 물을 것이 없다
    if (current === 'dev' || stale) return
    let alive = true
    let busy = false // focus · visibilitychange 가 겹쳐 온다
    const check = async () => {
      if (busy || document.visibilityState !== 'visible') return
      busy = true
      try {
        const res = await fetch(url, { cache: 'no-store' })
        if (res.ok && isNewerBuild(current, await res.json()) && alive) setStale(true)
      } catch {
        // 다음에
      } finally {
        busy = false
      }
    }
    const onReturn = () => void check()
    document.addEventListener('visibilitychange', onReturn)
    window.addEventListener('focus', onReturn)
    const timer = setInterval(onReturn, intervalMs)
    return () => {
      alive = false
      document.removeEventListener('visibilitychange', onReturn)
      window.removeEventListener('focus', onReturn)
      clearInterval(timer)
    }
  }, [current, url, intervalMs, stale])
  return stale
}
