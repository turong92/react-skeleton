import { formatMoney as formatMoneyText, type FormatMoneyOptions } from '@skeleton/ui'

export type { FormatMoneyOptions } from '@skeleton/ui'

/** 금액(최소 단위 정수)을 통화에 맞게 쓴다. 통화를 모르면(null) 숫자만 */
export function formatMoney(
  amount: number,
  currency: string | null,
  options?: FormatMoneyOptions,
): string {
  if (!currency) return new Intl.NumberFormat(options?.locale).format(amount)
  return formatMoneyText(amount, currency, options)
}
