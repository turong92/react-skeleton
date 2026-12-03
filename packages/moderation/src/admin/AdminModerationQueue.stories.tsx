import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, within } from 'storybook/test'
import { WithQuery } from '../stories/WithQuery'
import { AdminModerationQueue } from './AdminModerationQueue'
import { koModerationLabels } from './labels.ko'
import { createFakeModerationAdmin } from './stories/fakeModerationAdmin'

/**
 * 신고 대기열 - 열린 신고가 있는 대상 하나가 한 줄(신고 수 · 사유 · 신고 때 본문) + 인정 · 기각(`moderation.manage` 가 있을 때만).
 * 어드민은 `createModerationAdminApi(client, { basePath: '/apps/<id>/admin/moderation' })` 처럼 기준 경로를 넘긴다.
 */
const meta = {
  title: 'Packages/moderation/admin/AdminModerationQueue',
  component: AdminModerationQueue,
  parameters: { layout: 'padded' },
  args: {
    api: createFakeModerationAdmin().api,
    labels: koModerationLabels,
    locale: 'ko-KR',
    kindLabels: { post: '글', comment: '댓글' },
  },
  decorators: [
    (Story) => (
      <WithQuery>
        <Story />
      </WithQuery>
    ),
  ],
} satisfies Meta<typeof AdminModerationQueue>
export default meta
type Story = StoryObj<typeof meta>

export const Several: Story = {
  render: (args) => <AdminModerationQueue {...args} api={createFakeModerationAdmin().api} />,
  play: async ({ canvas }) => {
    const table = within(await canvas.findByRole('table', { name: '신고된 글' }))
    await expect(table.getByText('글 · p-101')).toBeVisible()
    await expect(table.getByText('spam 2건, abuse 1건')).toBeVisible()
  },
}

export const UpholdRemovesTheRow: Story = {
  render: (args) => <AdminModerationQueue {...args} api={createFakeModerationAdmin().api} />,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(await canvas.findByRole('button', { name: '인정: comment c-7' }))
    await expect(await canvas.findByRole('button', { name: '인정: post p-101' })).toBeVisible()
    await expect(canvas.queryByRole('button', { name: '인정: comment c-7' })).toBeNull()
  },
}

export const Empty: Story = {
  render: (args) => (
    <AdminModerationQueue {...args} api={createFakeModerationAdmin({ queue: [] }).api} />
  ),
  play: async ({ canvas }) => {
    await expect(await canvas.findByText('처리를 기다리는 신고가 없어요.')).toBeVisible()
  },
}

export const NoButtonsWithoutManage: Story = {
  render: (args) => (
    <AdminModerationQueue {...args} api={createFakeModerationAdmin().api} can={() => false} />
  ),
  play: async ({ canvas }) => {
    await canvas.findByRole('table')
    await expect(canvas.queryByRole('button', { name: /^인정/ })).toBeNull()
  },
}
