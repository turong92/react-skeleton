import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn } from 'storybook/test'
import { WithQuery } from '../stories/WithQuery'
import { AdminJobDetail } from './AdminJobDetail'
import { AdminJobs } from './AdminJobs'
import { koJobQueueLabels } from './labels.ko'
import { createFakeJobAdmin } from './stories/fakeJobAdmin'

/**
 * 작업 큐 관리 - 목록(상태 · 종류로 거르기 · 쪽)과 상세(시도 횟수 · 마지막 오류 · 멎은 작업 다시 돌리기).
 * 어드민은 프로젝트마다 `JobAdminApi` 를 자기 서버(또는 DB)에 맞춰 채워 넘기고, 열기 · 라우팅은 앱이 한다.
 */
const meta = {
  title: 'Packages/job-queue/admin/AdminJobs',
  component: AdminJobs,
  parameters: { layout: 'padded' },
  args: {
    api: createFakeJobAdmin().api,
    onOpen: fn(),
    labels: koJobQueueLabels,
    locale: 'ko-KR',
  },
  decorators: [
    (Story) => (
      <WithQuery>
        <Story />
      </WithQuery>
    ),
  ],
} satisfies Meta<typeof AdminJobs>
export default meta
type Story = StoryObj<typeof meta>

export const FilterByStatusAndType: Story = {
  render: (args) => <AdminJobs {...args} api={createFakeJobAdmin().api} />,
  play: async ({ canvas, userEvent }) => {
    await expect(await canvas.findByText('report.build')).toBeVisible()
    await userEvent.type(canvas.getByLabelText('작업 종류'), 'mail.send')
    await userEvent.click(canvas.getByRole('button', { name: '적용' }))
    await expect(await canvas.findByText('mail.send')).toBeVisible()
    await expect(canvas.queryByText('report.build')).toBeNull()
  },
}

export const Empty: Story = {
  render: (args) => <AdminJobs {...args} api={createFakeJobAdmin([]).api} />,
  play: async ({ canvas }) => {
    await expect(await canvas.findByText('해당하는 작업이 없어요.')).toBeVisible()
  },
}

export const OpenCallsBack: Story = {
  render: (args) => <AdminJobs {...args} api={createFakeJobAdmin().api} />,
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(await canvas.findByRole('button', { name: '작업 12 열기' }))
    await expect(args.onOpen).toHaveBeenCalledWith(12)
  },
}

export const LoadFailed: Story = {
  render: (args) => (
    <AdminJobs
      {...args}
      api={{ ...createFakeJobAdmin().api, list: () => Promise.reject(new Error('boom')) }}
    />
  ),
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole('alert', {}, { timeout: 5000 })).toBeVisible()
    await expect(canvas.getByRole('button', { name: '다시 시도' })).toBeVisible()
  },
}

export const DetailRetryDead: StoryObj<typeof AdminJobDetail> = {
  render: () => (
    <AdminJobDetail
      api={createFakeJobAdmin().api}
      id={12}
      labels={koJobQueueLabels}
      locale="ko-KR"
    />
  ),
  play: async ({ canvas, userEvent }) => {
    await expect(await canvas.findByText('smtp timeout after 10s')).toBeVisible()
    await userEvent.click(canvas.getByRole('button', { name: '이 작업 다시 돌리기' }))
    await expect(await canvas.findByText('대기 중')).toBeVisible()
    await expect(canvas.queryByRole('button', { name: '이 작업 다시 돌리기' })).toBeNull()
  },
}
