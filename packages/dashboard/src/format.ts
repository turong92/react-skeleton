import { formatInstant } from '@skeleton/time'
import { formatMoney, type FormatMoneyOptions } from '@skeleton/ui'
import type { DashboardAmount, DashboardInterval, DashboardMetric, DashboardUnit } from './types'

export { formatMoney } from '@skeleton/ui'
export type FormatOptions = FormatMoneyOptions

/**
 * 값 한 개를 단위에 맞게 쓴다. `PERCENT` 는 **100분의 1 퍼센트(bp)** 정수로 가정한다(3820 → 38.2%) — 계약 C1 이 자릿수를 정하지 않아 이 가정을 둔다.
 */
export function formatValue(
  amount: DashboardAmount,
  unit: DashboardUnit,
  options: FormatOptions = {},
): string {
  if (unit === 'MONEY' && amount.currency) {
    return formatMoney(amount.amount, amount.currency, options)
  }
  if (unit === 'PERCENT') {
    return `${new Intl.NumberFormat(options.locale, { maximumFractionDigits: 1 }).format(amount.amount / 100)}%`
  }
  return new Intl.NumberFormat(options.locale).format(amount.amount)
}

/** 그래프 · 순위의 숫자(통화 없음) */
export function formatCount(value: number, locale?: string): string {
  return new Intl.NumberFormat(locale).format(value)
}

/** 그래프의 값 — 돈이면 타일의 첫 통화(`value[0]`)로 쓴다. 계약상 `series` 의 통화는 `value[0]` 의 통화이고, 매출이 0 인 기간도 설정 통화(없으면 직전 기간 통화) 0 한 줄이 온다 */
export function formatSeriesValue(
  value: number,
  metric: Pick<DashboardMetric, 'unit' | 'value'>,
  options: FormatOptions = {},
): string {
  return formatValue(
    {
      amount: value,
      currency: metric.unit === 'MONEY' ? (metric.value?.[0]?.currency ?? null) : null,
    },
    metric.unit,
    options,
  )
}

export type Delta =
  /** 비교를 끈 상태 — 아무것도 그리지 않는다 */
  | { kind: 'off' }
  /** 비교를 켰는데 서버가 직전 값을 주지 않았다(활성 이용자) 또는 값이 없다 */
  | { kind: 'unavailable' }
  /** 직전이 0 이라 퍼센트를 낼 수 없다 */
  | { kind: 'new' }
  | { kind: 'flat'; percent: 0 }
  | { kind: 'up' | 'down'; percent: number }

/** 직전 기간 대비 증감. 돈은 같은 통화끼리만 비교하고, 같은 통화의 직전 값이 없으면 증감을 내지 않는다(`unavailable`) */
export function deltaOf(metric: DashboardMetric, compare: boolean): Delta {
  if (!compare) return { kind: 'off' }
  const current = metric.value?.[0]
  if (metric.status !== 'OK' || !current || !metric.previousValue) return { kind: 'unavailable' }
  // 같은 통화의 직전 값만 비교한다 - 다른 통화(KRW 이번 vs USD 직전)와 견주지 않는다
  const previous = metric.previousValue.find((v) => v.currency === current.currency)
  if (!previous) return { kind: 'unavailable' }
  if (previous.amount === 0)
    return current.amount === 0 ? { kind: 'flat', percent: 0 } : { kind: 'new' }
  const percent = Math.round(((current.amount - previous.amount) / previous.amount) * 1000) / 10
  if (percent === 0) return { kind: 'flat', percent: 0 }
  return percent > 0 ? { kind: 'up', percent } : { kind: 'down', percent: Math.abs(percent) }
}

/** 퍼센트 한 자리 — `12.4%` */
export function formatPercent(value: number, locale?: string): string {
  return `${new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(value)}%`
}

