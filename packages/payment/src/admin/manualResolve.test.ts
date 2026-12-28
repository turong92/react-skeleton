import { describe, expect, it } from 'vitest'
import { adminOrder, adminRefund } from '../test/fixtures'
import { orderManualActions, refundManualActions } from './manualResolve'
import { allowAll, PAYMENT_PERMISSIONS, type CanFn } from './permissions'

const only =
  (...keys: string[]): CanFn =>
  (key) =>
    keys.includes(key)

const NOW = Date.parse('2026-12-28T10:00:00Z')
// 서버가 「손으로 닫을 수 있다」고 한 줄 - 그 때가 지났다
const pendingOpen = (at = '2026-12-28T09:58:00Z') =>
  adminRefund({ status: 'PENDING', manualResolvableAt: at })

describe('manual close buttons follow the server flag, then the contract state rules', () => {
  it('a provider the ledger can ask (manualResolution false or missing) → no order buttons at all', () => {
    const states = [
      adminOrder({ status: 'CONFIRMING', reviewReason: 'CONFIRM_UNRESOLVED', refundableAmount: 0 }),
      adminOrder(),
      adminOrder({ reviewReason: 'REFUND_MISMATCH', status: 'REFUNDED', refundableAmount: 0 }),
    ]
    for (const order of states) {
      expect(
        orderManualActions({ order: { ...order, manualResolution: false }, refunds: [] }, allowAll),
      ).toEqual([])
      expect(
        orderManualActions(
          { order: { ...order, manualResolution: undefined }, refunds: [] },
          allowAll,
        ),
      ).toEqual([])
    }
  })

  it('a confirming order the provider never answered → paid / unpaid, only with payment.operate', () => {
    const order = adminOrder({
      status: 'CONFIRMING',
      reviewReason: 'CONFIRM_UNRESOLVED',
      refundableAmount: 0,
      manualResolution: true,
    })
    expect(orderManualActions({ order, refunds: [] }, allowAll)).toEqual(['paid', 'unpaid'])
    expect(orderManualActions({ order, refunds: [] }, only(PAYMENT_PERMISSIONS.refund))).toEqual([])
    // 막 나간 승인(확인 중이지만 표시 없음)은 결제사가 아직 모를 뿐이다
    expect(
      orderManualActions({ order: { ...order, reviewReason: null }, refunds: [] }, allowAll),
    ).toEqual([])
  })

  it('a window-capture PENDING order marked CONFIRM_UNRESOLVED (stuckCapture) → paid / unpaid', () => {
    const order = adminOrder({
      status: 'PENDING',
      reviewReason: 'CONFIRM_UNRESOLVED',
      providerPaymentId: null,
      refundableAmount: 0,
      manualResolution: true,
    })
    expect(orderManualActions({ order, refunds: [] }, allowAll)).toEqual(['paid', 'unpaid'])
    expect(
      orderManualActions({ order: { ...order, reviewReason: null }, refunds: [] }, allowAll),
    ).toEqual([])
  })

  it('a refund-mismatch mark with every line closed → clear it; an open PENDING line hides it (the server says 409)', () => {
    const order = adminOrder({
      reviewReason: 'REFUND_MISMATCH',
      status: 'REFUNDED',
      refundableAmount: 0,
      manualResolution: true,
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
    const order = adminOrder({ manualResolution: true })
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

  it('a PENDING refund line past manualResolvableAt → landed (needs refund + operate) / not applied (operate)', () => {
    expect(refundManualActions(pendingOpen(), allowAll, NOW)).toEqual([
      'refundLanded',
      'refundNotApplied',
    ])
    expect(refundManualActions(pendingOpen(), only(PAYMENT_PERMISSIONS.operate), NOW)).toEqual([
      'refundNotApplied',
    ])
    expect(refundManualActions(pendingOpen(), only(PAYMENT_PERMISSIONS.refund), NOW)).toEqual([])
    expect(refundManualActions(adminRefund({ status: 'SUCCEEDED' }), allowAll, NOW)).toEqual([])
  })

  it('a PENDING line the server will not close by hand → nothing: null (provider can be asked), or before settle-delay', () => {
    expect(
      refundManualActions(
        adminRefund({ status: 'PENDING', manualResolvableAt: null }),
        allowAll,
        NOW,
      ),
    ).toEqual([])
    expect(refundManualActions(adminRefund({ status: 'PENDING' }), allowAll, NOW)).toEqual([])
    expect(refundManualActions(pendingOpen('2026-12-28T10:01:00Z'), allowAll, NOW)).toEqual([])
  })
})
