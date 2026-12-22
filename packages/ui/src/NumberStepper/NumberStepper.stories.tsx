import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { expect, fn } from 'storybook/test'
import { NumberStepper } from './NumberStepper'

/** − 값 + 로 작은 범위의 숫자 하나를 바꾼다. 범위 끝에서는 그쪽 단추가 꺼진다. */
const meta = {
  title: 'UI/NumberStepper',
  component: NumberStepper,
  args: { label: 'Seats', value: 1, min: 0, max: 2, onChange: fn() },
} satisfies Meta<typeof NumberStepper>
export default meta
type Story = StoryObj<typeof meta>

function Controlled(args: Story['args']) {
  const [value, setValue] = useState(1)
  return (
    <NumberStepper
      label="Seats"
      min={0}
      max={2}
      unit={args?.unit}
      value={value}
      onChange={setValue}
    />
  )
}

export const Default: Story = {
  render: (args) => <Controlled {...args} />,
  play: async ({ canvas, userEvent }) => {
    const increase = canvas.getByRole('button', { name: 'Increase Seats' })
    await userEvent.click(increase)
    await expect(canvas.getByRole('group', { name: 'Seats' })).toHaveTextContent('2')
    await expect(increase).toBeDisabled()
  },
}
