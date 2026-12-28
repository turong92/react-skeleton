import { ErrorCodes, isErrorCode } from '@skeleton/api-client'
import { Alert, Checkbox, ConfirmDialog, ErrorReference, Field, Input } from '@skeleton/ui'
import { useState } from 'react'
import { PaymentLedgerErrorCodes, isPaymentLedgerError } from '../errors'
import { referenceOf } from '../failure'
import { formatMoney } from '../format'
import { resolvePaymentLabels, type PaymentLabels, type PaymentLabelsInput } from '../labels'
import { fractionDigits, parseAmountInput } from './amountInput'
import styles from './CloseSubscriptionChargeDialog.module.css'
import type { AdminOrder, ManualAction, ManualResolveInput } from './types'

export type ManualResolveDialogProps = {
  /** 연 손 마감(`AdminOrderPanel` 의 `onManual` 이 준 것). `null` 이면 닫혀 있다 */
  action: ManualAction | null
  order: Pick<AdminOrder, 'id' | 'amount' | 'providerPaymentId' | 'refundableAmount'>
  /** 닫기 · × · Esc - 열림 상태는 부모가 쥔다 */
  onClose: () => void
  /** 채운 값 - 호출(`useManualResolve`)과 닫는 것은 부모 */
  onConfirm: (input: ManualResolveInput) => void
  busy?: boolean
  /** 실패한 오류 - 409 · 400 은 코드별 말, 그 밖은 일반 문구와 참조 번호 */
  error?: unknown
  locale?: string
  labels?: PaymentLabelsInput
}

function errorMessage(error: unknown, text: PaymentLabels['admin']['manual']): string {
  const is = (code: (typeof PaymentLedgerErrorCodes)[keyof typeof PaymentLedgerErrorCodes]) =>
    isPaymentLedgerError(error, code)
  if (is(PaymentLedgerErrorCodes.MANUAL_AMOUNT_MISMATCH)) return text.errors.amountMismatch
  if (
    is(PaymentLedgerErrorCodes.ORDER_NOT_CLOSABLE) ||
    is(PaymentLedgerErrorCodes.REFUND_NOT_ALLOWED)
  )
    return text.errors.notAllowed
  if (is(PaymentLedgerErrorCodes.REFUND_IN_PROGRESS)) return text.errors.inProgress
  if (isErrorCode(error, ErrorCodes.COMMON_VALIDATION_FAILED)) return text.errors.invalid
  return text.errors.other
}

/**
 * 조회 없는 결제사의 손 마감 확인 창 - 결제사 화면에서 본 것을 적는다(결제 금액 · 결제사 번호). 「결제사 화면에서 직접 확인했어요」를 켜야 확인이 풀린다
 * (서버도 그 표시 없이는 409). 처음 포커스는 「닫기」. 창마다 칸이 새로 시작하도록 부모가 `key` 를 바꿔 다시 그린다(`AdminPaymentPage` 처럼).
 */
export function ManualResolveDialog({
  action,
  order,
  onClose,
  onConfirm,
  busy,
  error,
  locale,
  labels: input,
}: ManualResolveDialogProps) {
  const all = resolvePaymentLabels(input)
  const text = all.admin.manual
  const [checked, setChecked] = useState(false)
  const [amountText, setAmountText] = useState('')
  const [number, setNumber] = useState('')
  const kind = action?.kind ?? 'unpaid'
  const copy = text.actions[kind]
  const digits = fractionDigits(order.amount.currency)
  const money = (minor: number) =>
    formatMoney(
      { amount: minor, currency: order.amount.currency },
      { locale, currencySuffix: all.currencySuffix },
    )
  const asksAmount = kind === 'paid' || kind === 'record'
  // 결제 번호는 장부에 결제 키가 없을 때만 묻는다(있으면 서버가 그것을 쓴다). 환불 번호는 「환불됨」· 「환불 적기」에 늘
  const asksNumber =
    (kind === 'paid' && !order.providerPaymentId) || kind === 'record' || kind === 'refundLanded'
  const parsed = parseAmountInput(amountText, digits)
  const amountOk = !asksAmount || parsed.kind === 'ok'
  const numberOk = !asksNumber || number.trim() !== ''
  const hasError = error !== undefined && error !== null
  const reference = hasError ? referenceOf(error) : undefined

  const confirm = () => {
    if (!action) return
    const amount = parsed.kind === 'ok' ? parsed.minor : 0
    const id = number.trim()
    const base = { orderId: order.id }
    if (action.kind === 'paid')
      onConfirm({
        ...base,
        kind: 'paid',
        paidAmount: amount,
        ...(id ? { providerPaymentId: id } : {}),
      })
    else if (action.kind === 'record')
      onConfirm({ ...base, kind: 'record', reasonCode: 'OPERATOR', amount, providerRefundId: id })
    else if (action.kind === 'refundLanded')
      onConfirm({ ...base, kind: 'refundLanded', refundId: action.refundId, providerRefundId: id })
    else if (action.kind === 'refundNotApplied')
      onConfirm({ ...base, kind: 'refundNotApplied', refundId: action.refundId })
    else onConfirm({ ...base, kind: action.kind })
  }

  return (
    <ConfirmDialog
      open={action !== null}
      onClose={onClose}
      onConfirm={confirm}
      confirmDisabled={!checked || !amountOk || !numberOk}
      title={copy.title}
      confirmLabel={copy.confirm}
      cancelLabel={text.dismiss}
      closeLabel={text.close}
      loadingLabel={text.loading}
      busy={busy}
      description={
        <div className={styles.body}>
          <p className={styles.text}>{copy.body}</p>
          {asksAmount && (
            <Field
              label={kind === 'paid' ? text.paidAmount : text.refundAmount}
              hint={
                kind === 'paid'
                  ? text.paidAmountHint(money(order.amount.amount))
                  : text.refundAmountHint(money(order.refundableAmount))
              }
              error={
                amountText !== '' && parsed.kind === 'invalid' ? text.invalidAmount : undefined
              }
              required
            >
              {(control) => (
                <Input
                  {...control}
                  value={amountText}
                  disabled={busy}
                  inputMode={digits === 0 ? 'numeric' : 'decimal'}
                  autoComplete="off"
                  onChange={(event) => setAmountText(event.target.value)}
                />
              )}
            </Field>
          )}
          {asksNumber && (
            <Field
              label={kind === 'paid' ? text.providerPaymentId : text.providerRefundId}
              required
            >
              {(control) => (
                <Input
                  {...control}
                  value={number}
                  disabled={busy}
                  autoComplete="off"
                  spellCheck={false}
                  onChange={(event) => setNumber(event.target.value)}
                />
              )}
            </Field>
          )}
          <Checkbox
            label={text.confirmedAtProvider}
            checked={checked}
            disabled={busy}
            onChange={(event) => setChecked(event.target.checked)}
          />
          {hasError && (
            <>
              <Alert tone="danger" toneLabel={all.errorLabel}>
                {errorMessage(error, text)}
              </Alert>
              {reference && (
                <ErrorReference
                  reference={reference}
                  label={all.reference.label}
                  copyLabel={all.reference.copy}
                  copiedLabel={all.reference.copied}
                />
              )}
            </>
          )}
        </div>
      }
    />
  )
}
