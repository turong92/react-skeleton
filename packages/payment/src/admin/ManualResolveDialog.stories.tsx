import type { Meta, StoryObj } from '@storybook/react-vite'
import { ApiRequestError } from '@skeleton/api-client'
import { expect, fn, screen, waitFor, within } from 'storybook/test'
import { koPaymentLabels } from '../labels'
import { ManualResolveDialog } from './ManualResolveDialog'

/**
 * 결제사에 물어볼 수 없는 결제를 손으로 마감하는 확인 창 - 결제사 화면에서 본 것(결제 금액 · 결제사 번호)을 적고 「결제사 화면에서 직접 확인했어요」를 켜야 확인이 풀린다.
 * 못 누르는 확인은 꺼지지 않고 `aria-disabled` 로 흐리게 남아 이유가 단추 설명으로 읽힌다. 처음 포커스는 첫 입력 칸(없으면 확인 체크박스).
 * 서버가 막으면(409 · 400) 코드별 말을, 그 밖은 일반 문구와 참조 번호를 창 안에 띄운다.
 */
const onConfirm = fn()
const onClose = fn()
const meta = {
  title: 'Packages/payment/admin/ManualResolveDialog',
  component: ManualResolveDialog,
  args: {
    action: { kind: 'paid' },
    order: {
      id: 'ord_1',
      amount: { amount: 12000, currency: 'KRW' },
      providerPaymentId: null,
      refundableAmount: 12000,
    },
    onClose,
    onConfirm,
    labels: koPaymentLabels,
  },
  beforeEach: () => {
    onConfirm.mockClear()
    onClose.mockClear()
  },
} satisfies Meta<typeof ManualResolveDialog>
export default meta
type Story = StoryObj<typeof meta>

const blocked = '빈 칸을 채우고 「결제사 화면에서 직접 확인했어요」를 켜면 마감할 수 있어요'

/** 막혔지만 닿는 확인 - 흐리게 남고(꺼지지 않음) 이유가 설명으로 읽히며, 눌러도 보내지 않는다 */
async function expectBlocked(confirm: HTMLElement, reason: string) {
  await expect(confirm).toHaveAttribute('aria-disabled', 'true')
  await expect(confirm).not.toBeDisabled()
  await expect(confirm).toHaveAccessibleDescription(expect.stringContaining(reason))
}

async function expectOpen(confirm: HTMLElement) {
  await expect(confirm).not.toHaveAttribute('aria-disabled')
  await expect(confirm).toBeEnabled()
}

/** 「결제됨」 - 금액 · 결제사 결제 번호를 적고 직접 확인 칸을 켜야 보낼 수 있고, 적은 값이 부모에 간다 */
export const PaidSendsWhatWasSeen: Story = {
  play: async ({ userEvent }) => {
    const dialog = await screen.findByRole('dialog', {
      name: '이 결제를 「결제됨」으로 마감할까요?',
    })
    // 적을 칸이 있으면 첫 칸부터 (ConfirmDialog 의 처음 포커스 규칙)
    const amount = within(dialog).getByRole('textbox', { name: /결제사에서 본 결제 금액/ })
    await waitFor(() => expect(amount).toHaveFocus())
    const confirm = within(dialog).getByRole('button', { name: '결제됨으로 마감' })
    await expectBlocked(confirm, blocked)
    await userEvent.type(amount, '12000')
    await userEvent.type(
      within(dialog).getByRole('textbox', { name: /결제사 결제 번호/ }),
      'pay_123',
    )
    await expectBlocked(confirm, blocked)
    await userEvent.click(confirm)
    await expect(onConfirm).not.toHaveBeenCalled()
    await userEvent.click(within(dialog).getByRole('checkbox'))
    await expectOpen(confirm)
    await userEvent.click(confirm)
    await expect(onConfirm).toHaveBeenCalledWith({
      orderId: 'ord_1',
      kind: 'paid',
      paidAmount: 12000,
      providerPaymentId: 'pay_123',
    })
  },
}

