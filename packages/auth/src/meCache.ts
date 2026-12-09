/** 탭 저장소(`sessionStorage`)의 필요한 부분 */
type MeStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

export type MeCacheOptions<T> = {
  /** 보통 `sessionStorage`. `undefined`(서버 렌더 · 막힌 저장소)면 아무것도 두지 않는다 — import 시점이 아니라 앱이 만들 때 넘긴다 */
  storage: MeStorage | undefined
  /** 입구(앱 · 역할)마다 따로 — 같은 탭에서 두 입구를 오가도 서로의 답을 읽지 않는다 */
  key: string
  /** 저장된 값이 지금 모양인가(옛 모양 · 깨진 값은 버린다) */
  isValid: (value: unknown) => value is T
  /** 비어 있어 두면 다음 첫 칠이 빈 화면이 되는 답(열 수 있는 앱 · 권한이 없음)은 저장하지 않는다. 기본: 모두 저장 */
  isEmpty?: (value: T) => boolean
}

export type MeCache<T> = {
  read(): T | undefined
  write(value: T): void
  clear(): void
}

/**
 * 직전 `/me` 답을 탭 저장소에 두고 다음 방문의 첫 칠 초기값으로 쓴다(stale-while-revalidate) —
 * `useQuery({ initialData: cache.read, initialDataUpdatedAt: 0 })` 로 먼저 그린 뒤 곧장 새로 받는다.
 * 판정은 늘 새 `/me` 와 서버가 한다: `queryFn` 이 성공하면 `write`, 오류 · 로그인 요구면 `clear`,
 * 로그아웃 · 401 · 계정 전환은 `onAccountChange(session, cache.clear)`. 저장소가 막혀 있어도 던지지 않는다.
 */
export function createMeCache<T>({
  storage,
  key,
  isValid,
  isEmpty,
}: MeCacheOptions<T>): MeCache<T> {
  return {
    read() {
      try {
        const value: unknown = JSON.parse(storage?.getItem(key) ?? 'null')
        return isValid(value) ? value : undefined
      } catch {
        return undefined
      }
    },
    write(value) {
      if (isEmpty?.(value)) return
      try {
        storage?.setItem(key, JSON.stringify(value))
      } catch {
        // 저장소가 막혀 있으면 캐시 없이 간다
      }
    },
    clear() {
      try {
        storage?.removeItem(key)
      } catch {
        // 같음
      }
    },
  }
}
