import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { expect } from 'storybook/test'
import { IconToggle, type IconToggleProps } from './IconToggle'

const sun = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M5 19l1.5-1.5M17.5 6.5L19 5" />
  </svg>
)
const moon = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
    <path d="M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8z" />
  </svg>
)

function Controlled(args: Omit<IconToggleProps, 'checked' | 'onChange'> & { start?: boolean }) {
  const [checked, setChecked] = useState(args.start ?? false)
  return (
    <IconToggle {...args} checked={checked} onChange={(e) => setChecked(e.currentTarget.checked)} />
  )
}

/** 노브에 상태 그림이 얹힌 켜짐/꺼짐 스위치 — 글자 라벨 없이 쓰는 조작에 쓴다(글자가 있으면 `Switch`). */
const meta = {
  title: 'UI/IconToggle',
  component: IconToggle,
  args: { label: 'Daytime', onIcon: sun, offIcon: moon, checked: false },
  render: (args) => <Controlled {...args} />,
} satisfies Meta<typeof IconToggle>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  play: async ({ canvas, userEvent }) => {
    const toggle = canvas.getByRole('switch', { name: 'Daytime' })
    await expect(toggle).not.toBeChecked()
    await userEvent.click(toggle)
    await expect(toggle).toBeChecked()
  },
}

export const KeyboardOperation: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.tab()
    const toggle = canvas.getByRole('switch')
    await expect(toggle).toHaveFocus()
    await userEvent.keyboard(' ')
    await expect(toggle).toBeChecked()
  },
}

export const DayNightPair: Story = { args: { tone: 'duo' } }

export const Small: Story = { args: { size: 'sm' } }

export const Disabled: Story = { args: { disabled: true } }

/** 낮 · 밤 쌍은 다크 테마에서도 밤이 어두운 트랙에 밝은 노브로 읽혀야 한다 */
export const DayNightPairDark: Story = {
  args: { tone: 'duo' },
  globals: { theme: 'dark' },
  play: async ({ canvas, userEvent }) => {
    const toggle = canvas.getByRole('switch', { name: 'Daytime' })
    await expect(toggle).not.toBeChecked()
    await userEvent.click(toggle)
    await expect(toggle).toBeChecked()
  },
}
