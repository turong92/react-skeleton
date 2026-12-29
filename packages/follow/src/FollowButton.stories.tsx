import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn } from 'storybook/test'
import { koFollowAlertLabels, koFollowButtonLabels } from './labels'
import { FollowDemo } from './stories/fakeFollows'
import { OFF, ON } from './stories/states'

/** 팔로우 · 취소 — 누르면 바로 바뀌고, 실패하면 돌아가며 이유를 보인다. `useFollow` 의 답을 알림 스위치와 나눠 쓴다. */
const meta = {
  title: 'Packages/follow/FollowButton',
  component: FollowDemo,
  args: { state: OFF, onSignInRequired: fn() },
} satisfies Meta<typeof FollowDemo>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Follow' }))
    const button = canvas.getByRole('button', { name: 'Following' })
    await expect(button).toHaveAttribute('aria-pressed', 'true')
    await expect(await canvas.findByRole('switch')).toBeChecked()
  },
}

export const Following: Story = {
  args: { state: ON, buttonLabels: koFollowButtonLabels, alertLabels: koFollowAlertLabels },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: '팔로우 중' })).toBeVisible()
  },
}

export const LimitReached: Story = {
  args: { failWith: 'FOLLOW.LIMIT_REACHED' },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button'))
    await expect(await canvas.findByRole('alert')).toHaveTextContent(/follow limit/)
    await expect(canvas.getByRole('button')).toHaveAttribute('aria-pressed', 'false')
  },
}

export const SignedOut: Story = {
  args: { signedIn: false },
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Follow' }))
    await expect(args.onSignInRequired).toHaveBeenCalledOnce()
    await expect(canvas.getByRole('button')).toHaveAttribute('aria-pressed', 'false')
  },
}
