/**
 * 테스트 · 스토리에서만 쓴다(`@skeleton/api-client/testing`, 런타임 번들에는 안 들어간다).
 * `localStorage` 자리에 넣는 메모리 저장소 — 무엇이 남았는지는 `data` 로 들여다본다.
 */
export function memoryStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial))
  return {
    data,
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
    removeItem: (key: string) => void data.delete(key),
  }
}
