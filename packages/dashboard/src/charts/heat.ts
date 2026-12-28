/** 히트맵 칸 계산(순수 함수) - 판은 계약 §3c 의 `totals` · `hours`(행 0 = 월요일, 열 = 시) */

/** 농도 단계 수(0 은 따로 - 값이 0 인 칸) */
export const HEAT_LEVELS = 5

/** 칸 평균 = 합 ÷ 그 칸에 든 시간 수. 시간이 0 인 칸(기간에 없던 시 · 여름시간에 빠진 시)은 null = 빈 칸 */
export function heatAverages(totals: number[][], hours: number[][]): (number | null)[][] {
  return totals.map((row, d) =>
    row.map((total, h) => {
      const count = hours[d]?.[h] ?? 0
      return count > 0 ? total / count : null
    }),
  )
}

/** 농도 단계 - 빈 칸 null, 0 은 0, 나머지는 (0, max] 를 다섯으로 나눈 1~5 */
export function heatLevel(value: number | null, max: number): number | null {
  if (value === null) return null
  if (value <= 0 || max <= 0) return 0
  return Math.min(HEAT_LEVELS, Math.max(1, Math.ceil((value / max) * HEAT_LEVELS)))
}

/** 기간에 실제로 든 요일 수 - 7보다 적으면 「7일 이상 고르면」 안내 */
export function seenWeekdays(hours: number[][]): number {
  return hours.filter((row) => row.some((count) => count > 0)).length
}

/** 월요일부터 일요일까지 짧은 요일 이름(locale) */
export function weekdayNames(locale?: string): string[] {
  const format = new Intl.DateTimeFormat(locale, { weekday: 'short', timeZone: 'UTC' })
  // 2024-01-01 은 월요일
  return Array.from({ length: 7 }, (_, d) => format.format(Date.UTC(2024, 0, 1 + d)))
}
