const isPlainObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

/** 기본 문구 위에 앱이 준 문구를 덮는다 — 깊은 단계까지 합치고, `undefined` 는 기본 문구를 지우지 않는다. 배열 · 함수는 통째로 바뀐다 */
export function mergeLabels<T>(base: T, over: unknown): T {
  if (!isPlainObject(base) || !isPlainObject(over)) return (over === undefined ? base : over) as T
  const out: Record<string, unknown> = { ...base }
  for (const [key, value] of Object.entries(over)) {
    if (value !== undefined) out[key] = mergeLabels(base[key], value)
  }
  return out as T
}
