import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect } from 'storybook/test'
import { WithQuery } from '../stories/WithQuery'
import { AppControlAdmin } from './AppControlAdmin'
import { koAppControlAdminLabels } from './adminLabels'
import { createFakeAppControlAdmin } from './stories/fakeAppControlAdmin'

/**
 * 재배포 없이 끄고 켜는 것들의 운영 화면 — 스위치(켜고 끄면 바로 저장) · 점검 모드 · 플랫폼별 최소 버전.
 * `app-control.write` 가 없으면 잠기고 저장 단추가 사라진다.
 */
const meta = {
  title: 'Packages/app-control/admin/AppControlAdmin',
  component: AppControlAdmin,
  parameters: { layout: 'padded' },
  args: {
    api: createFakeAppControlAdmin().api,
    labels: koAppControlAdminLabels,
    locale: 'ko-KR',
  },
  decorators: [
    (Story) => (
      <WithQuery>
        <Story />
      </WithQuery>
    ),
  ],
} satisfies Meta<typeof AppControlAdmin>
export default meta
type Story = StoryObj<typeof meta>

export const FlipASwitch: Story = {
  render: (args) => <AppControlAdmin {...args} api={createFakeAppControlAdmin().api} />,
  play: async ({ canvas, userEvent }) => {
    const sw = await canvas.findByRole('switch', { name: 'new-home' })
    await expect(sw).not.toBeChecked()
    await userEvent.click(sw)
    await expect(await canvas.findByRole('switch', { name: 'new-home' })).toBeChecked()
  },
}

export const ReadOnly: Story = {
  render: (args) => (
    <AppControlAdmin {...args} api={createFakeAppControlAdmin().api} can={() => false} />
  ),
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole('switch', { name: 'new-home' })).toBeDisabled()
    await expect(canvas.queryByRole('button', { name: '저장' })).toBeNull()
  },
}
