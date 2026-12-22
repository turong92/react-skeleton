import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect } from 'storybook/test'
import { StackedBar } from './StackedBar'

/** 전체 가운데 부분들의 몫 — 얇은 막대 하나와 그 아래 범례(색 견본 · 이름 · 숫자). 막대는 낭독기에 값 전체가 담긴 그림 하나로 읽힌다. */
const meta = {
  title: 'UI/StackedBar',
  component: StackedBar,
  args: {
    label: 'Notes by status',
    segments: [
      { label: 'Drafts', value: 5, tone: 'accent-soft' },
      { label: 'Scheduled', value: 3, tone: 'accent-mid' },
      { label: 'Published', value: 20 },
      { label: 'Archived', value: 0, tone: 'neutral' },
      { label: 'Trashed', value: 1, tone: 'warning' },
    ],
  },
} satisfies Meta<typeof StackedBar>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  play: async ({ canvas }) => {
    const bar = canvas.getByRole('img', {
      name: 'Notes by status: Drafts 5, Scheduled 3, Published 20, Archived 0, Trashed 1',
    })
    // 0 은 막대에 자리를 갖지 않고 범례에는 남는다
    await expect(bar.children).toHaveLength(4)
    await expect(canvas.getAllByRole('term')).toHaveLength(5)
    await expect(bar.getBoundingClientRect().height).toBeLessThanOrEqual(24)
    const [drafts, , published] = [...bar.children].map((part) => part.getBoundingClientRect())
    await expect(published.width).toBeGreaterThan(drafts.width * 3)
  },
}

export const Dark: Story = {
  globals: { theme: 'dark' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('img')).toBeVisible()
  },
}
