import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { expect, fn } from 'storybook/test'
import { koTagPickerLabels } from './labels'
import { groups } from './stories/fixtures'
import { TagPicker, type TagPickerProps } from './TagPicker'

function Controlled(props: TagPickerProps) {
  const [value, setValue] = useState(props.value)
  return (
    <TagPicker
      {...props}
      value={value}
      onChange={(codes) => {
        setValue(codes)
        props.onChange(codes)
      }}
    />
  )
}

/** 쓰기 폼에서 태그를 고른다 — 값은 코드 배열(목록 순서). 상한에 닿으면 나머지를 못 누르고 이유가 보인다. */
const meta = {
  title: 'Packages/tagging/TagPicker',
  component: TagPicker,
  args: { groups, value: [], onChange: fn(), max: 3 },
  render: (args) => <Controlled {...args} />,
} satisfies Meta<typeof TagPicker>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: { value: ['travel', 'calm'] },
  play: async ({ canvas, userEvent, args }) => {
    const food = canvas.getByRole('button', { name: 'Food' })
    food.focus()
    await userEvent.keyboard(' ')
    await expect(args.onChange).toHaveBeenLastCalledWith(['travel', 'food', 'calm'])
    const music = canvas.getByRole('button', { name: 'Music' })
    await expect(music).toHaveAttribute('aria-disabled', 'true')
    await expect(music).toHaveAccessibleDescription(/Remove one to pick another/)
    await userEvent.click(canvas.getByRole('button', { name: 'Calm' }))
    await expect(music).not.toHaveAttribute('aria-disabled')
  },
}

export const AtLimit: Story = {
  args: { value: ['travel', 'food', 'calm'], labels: koTagPickerLabels },
  play: async ({ canvas, userEvent, args }) => {
    await expect(canvas.getByRole('status')).toHaveTextContent('하나를 빼 주세요')
    await userEvent.click(canvas.getByRole('button', { name: 'Music' }))
    await expect(args.onChange).not.toHaveBeenCalled()
  },
}

/** 상한을 줄인 뒤에 연 옛 글 — 몇 개를 빼야 하는지 말한다 */
export const OverLimit: Story = {
  args: { value: ['travel', 'food', 'calm'], max: 1 },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('status')).toHaveTextContent('Remove 2')
  },
}

/** 목록에서 빠진 옛 코드(`retired`)는 세지 않고, 다음에 고를 때 값에서 빠진다 */
export const OldCode: Story = {
  args: { value: ['retired', 'food'] },
  play: async ({ canvas, userEvent, args }) => {
    await expect(canvas.getByRole('status')).toHaveTextContent('1 of 3')
    await expect(args.onChange).not.toHaveBeenCalled()
    await userEvent.click(canvas.getByRole('button', { name: 'Calm' }))
    await expect(args.onChange).toHaveBeenLastCalledWith(['food', 'calm'])
  },
}