/** 그래프 눈금 · 툴팁의 시각 — 시간별이면 「14:00」, 일별이면 「10/26」, 주별이면 「10/26~」 */
export function formatPointLabel(
  at: string,
  interval: DashboardInterval,
  zone: string,
  locale?: string,
): string {
  const options: Intl.DateTimeFormatOptions =
    interval === 'HOUR'
      ? { hour: 'numeric', minute: '2-digit', hour12: false }
      : { month: 'numeric', day: 'numeric' }
  const text = new Intl.DateTimeFormat(locale, { timeZone: zone, ...options }).format(new Date(at))
  return interval === 'WEEK' ? `${text}~` : text
}

/**
 * 국가 코드(`KR`)를 보는 사람의 언어 이름(「대한민국」 · `South Korea`)으로. Cloudflare 는 ISO 국가 코드를 준다.
 * 코드가 아니거나(`T1` 토르 · `XX` 알 수 없음 - 이름이 코드 그대로 돌아온다) 모르는 코드면 코드 그대로, GA 처럼 이미 이름이면 그대로
 */
export function regionLabel(code: string, locale?: string): string {
  if (!/^([A-Za-z]{2}|\d{3})$/.test(code)) return code
  try {
    const name = new Intl.DisplayNames(locale ? [locale] : undefined, { type: 'region' }).of(
      code.toUpperCase(),
    )
    return name && name !== code.toUpperCase() ? name : code
  } catch {
    return code
  }
}

/**
 * 목표 대비 진도(0.5 = 50%) - 첫 값(`value[0]`) ÷ 기간 목표. 100% 를 넘으면 1 보다 크고 순매출이 음수면 0 보다 작다.
 * 목표 · 숫자가 없거나 첫 통화가 목표 통화와 다르면 null
 */
export function targetProgress(metric: DashboardMetric): number | null {
  const current = metric.value?.[0]
  const target = metric.target?.value
  if (metric.status !== 'OK' || !current || !target || target.amount <= 0) return null
  if (current.currency !== target.currency) return null
  return current.amount / target.amount
}

/** 통화의 소수 자릿수(`Intl` - KRW 0 · USD 2), 돈이 아니면 0 */
function digitsOf(currency: string | null): number {
  if (!currency) return 0
  try {
    return (
      new Intl.NumberFormat('en-US', { style: 'currency', currency }).resolvedOptions()
        .maximumFractionDigits ?? 0
    )
  } catch {
    return 0
  }
}

/**
 * 목표 입력칸의 글자(통화의 큰 단위 - 원 · 달러) → 서버의 최소 단위 정수. 부동소수를 거치지 않고 글자를 잘라 읽는다.
 * 천 단위 쉼표 · 앞뒤 공백은 받고, 비었거나 0 이하 · 자릿수보다 긴 소수 · 숫자가 아닌 글자는 null
 */
export function parseTargetInput(text: string, currency: string | null): number | null {
  const digits = digitsOf(currency)
  const match = /^(\d+)(?:\.(\d+))?$/.exec(text.trim().replace(/,/g, ''))
  if (!match) return null
  const fraction = match[2] ?? ''
  if (fraction.length > digits) return null
  const minor = Number(match[1] + fraction.padEnd(digits, '0'))
  return Number.isSafeInteger(minor) && minor > 0 ? minor : null
}

/** 저장된 하루 목표(최소 단위)를 입력칸 글자로(USD 1999 → `19.99`) */
export function targetInputText(minor: number, currency: string | null): string {
  const digits = digitsOf(currency)
  if (digits === 0) return String(minor)
  const scale = 10 ** digits
  return `${Math.floor(minor / scale)}.${String(minor % scale).padStart(digits, '0')}`
}

/** 갱신 시각 한 줄 — 짧게(`10/26 14:00`) */
export function formatAsOf(iso: string, zone: string, locale?: string): string {
  return formatInstant(iso, { zone, locale, dateStyle: 'short', timeStyle: 'short' })
}
