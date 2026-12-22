import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect } from 'storybook/test'
import { WithQuery } from '../stories/WithQuery'
import { AdminScreeningRejections } from './AdminScreeningRejections'
import { AdminScreeningStats } from './AdminScreeningStats'
import { koScreeningLabels } from './labels.ko'
import { createFakeScreeningAdmin } from './stories/fakeScreeningAdmin'

/** 검수 통계(날 · 종류 · 낱말별 걸린 수)와 거절 기록(최근 순, 커서 더 보기) - 둘 다 읽기 전용(`screening.read`) */
const meta = {
  title: 'Packages/screening/admin/AdminScreeningLogs',
  component: AdminScreeningStats,
  parameters: { layout: 'padded' },
  args: { api: createFakeScreeningAdmin().api, labels: koScreeningLabels },
  decorators: [
    (Story) => (
      <WithQuery>
        <Story />
      </WithQuery>
    ),
  ],
} satisfies Meta<typeof AdminScreeningStats>
export default meta
type Story = StoryObj<typeof meta>

export const Stats: Story = {
  play: async ({ canvas }) => {
    await expect(await canvas.findByText('2026-12-03')).toBeVisible()
    await expect(canvas.getByRole('search', { name: '날마다 걸린 수' })).toBeVisible()
    await expect(canvas.getByLabelText('기간', { selector: 'select' })).toBeVisible()
  },
}

export const Rejections: Story = {
  render: (args) => (
    <AdminScreeningRejections
      api={createFakeScreeningAdmin().api}
      labels={args.labels}
      locale="ko-KR"
    />
  ),
  play: async ({ canvas }) => {
    await expect(await canvas.findByText('post:77')).toBeVisible()
    await expect(canvas.getByText('badword,worse')).toBeVisible()
  },
}
