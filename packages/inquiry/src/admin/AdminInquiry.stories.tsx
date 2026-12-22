import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn } from 'storybook/test'
import { WithQuery } from '../stories/WithQuery'
import { AdminInquiries } from './AdminInquiries'
import { AdminInquiryDetail } from './AdminInquiryDetail'
import { koInquiryAdminLabels } from './labels.ko'
import { createFakeInquiryAdmin } from './stories/fakeInquiryAdmin'

/**
 * 문의 관리 - 목록(상태로 거르기 · 쪽)과 상세(가린 이메일 열람 · 답장 · 처리 표시).
 * 어드민은 프로젝트마다 `InquiryAdminApi` 를 자기 서버(또는 DB)에 맞춰 채워 넘기고, 열기 · 라우팅은 앱이 한다.
 */
const meta = {
  title: 'Packages/inquiry/admin/AdminInquiries',
  component: AdminInquiries,
  parameters: { layout: 'padded' },
  args: {
    api: createFakeInquiryAdmin().api,
    onOpen: fn(),
    labels: koInquiryAdminLabels,
    locale: 'ko-KR',
  },
  decorators: [
    (Story) => (
      <WithQuery>
        <Story />
      </WithQuery>
    ),
  ],
} satisfies Meta<typeof AdminInquiries>
export default meta
type Story = StoryObj<typeof meta>

export const FilterByStatus: Story = {
  render: (args) => <AdminInquiries {...args} api={createFakeInquiryAdmin().api} />,
  play: async ({ canvas, userEvent }) => {
    await expect(await canvas.findByText(/저장 단추/)).toBeVisible()
    await expect(canvas.queryByText(/다크 모드/)).toBeNull()
    await userEvent.selectOptions(canvas.getByLabelText('상태'), '')
    await expect(await canvas.findByText(/다크 모드/)).toBeVisible()
  },
}

export const Empty: Story = {
  render: (args) => <AdminInquiries {...args} api={createFakeInquiryAdmin([]).api} />,
  play: async ({ canvas }) => {
    await expect(await canvas.findByText('문의가 없어요.')).toBeVisible()
  },
}

export const OpenCallsBack: Story = {
  render: (args) => <AdminInquiries {...args} api={createFakeInquiryAdmin().api} />,
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(await canvas.findByRole('button', { name: '문의 3 열기' }))
    await expect(args.onOpen).toHaveBeenCalledWith(3)
  },
}

export const LoadFailed: Story = {
  render: (args) => (
    <AdminInquiries
      {...args}
      api={{ ...createFakeInquiryAdmin().api, list: () => Promise.reject(new Error('boom')) }}
    />
  ),
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole('alert', {}, { timeout: 5000 })).toBeVisible()
    await expect(canvas.getByRole('button', { name: '다시 시도' })).toBeVisible()
  },
}

export const DetailRevealAndReply: StoryObj<typeof AdminInquiryDetail> = {
  render: () => (
    <AdminInquiryDetail
      api={createFakeInquiryAdmin().api}
      id={3}
      labels={koInquiryAdminLabels}
      locale="ko-KR"
    />
  ),
  play: async ({ canvas, userEvent }) => {
    await expect(await canvas.findByText('ha***@example.com')).toBeVisible()
    await userEvent.click(canvas.getByRole('button', { name: '보기' }))
    await expect(await canvas.findByText('hana@example.com')).toBeVisible()
    await userEvent.type(canvas.getByLabelText('답장 내용'), '곧 고칠게요.')
    await userEvent.click(canvas.getByRole('button', { name: '답장 보내기' }))
    await userEvent.click(await canvas.findByRole('button', { name: '보낼게요' }))
    await expect(await canvas.findByText(/에 답했어요/)).toBeVisible()
  },
}

export const DetailNoHandlePermission: StoryObj<typeof AdminInquiryDetail> = {
  render: () => (
    <AdminInquiryDetail
      api={createFakeInquiryAdmin().api}
      id={3}
      can={(key) => key === 'inquiry.read'}
      labels={koInquiryAdminLabels}
      locale="ko-KR"
    />
  ),
  play: async ({ canvas }) => {
    await canvas.findByText(/저장 단추/)
    await expect(canvas.queryByRole('button', { name: '답장 보내기' })).toBeNull()
    await expect(canvas.queryByRole('button', { name: '처리됨으로 표시' })).toBeNull()
  },
}
