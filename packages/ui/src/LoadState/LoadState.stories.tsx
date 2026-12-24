import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn } from 'storybook/test'
import { LoadState } from './LoadState'

/**
 * 목록이 아직 없을 때의 자리 — 불러오는 중이면 자리표시, 실패면 「다시 시도」가 달린 오류 띠, 서버에서 기능이 꺼져 있으면(`off`) 안내만.
 * `isPending || isError` 일 때 목록 대신 그린다. 비어 있는 목록은 `EmptyState` 다.
 */
const meta = {
  title: 'UI/LoadState',
  component: LoadState,
  args: {
    loading: false,
    onRetry: fn(),
    labels: {
      loading: 'Loading jobs',
      failed: 'Could not load jobs',
      retry: 'Try again',
      off: 'This tool is turned off on the server',
    },
  },
} satisfies Meta<typeof LoadState>
export default meta
type Story = StoryObj<typeof meta>

export const Loading: Story = {
  args: { loading: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('status')).toHaveTextContent('Loading jobs')
    await expect(canvas.queryByRole('button')).toBeNull()
  },
}

export const Failed: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await expect(canvas.getByRole('alert')).toHaveTextContent('Could not load jobs')
    await userEvent.click(canvas.getByRole('button', { name: 'Try again' }))
    await expect(args.onRetry).toHaveBeenCalledOnce()
  },
}

export const TurnedOff: Story = {
  args: { off: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('alert')).toHaveTextContent('turned off')
    await expect(canvas.queryByRole('button')).toBeNull() // 다시 시도해도 같다
  },
}
