/** 탭 저장소(`sessionStorage`)의 필요한 부분 */
type MeStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

export type MeCacheOptions<T> = {
  /** 보통 `sessionStorage`. `undefined`(서버 렌더 · 막힌 저장소)면 아무것도 두지 않는다 — import 시점이 아니라 앱이 만들 때 넘긴다 */
  storage: MeStorage | undefined
  /** 입구(앱 · 역할)마다 따로 — 같은 탭에서 두 입구를 오가도 서로의 답을 읽지 않는다 */
  key: string
  /** 저장된 값이 지금 모양인가(옛 모양 · 깨진 값은 버린다) */
  isValid: (value: unknown) => value is T
  /** 권한 · 열 수 있는 앱처럼 비어 있으면 다음 첫 칠이 빈 화면이 되는 답을 가려낸다 — 참이면 저장하지 않고(있던 값도 지운다) 읽을 때도 버린다. 기본: 모두 저장 */
  isEmpty?: (value: T) => boolean
}

export type MeCache<T> = {
  /** 이 계정의 직전 답. 다른 계정의 것이면 지우고 `undefined` — 다른 사람에게 앞 사람의 답이 먼저 그려지지 않게 */
  read(accountId: string | null): T | undefined
  /** 이 계정의 답으로 둔다. 빈 답이면 저장하지 않고 옛 값도 지운다 */
  write(accountId: string, value: T): void
  clear(): void
}

/**
 * 직전 `/me` 답을 탭 저장소에 **계정 id 와 함께** 두고 다음 방문의 첫 칠 초기값으로 쓴다(stale-while-revalidate) —
 * `useQuery({ initialData: () => cache.read(현재 계정 id), initialDataUpdatedAt: 0 })` 로 먼저 그린 뒤 곧장 새로 받는다.
 * 판정은 늘 새 `/me` 와 서버가 한다: `queryFn` 이 성공하면 `write`(요청을 시작할 때의 계정 id 로, 끝났을 때 계정이 같을 때만),
 * 오류 · 로그인 요구면 `clear`, 로그아웃 · 401 · 계정 전환은 `onAccountChange(session, cache.clear)`. 저장소가 막혀 있어도 던지지 않는다.
 */
export function createMeCache<T>({
  storage,
  key,
  isValid,
  isEmpty,
}: MeCacheOptions<T>): MeCache<T> {
  const clear = () => {
    try {
      storage?.removeItem(key)
    } catch {
      // 저장소가 막혀 있으면 캐시 없이 간다
    }
  }
  return {
    read(accountId) {
      try {
        const stored = JSON.parse(storage?.getItem(key) ?? 'null') as {
          accountId?: unknown
          value?: unknown
        } | null
        if (!stored) return undefined
        if (accountId === null || stored.accountId !== accountId || !isValid(stored.value)) {
          clear()
          return undefined
        }
        if (isEmpty?.(stored.value)) return undefined
        return stored.value
      } catch {
        return undefined
      }
    },
    write(accountId, value) {
      if (isEmpty?.(value)) return clear()
      try {
        storage?.setItem(key, JSON.stringify({ accountId, value }))
      } catch {
        // 같음
      }
    },
    clear,
  }
}
