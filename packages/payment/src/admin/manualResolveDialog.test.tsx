import { ApiRequestError } from '@skeleton/api-client'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { koPaymentLabels } from '../labels'
import { ManualResolveDialog } from './ManualResolveDialog'
import type { ManualAction } from './types'

const noop = () => undefined
const order = {
  id: 'o1',
  amount: { amount: 12000, currency: 'KRW' },
  providerPaymentId: null,
  refundableAmount: 12000,
}
const render = (action: ManualAction | null, props: object = {}) =>
  renderToStaticMarkup(
    <ManualResolveDialog
      action={action}
      order={order}
      onClose={noop}
      onConfirm={noop}
      labels={koPaymentLabels}
      {...props}
    />,
  )
const failed = (code: string, status: number) =>
  new ApiRequestError({ code, title: 't', status, timestamp: 't', traceId: 'tr' }, 'tr', 'sp', 'tp')

describe('ManualResolveDialog', () => {
  it('「결제됨」 asks the amount seen at the provider and, with no payment key on the ledger, the provider number', () => {
    const html = render({ kind: 'paid' })
    expect(html).toContain('이 결제를 「결제됨」으로 마감할까요?')
    expect(html).toContain('결제사에서 본 결제 금액')
    expect(html).toContain('결제할 금액은 12,000원이에요')
    expect(html).toContain('결제사 결제 번호')
    // 장부에 결제 키가 있으면 서버가 그것을 쓴다 - 묻지 않는다
    expect(
      render({ kind: 'paid' }, { order: { ...order, providerPaymentId: 'pk_1' } }),
    ).not.toContain('결제사 결제 번호')
  })

  it('「결제 안 됨」 asks nothing but the own check, and until it is ticked confirm is blocked but reachable, saying why', () => {
    const html = render({ kind: 'unpaid' })
    expect(html).not.toContain('금액')
    expect(html).toContain('결제사 화면에서 직접 확인했어요')
    const confirm = /<button([^>]*)>(?:(?!<\/button>).)*결제 안 됨으로 마감/.exec(html)?.[1] ?? ''
    expect(confirm).toContain('aria-disabled="true"')
    expect(confirm).not.toMatch(/\sdisabled=""/)
    const reasonId = /aria-describedby="([^"]+)"/.exec(confirm)?.[1]
    expect(html).toMatch(
      new RegExp(`id="${reasonId}"[^>]*>빈 칸을 채우고 「결제사 화면에서 직접 확인했어요」를 켜면`),
    )
  })

  it('a refund found landed asks the provider refund number', () => {
    const html = render({ kind: 'refundLanded', refundId: 'r1' })
    expect(html).toContain('이 환불을 「환불됨」으로 닫을까요?')
    expect(html).toContain('결제사 환불 번호')
  })

  it('says each server refusal in its own words, and anything else with the general sentence and a reference', () => {
    expect(
      render({ kind: 'paid' }, { error: failed('PAYMENT.MANUAL_AMOUNT_MISMATCH', 409) }),
    ).toContain('적은 금액이 장부와 맞지 않아요')
    expect(
      render({ kind: 'paid' }, { error: failed('PAYMENT.ORDER_NOT_CLOSABLE', 409) }),
    ).toContain('지금은 손으로 마감할 수 없어요')
    // 종류마다 실제 원인으로 말한다 - 맞추기 안내는 없다
    const landed = render(
      { kind: 'refundLanded', refundId: 'r1' },
      { error: failed('PAYMENT.REFUND_NOT_ALLOWED', 409) },
    )
    expect(landed).toContain('결제사 답을 아직 기다리는 중')
    expect(landed).not.toContain('결제사와 맞추기')
    expect(
      render({ kind: 'record' }, { error: failed('PAYMENT.REFUND_NOT_ALLOWED', 409) }),
    ).toContain('같은 결제사 번호가 이미 장부에 있어요')
    expect(
      render({ kind: 'record' }, { error: failed('PAYMENT.REFUND_IN_PROGRESS', 409) }),
    ).toContain('진행 중인 환불이 있어요')
    expect(
      render({ kind: 'record' }, { error: failed('COMMON.VALIDATION_FAILED', 400) }),
    ).toContain('보낸 내용이 올바르지 않아요')
    const other = render({ kind: 'unpaid' }, { error: failed('PAYMENT.UNAVAILABLE', 503) })
    expect(other).toContain('적지 못했어요')
    expect(other).toContain('tr')
  })
})
