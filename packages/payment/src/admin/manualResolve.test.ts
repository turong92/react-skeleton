import { describe, expect, it } from 'vitest'
import { adminOrder, adminRefund } from '../test/fixtures'
import { orderManualActions, refundManualActions } from './manualResolve'
import { allowAll, PAYMENT_PERMISSIONS, type CanFn } from './permissions'

const only =
  (...keys: string[]): CanFn =>
  (key) =>
    keys.includes(key)

describe('manual close buttons follow the contract state rules (provider with no lookup)', () => {
  it('a confirming order the provider never answered → paid / unpaid, only with payment.operate', () => {
    const order = adminOrder({
      status: 'CONFIRMING',
      reviewReason: 'CONFIRM_UNRESOLVED',
      refundableAmount: 0,
    })
    expect(orderManualActions({ order, refunds: [] }, allowAll)).toEqual(['paid', 'unpaid'])
    expect(orderManualActions({ order, refunds: [] }, only(PAYMENT_PERMISSIONS.refund))).toEqual([])
    // 막 나간 승인(확인 중이지만 표시 없음)은 결제사가 아직 모를 뿐이다
    expect(
      orderManualActions({ order: { ...order, reviewReason: null }, refunds: [] }, allowAll),
    ).toEqual([])
  })

  it('a refund-mismatch mark with every line closed → clear it; an open PENDING line hides it (the server says 409)', () => {
    const order = adminOrder({
      reviewReason: 'REFUND_MISMATCH',
      status: 'REFUNDED',
      refundableAmount: 0,
    })
    const closed = adminRefund({ status: 'SUCCEEDED' })
    expect(orderManualActions({ order, refunds: [closed] }, allowAll)).toEqual(['clearReview'])
    expect(
      orderManualActions(
        { order, refunds: [closed, adminRefund({ id: 'r2', status: 'PENDING' })] },
        allowAll,
      ),
    ).toEqual([])
  })

  it('a paid order with nothing open → record a refund made at the provider, only with payment.refund', () => {
    const order = adminOrder()
    expect(orderManualActions({ order, refunds: [] }, allowAll)).toEqual(['record'])
    expect(orderManualActions({ order, refunds: [] }, only(PAYMENT_PERMISSIONS.operate))).toEqual(
      [],
    )
    expect(
      orderManualActions({ order, refunds: [adminRefund({ status: 'REQUESTED' })] }, allowAll),
    ).toEqual([])
    expect(
      orderManualActions({ order: { ...order, refundableAmount: 0 }, refunds: [] }, allowAll),
    ).toEqual([])
  })

  it('a PENDING refund line → landed (needs refund + operate) / not applied (operate); other lines get nothing', () => {
    const pending = adminRefund({ status: 'PENDING' })
    expect(refundManualActions(pending, allowAll)).toEqual(['refundLanded', 'refundNotApplied'])
    expect(refundManualActions(pending, only(PAYMENT_PERMISSIONS.operate))).toEqual([
      'refundNotApplied',
    ])
    expect(refundManualActions(pending, only(PAYMENT_PERMISSIONS.refund))).toEqual([])
    expect(refundManualActions(adminRefund({ status: 'SUCCEEDED' }), allowAll)).toEqual([])
  })
})
