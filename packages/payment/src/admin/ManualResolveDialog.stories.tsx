import type { Meta, StoryObj } from '@storybook/react-vite'
import { ApiRequestError } from '@skeleton/api-client'
import { expect, fn, screen, waitFor, within } from 'storybook/test'
import { koPaymentLabels } from '../labels'
import { ManualResolveDialog } from './ManualResolveDialog'

/**
 * 결제사에 물어볼 수 없는 결제를 손으로 마감하는 확인 창 - 결제사 화면에서 본 것(결제 금액 · 결제사 번호)을 적고 「결제사 화면에서 직접 확인했어요」를 켜야 확인이 풀린다.
 * 처음 포커스는 「닫기」. 서버가 막으면(409 · 400) 코드별 말을, 그 밖은 일반 문구와 참조 번호를 창 안에 띄운다.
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
    await expect(confirm).toBeDisabled()
    await userEvent.type(amount, '12000')
    await userEvent.type(
      within(dialog).getByRole('textbox', { name: /결제사 결제 번호/ }),
      'kakao_T1',
    )
    await expect(confirm).toBeDisabled()
    await userEvent.click(within(dialog).getByRole('checkbox'))
    await expect(confirm).toBeEnabled()
    await userEvent.click(confirm)
    await expect(onConfirm).toHaveBeenCalledWith({
      orderId: 'ord_1',
      kind: 'paid',
      paidAmount: 12000,
      providerPaymentId: 'kakao_T1',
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

/** 결과를 모르는 환불 줄을 「환불 안 됨」으로 - 적을 칸 없이 직접 확인만 */
export const RefundNotApplied: Story = {
  args: { action: { kind: 'refundNotApplied', refundId: 'ref_1' } },
  play: async ({ userEvent }) => {
    const dialog = await screen.findByRole('dialog', {
      name: '이 환불을 「환불 안 됨」으로 닫을까요?',
    })
    await expect(within(dialog).queryByRole('textbox')).toBeNull()
    await userEvent.click(within(dialog).getByRole('checkbox'))
    await userEvent.click(within(dialog).getByRole('button', { name: '안 됨으로 닫기' }))
    await expect(onConfirm).toHaveBeenCalledWith({
      orderId: 'ord_1',
      kind: 'refundNotApplied',
      refundId: 'ref_1',
    })
  },
}
