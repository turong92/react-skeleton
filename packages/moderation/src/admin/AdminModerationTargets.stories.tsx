import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect } from 'storybook/test'
import { WithQuery } from '../stories/WithQuery'
import { AdminModerationTargets } from './AdminModerationTargets'
import { koModerationLabels } from './labels.ko'
import { createFakeModerationAdmin } from './stories/fakeModerationAdmin'

/**
 * 신고 대상 목록 - 상태로 거르고 가리기 · 풀기(`moderation.manage` 가 있을 때만).
 * 되살릴 수 없는 대상은 풀기가 막히고 이유가 옆에 적힌다.
 */
const meta = {
  title: 'Packages/moderation/admin/AdminModerationTargets',
  component: AdminModerationTargets,
  parameters: { layout: 'padded' },
  args: {
    api: createFakeModerationAdmin().api,
    labels: koModerationLabels,
    locale: 'ko-KR',
    kindLabels: { post: '글' },
  },
  decorators: [
    (Story) => (
      <WithQuery>
        <Story />
      </WithQuery>
    ),
  ],
} satisfies Meta<typeof AdminModerationTargets>
export default meta
type Story = StoryObj<typeof meta>

export const FilterByStatus: Story = {
  render: (args) => <AdminModerationTargets {...args} api={createFakeModerationAdmin().api} />,
  play: async ({ canvas, userEvent }) => {
    await expect(await canvas.findByText('글 · p-102')).toBeVisible()
    await userEvent.selectOptions(canvas.getByLabelText('상태'), '가려짐')
    await expect(await canvas.findByText('글 · p-101')).toBeVisible()
    await expect(canvas.queryByText('글 · p-102')).toBeNull()
  },
}

export const HideThenUnhide: Story = {
  render: (args) => <AdminModerationTargets {...args} api={createFakeModerationAdmin().api} />,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(await canvas.findByRole('button', { name: '가리기: post p-102' }))
    await expect(await canvas.findByRole('button', { name: '풀기: post p-102' })).toBeVisible()
  },
}

export const CannotBeRestored: Story = {
  render: (args) => <AdminModerationTargets {...args} api={createFakeModerationAdmin().api} />,
  play: async ({ canvas }) => {
    const unhide = await canvas.findByRole('button', { name: '풀기: post p-103' })
    // 꺼진 단추로 막지 않는다 — 초점은 가고, 왜 안 되는지는 설명으로 읽힌다
    await expect(unhide).toHaveAttribute('aria-disabled', 'true')
    await expect(unhide).toHaveAccessibleDescription('되살릴 수 없어요')
    await expect(canvas.getByText('되살릴 수 없어요')).toBeVisible()
  },
}

export const NoButtonsWithoutManage: Story = {
  render: (args) => (
    <AdminModerationTargets {...args} api={createFakeModerationAdmin().api} can={() => false} />
  ),
  play: async ({ canvas }) => {
    await canvas.findByRole('table')
    await expect(canvas.queryByRole('button', { name: /^가리기/ })).toBeNull()
  },
}
