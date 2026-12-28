import { settlementOf } from '../discount'
import { PAYMENT_PERMISSIONS, type CanFn } from './permissions'
import type { AdminOrderDetail, AdminRefund, ManualOrderAction, ManualRefundAction } from './types'

/*
 * 손 마감 단추가 보이는 때 - 백엔드 계약(`payment-http-contract.md` 의 손 마감 다섯 경로)의 상태 규칙 그대로.
 * 응답에 「이 결제사는 조회가 안 된다」는 칸이 없어서 결제사 종류는 여기서 가리지 못한다 - 앱이 `onManual` 을 줄 때만 켜고,
 * 조회되는 결제사면 서버가 409(`ORDER_NOT_CLOSABLE` · `REFUND_NOT_ALLOWED`)로 막는다(확인 창이 그 말을 한다).
 */

/** 주문에 붙는 손 마감 - 결제됨 · 결제 안 됨(맞추기로 못 푼 확인 중), 환불 확인 표시 지우기(`payment.operate`), 결제사에서 한 환불 적기(`payment.refund`) */
export function orderManualActions(
  { order, refunds }: Pick<AdminOrderDetail, 'order' | 'refunds'>,
  can: CanFn,
): ManualOrderAction[] {
  const out: ManualOrderAction[] = []
  const operate = can(PAYMENT_PERMISSIONS.operate)
  if (operate && order.status === 'CONFIRMING' && order.reviewReason === 'CONFIRM_UNRESOLVED')
    out.push('paid', 'unpaid')
  // 열린 줄(`PENDING`)이 있으면 서버가 409 - 그 줄을 먼저 닫는다
  if (
    operate &&
    order.reviewReason === 'REFUND_MISMATCH' &&
    !refunds.some((refund) => refund.status === 'PENDING')
  )
    out.push('clearReview')
  if (
    can(PAYMENT_PERMISSIONS.refund) &&
    settlementOf(order) === 'PROVIDER' &&
    (order.status === 'PAID' || order.status === 'PARTIALLY_REFUNDED') &&
    order.refundableAmount > 0 &&
    // 열린 환불(요청 포함)이 있으면 서버가 409 `REFUND_IN_PROGRESS` - 먼저 결정한다
    !refunds.some((refund) => refund.status === 'REQUESTED' || refund.status === 'PENDING') &&
    order.openRefundStatus === null
  )
    out.push('record')
  return out
}

/** 결과를 모르는 환불 줄(`PENDING`)에 붙는 손 마감 - 「환불됨」은 돈이 나간 것으로 적으니 `payment.refund` 도 있어야 한다 */
export function refundManualActions(
  refund: Pick<AdminRefund, 'status'>,
  can: CanFn,
): ManualRefundAction[] {
  if (refund.status !== 'PENDING' || !can(PAYMENT_PERMISSIONS.operate)) return []
  return can(PAYMENT_PERMISSIONS.refund)
    ? ['refundLanded', 'refundNotApplied']
    : ['refundNotApplied']
}
