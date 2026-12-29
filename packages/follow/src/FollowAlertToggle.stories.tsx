import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn } from 'storybook/test'
import { FollowDemo } from './stories/fakeFollows'
import { OFF, ON } from './stories/states'

/** 대상별 알림 스위치 — 팔로우가 확인된 뒤에만 보인다. */
const meta = {
  title: 'Packages/follow/FollowAlertToggle',
  component: FollowDemo,
  args: { state: ON, onSignInRequired: fn() },
} satisfies Meta<typeof FollowDemo>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  play: async ({ canvas, userEvent }) => {
    const toggle = canvas.getByRole('switch', { name: 'Notify me' })
    await userEvent.click(toggle)
    await expect(toggle).not.toBeChecked()
  },
}

export const HiddenUntilFollowing: Story = {
  args: { state: OFF },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole('switch')).toBeNull()
  },
}

/** 다른 곳에서 이미 취소한 대상(409) — 단추도 안 함으로 돌아가고 이유가 남는다 */
export const NotFollowingAnyMore: Story = {
  args: { failWith: 'FOLLOW.NOT_FOLLOWING' },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('switch'))
    const reason = await canvas.findByRole('alert')
    await expect(reason).toHaveTextContent(/not following/)
    await expect(reason).toHaveFocus()
    await expect(canvas.getByRole('button')).toHaveAttribute('aria-pressed', 'false')
    await expect(canvas.queryByRole('switch')).toBeNull()
  },
}
