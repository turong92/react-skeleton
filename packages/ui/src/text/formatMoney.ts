export type FormatMoneyOptions = {
  locale?: string
  /** 통화 → 금액 뒤에 붙는 글자(`{ KRW: '원' }`). 없으면 `Intl` 의 통화 표기 */
  currencySuffix?: Readonly<Record<string, string>>
}

/** 돈(최소 단위 정수) — 자릿수는 `Intl` 이 통화별로 안다(KRW 0 · USD 2) */
export function formatMoney(
  amount: number,
  currency: string,
  { locale, currencySuffix }: FormatMoneyOptions = {},
): string {
  try {
    const money = new Intl.NumberFormat(locale, { style: 'currency', currency })
    const digits = money.resolvedOptions().maximumFractionDigits ?? 0
    const value = amount / 10 ** digits
    const suffix = currencySuffix?.[currency]
    if (suffix) {
      return (
        new Intl.NumberFormat(locale, {
          minimumFractionDigits: digits,
          maximumFractionDigits: digits,
        }).format(value) + suffix
      )
    }
    return money.format(value)
  } catch {
    return `${amount} ${currency}` // 모르는 통화 코드 — 숫자만이라도 보인다
  }
}