/** 「환불 적기」 - 0 원은 막히고, 남은 금액을 넘으면 칸 오류. 사유 OPERATOR · 금액 · 번호(앞뒤 공백 없이)를 보낸다 */
export const RecordSendsTheOperatorRefund: Story = {
  args: { action: { kind: 'record' } },
  play: async ({ userEvent }) => {
    const dialog = await screen.findByRole('dialog', {
      name: '결제사 화면에서 한 환불을 적을까요?',
    })
    const amount = within(dialog).getByRole('textbox', { name: /환불한 금액/ })
    const number = within(dialog).getByRole('textbox', { name: /결제사 환불 번호/ })
    const confirm = within(dialog).getByRole('button', { name: '환불 적기' })
    await userEvent.type(number, ' pay_r1 ')
    await userEvent.click(within(dialog).getByRole('checkbox'))
    await userEvent.type(amount, '0')
    await expectBlocked(confirm, blocked)
    await userEvent.clear(amount)
    await userEvent.type(amount, '13000')
    await expect(amount).toHaveAttribute('aria-invalid', 'true')
    await expect(dialog).toHaveTextContent('남은 금액 12,000원보다 많이 적었어요')
    await expectBlocked(confirm, '남은 금액 12,000원보다 많이 적었어요')
    await userEvent.click(confirm)
    await expect(onConfirm).not.toHaveBeenCalled()
    await userEvent.clear(amount)
    await userEvent.type(amount, '5000')
    await expectOpen(confirm)
    await userEvent.click(confirm)
    await expect(onConfirm).toHaveBeenCalledWith({
      orderId: 'ord_1',
      kind: 'record',
      reasonCode: 'OPERATOR',
      amount: 5000,
      providerRefundId: 'pay_r1',
    })
  },
}

/** 「환불됨」 - 처음 포커스는 번호 칸, 체크 뒤에 확인이 켜지고 번호는 앞뒤 공백 없이 간다 */
export const RefundLandedSendsTheTrimmedNumber: Story = {
  args: { action: { kind: 'refundLanded', refundId: 'ref_1' } },
  play: async ({ userEvent }) => {
    const dialog = await screen.findByRole('dialog', {
      name: '이 환불을 「환불됨」으로 닫을까요?',
    })
    const number = within(dialog).getByRole('textbox', { name: /결제사 환불 번호/ })
    await waitFor(() => expect(number).toHaveFocus())
    const confirm = within(dialog).getByRole('button', { name: '환불됨으로 닫기' })
    await userEvent.type(number, '  re_1  ')
    await expectBlocked(confirm, blocked)
    await userEvent.click(within(dialog).getByRole('checkbox'))
    await expectOpen(confirm)
    await userEvent.click(confirm)
    await expect(onConfirm).toHaveBeenCalledWith({
      orderId: 'ord_1',
      kind: 'refundLanded',
      refundId: 'ref_1',
      providerRefundId: 're_1',
    })
  },
}

/** 서버가 금액이 다르다고 막았다 - 그 말을 창 안에 */
export const AmountMismatch: Story = {
  args: {
    error: new ApiRequestError(
      {
        code: 'PAYMENT.MANUAL_AMOUNT_MISMATCH',
        title: 't',
        status: 409,
        timestamp: 't',
        traceId: 'tr',
      },
      'tr',
      'sp',
      'tp',
    ),
  },
  play: async () => {
    const dialog = await screen.findByRole('dialog')
    await expect(dialog).toHaveTextContent('적은 금액이 장부와 맞지 않아요')
  },
}

/** 결과를 모르는 환불 줄을 「환불 안 됨」으로 - 적을 칸 없이 직접 확인만(처음 포커스는 체크박스) */
export const RefundNotApplied: Story = {
  args: { action: { kind: 'refundNotApplied', refundId: 'ref_1' } },
  play: async ({ userEvent }) => {
    const dialog = await screen.findByRole('dialog', {
      name: '이 환불을 「환불 안 됨」으로 닫을까요?',
    })
    await expect(within(dialog).queryByRole('textbox')).toBeNull()
    const check = within(dialog).getByRole('checkbox')
    await waitFor(() => expect(check).toHaveFocus())
    const confirm = within(dialog).getByRole('button', { name: '환불 안 됨으로 닫기' })
    await expectBlocked(confirm, blocked)
    await userEvent.click(check)
    await expectOpen(confirm)
    await userEvent.click(confirm)
    await expect(onConfirm).toHaveBeenCalledWith({
      orderId: 'ord_1',
      kind: 'refundNotApplied',
      refundId: 'ref_1',
    })
  },
}
