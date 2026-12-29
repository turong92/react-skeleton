import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { expect, fn } from 'storybook/test'
import { allTags } from './stories/fixtures'
import { TagFilter, type TagFilterProps } from './TagFilter'

function Controlled(props: TagFilterProps) {
  const [value, setValue] = useState(props.value)
  return (
    <TagFilter
      {...props}
      value={value}
      onChange={(code) => {
        setValue(code)
        props.onChange(code)
      }}
    />
  )
}

/** 목록 위 한 줄 거르기 — 하나만 고르고 다시 누르면 풀린다. 넘치면 화면이 아니라 이 줄이 옆으로 밀린다. */
const meta = {
  title: 'Packages/tagging/TagFilter',
  component: TagFilter,
  args: { tags: allTags, value: null, onChange: fn() },
  render: (args) => <Controlled {...args} />,
} satisfies Meta<typeof TagFilter>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  play: async ({ canvas, userEvent, args }) => {
    const food = canvas.getByRole('button', { name: 'Food' })
    await userEvent.click(food)
    await expect(food).toHaveAttribute('aria-pressed', 'true')
    await userEvent.keyboard('{Enter}')
    await expect(args.onChange).toHaveBeenLastCalledWith(null)
  },
}

export const Narrow: Story = {
  args: { value: 'food' },
  render: (args) => (
    <div style={{ width: '16rem' }}>
      <Controlled {...args} />
    </div>
  ),
  play: async ({ canvas, userEvent }) => {
    const row = canvas.getByRole('group', { name: 'Filter by tag' })
    await expect(row.scrollWidth).toBeGreaterThan(row.clientWidth)
    await expect(row.getBoundingClientRect().width).toBeLessThanOrEqual(
      row.parentElement!.getBoundingClientRect().width,
    )
    // 키보드로 끝까지 가면 줄이 따라 밀린다
    for (let i = 0; i < allTags.length; i++) await userEvent.tab()
    await expect(canvas.getByRole('button', { name: 'Thoughtful' })).toHaveFocus()
    await expect(row.scrollLeft).toBeGreaterThan(0)
  },
}
