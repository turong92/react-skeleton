import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { expect, fn } from 'storybook/test'
import { FilterChip } from './FilterChip'

/** 목록을 거르는 켜고 끄는 알약 — 개수를 같이 보일 수 있다. */
const meta = {
  title: 'UI/FilterChip',
  component: FilterChip,
  args: { pressed: false, onClick: fn(), children: 'Open', count: 3 },
} satisfies Meta<typeof FilterChip>
export default meta
type Story = StoryObj<typeof meta>

function Controlled() {
  const [pressed, setPressed] = useState(false)
  return (
    <FilterChip pressed={pressed} count={3} onClick={() => setPressed(!pressed)}>
      Open
    </FilterChip>
  )
}

export const Default: Story = {
  render: () => <Controlled />,
  play: async ({ canvas, userEvent }) => {
    const chip = canvas.getByRole('button', { name: /Open/ })
    await userEvent.click(chip)
    await expect(chip).toHaveAttribute('aria-pressed', 'true')
  },
}

/** 지금은 못 누르는 알약 — 이유를 옆에 보이고 `aria-describedby` 로 잇는다 */
export const Blocked: Story = {
  args: { 'aria-disabled': true, 'aria-describedby': 'chip-reason' },
  render: (args) => (
    <>
      <FilterChip {...args} />
      <p id="chip-reason">Remove one to pick another.</p>
    </>
  ),
  play: async ({ canvas, userEvent, args }) => {
    const chip = canvas.getByRole('button', { name: /Open/ })
    await expect(chip).toHaveAccessibleDescription('Remove one to pick another.')
    await userEvent.tab()
    await expect(chip).toHaveFocus()
    await userEvent.keyboard('{Enter}')
    await expect(args.onClick).not.toHaveBeenCalled()
  },
}
