/**
 * 배포 전에 열어 둔 탭이 지금은 없는 옛 조각 파일(`assets/*-<해시>.js`)을 부르면 화면이 깨진다. Vite 는 그때 `vite:preloadError` 를 쏘므로 새 판으로 한 번 다시 연다.
 * 새로 연 뒤에도 또 실패하면(진짜 없는 파일 · 망 끊김) 되풀이하지 않게 잠깐 표시를 남겨 두고, 그때는 원래 오류 화면에 맡긴다.
 * 표시를 남길 저장소가 없거나 쓰기가 막히면 끝없이 새로고침할 수 있어 아예 새로고침하지 않는다.
 */
const MARK = 'stale-chunk-reload'
const WINDOW_MS = 60_000

/**
 * 1분에 한 번만 새 판으로 다시 연다. 다시 열었으면 true, 표시가 걸렸거나 저장소가 없으면 false(화면에 맡긴다).
 * `href` 가 있으면 그 주소로(누른 길이 아직 안 열렸을 때 가려던 곳), 없으면 지금 주소.
 */
export function reloadOnceForNewVersion(
  target: Window = window,
  storage: Pick<Storage, 'getItem' | 'setItem'> | null = safeSession(),
  now: () => number = Date.now,
  href?: string,
): boolean {
  // 표시를 남길 수 없으면(저장소 없음 · 막힘) 되풀이를 못 막는다 — 새로고침하지 않고 원래 오류 화면에 맡긴다
  if (!storage) return false
  try {
    const last = Number(storage.getItem(MARK) ?? 0)
    if (now() - last < WINDOW_MS) return false
    storage.setItem(MARK, String(now()))
  } catch {
    return false
  }
  if (href) target.location.assign(href)
  else target.location.reload()
  return true
}

/** 조각(JS · CSS)을 못 받아 난 오류인가 — 배포로 사라진 옛 파일을 부를 때(브라우저마다 문구가 다르다) */
export function isChunkLoadError(error: unknown): boolean {
  if (!(error instanceof Error)) return false
  return /dynamically imported module|Unable to preload CSS|Importing a module script failed/i.test(
    error.message,
  )
}

export type StaleChunkReload = {
  /**
   * 실패해도 무시하는 미리 받기를 감싼다. Vite 는 import 실패에도 `vite:preloadError` 를 먼저 쏘므로, 감싸지 않으면
   * 망이 잠깐 끊긴 것만으로 전체가 새로고침돼 저장 안 된 작업이 사라진다. 이동 중 실패는 그대로 새로고침 대상이다.
   */
  quiet: (task: () => Promise<unknown>) => Promise<void>
  uninstall: () => void
}

/** `intended` — 화면 이동 중이면 가려던 주소(라우터가 알려 준다). lazy 조각이 실패하면 주소는 아직 옛 화면이다 */
export function installStaleChunkReload(
  target: Window = window,
  storage: Pick<Storage, 'getItem' | 'setItem'> | null = safeSession(),
  now: () => number = Date.now,
  intended: () => string | undefined = () => undefined,
): StaleChunkReload {
  /** 도는 미리 받기 수 — 그 동안 난 조각 실패는 화면 이동이 아니라 미리 받기 몫이라 새로고침하지 않는다 */
  let quiet = 0
  const onError = (event: Event) => {
    if (quiet > 0) return
    if (reloadOnceForNewVersion(target, storage, now, intended())) event.preventDefault()
  }
  target.addEventListener('vite:preloadError', onError)
  return {
    quiet: async (task) => {
      quiet++
      try {
        await task()
      } finally {
        quiet--
      }
    },
    uninstall: () => target.removeEventListener('vite:preloadError', onError),
  }
}

function safeSession(): Storage | null {
  try {
    return window.sessionStorage
  } catch {
    return null
  }
}
