import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect } from 'storybook/test'
import { WithQuery } from '../stories/WithQuery'
import { AdminScreeningTerms } from './AdminScreeningTerms'
import { koScreeningLabels } from './labels.ko'
import { createFakeScreeningAdmin } from './stories/fakeScreeningAdmin'

/**
 * 금칙어 사전 - 종류 · 원문 · 다듬은 꼴, 낱말 더하기 · 빼기(`screening.manage` 가 있을 때만).
 * 어드민은 프로젝트마다 apiClient(`baseUrl: /apps/<id>/api/v1`)를 만들어 `createScreeningAdminApi(client)` 로 넘긴다.
 */
const meta = {
  title: 'Packages/screening/admin/AdminScreeningTerms',
  component: AdminScreeningTerms,
  parameters: { layout: 'padded' },
  args: { api: createFakeScreeningAdmin().api, labels: koScreeningLabels },
  decorators: [
    (Story) => (
      <WithQuery>
        <Story />
      </WithQuery>
    ),
  ],
} satisfies Meta<typeof AdminScreeningTerms>
export default meta
type Story = StoryObj<typeof meta>

export const AddThenRemove: Story = {
  render: (args) => <AdminScreeningTerms {...args} api={createFakeScreeningAdmin().api} />,
  play: async ({ canvas, userEvent }) => {
    await canvas.findByText('Casino')
    await expect(canvas.getByRole('search', { name: '종류로 거르기' })).toBeVisible()
    await userEvent.type(canvas.getByLabelText('종류'), 'spam')
    await userEvent.type(canvas.getByLabelText('낱말'), 'Lottery')
    await userEvent.click(canvas.getByRole('button', { name: '더하기' }))
    await expect(await canvas.findByText('lottery')).toBeVisible()
    await userEvent.click(canvas.getByRole('button', { name: '빼기: spam Lottery' }))
    await expect(canvas.queryByText('lottery')).toBeNull()
  },
}

export const TooShortIsExplained: Story = {
  render: (args) => <AdminScreeningTerms {...args} api={createFakeScreeningAdmin().api} />,
  play: async ({ canvas, userEvent }) => {
    await canvas.findByText('Casino')
    await userEvent.type(canvas.getByLabelText('종류'), 'spam')
    await userEvent.type(canvas.getByLabelText('낱말'), 'x')
    await userEvent.click(canvas.getByRole('button', { name: '더하기' }))
    await expect(await canvas.findByRole('alert')).toBeVisible()
  },
}

export const NoFormWithoutManage: Story = {
  render: (args) => (
    <AdminScreeningTerms {...args} api={createFakeScreeningAdmin().api} can={() => false} />
  ),
  play: async ({ canvas }) => {
    await canvas.findByRole('table')
    await expect(canvas.queryByRole('button', { name: '더하기' })).toBeNull()
    await expect(canvas.queryByRole('button', { name: /^빼기/ })).toBeNull()
  },
}
