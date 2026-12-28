import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, waitFor } from 'storybook/test'
import { Tooltip } from './Tooltip'

/**
 * 도움말 말풍선 — WAI-ARIA tooltip. 트리거는 `aria-describedby` 로 이어지고, 포커스하면 바로 · 마우스를 올리면 잠시 뒤 보이며 Esc 로 닫는다.
 * 터치에는 없으니 말풍선이 유일한 안내이면 안 된다(중요한 말은 `Field` 의 `hint`). 아이콘 버튼처럼 이름이 짧은 트리거에.
 */
const meta = {
  title: 'UI/Tooltip',
  component: Tooltip,
  args: {
    content: 'Copies a link to this note',
    delayMs: 50,
    children: (aria) => (
      <button type="button" {...aria}>
        Share
      </button>
    ),
  },
  decorators: [
    (Story) => (
      <div style={{ padding: 'var(--space-3xl)' }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Tooltip>
export default meta
type Story = StoryObj<typeof meta>

export const ShowsOnFocusAndClosesOnEscape: Story = {
  play: async ({ canvas, userEvent }) => {
    const button = canvas.getByRole('button', { name: 'Share' })
    await expect(button).toHaveAccessibleDescription('Copies a link to this note')
    await expect(canvas.getByRole('tooltip', { hidden: true })).not.toBeVisible()
    await userEvent.tab()
    await expect(button).toHaveFocus()
    await expect(canvas.getByRole('tooltip')).toBeVisible()
    await userEvent.keyboard('{Escape}')
    await expect(canvas.getByRole('tooltip', { hidden: true })).not.toBeVisible()
  },
}

export const ShowsOnHover: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.hover(canvas.getByRole('button', { name: 'Share' }))
    await waitFor(() => expect(canvas.getByRole('tooltip')).toBeVisible())
    await userEvent.unhover(canvas.getByRole('button', { name: 'Share' }))
    await waitFor(() => expect(canvas.getByRole('tooltip', { hidden: true })).not.toBeVisible())
  },
}

export const Bottom: Story = {
  args: { placement: 'bottom' },
  play: async ({ canvas, userEvent }) => {
    await userEvent.tab()
    await expect(canvas.getByRole('tooltip')).toHaveAttribute('data-placement', 'bottom')
  },
}

/** 가로 옆 - `start` 는 트리거 앞쪽(왼쪽), `end` 는 뒤쪽(오른쪽)에 세로 가운데로. 카드 오른쪽 끝의 트리거는 `start` 로 화면 안에 둔다 */
export const Sides: Story = {
  render: (args) => (
    <div style={{ display: 'flex', justifyContent: 'center', gap: 'var(--space-3xl)' }}>
      <Tooltip {...args} content="Before the trigger" placement="start">
        {(aria) => (
          <button type="button" {...aria}>
            Start
          </button>
        )}
      </Tooltip>
      <Tooltip {...args} content="After the trigger" placement="end">
        {(aria) => (
          <button type="button" {...aria}>
            End
          </button>
        )}
      </Tooltip>
    </div>
  ),
  play: async ({ canvas, userEvent }) => {
    for (const [name, side] of [
      ['Start', 'start'],
      ['End', 'end'],
    ] as const) {
      const button = canvas.getByRole('button', { name })
      button.focus()
      const tip = await canvas.findByRole('tooltip')
      await expect(tip).toHaveAttribute('data-placement', side)
      const t = tip.getBoundingClientRect()
      const b = button.getBoundingClientRect()
      if (side === 'start') await expect(t.right).toBeLessThanOrEqual(b.left)
      else await expect(t.left).toBeGreaterThanOrEqual(b.right)
      // 세로 가운데
      await expect(Math.abs(t.top + t.height / 2 - (b.top + b.height / 2))).toBeLessThan(2)
      button.blur()
      await waitFor(() => expect(canvas.queryByRole('tooltip')).toBeNull())
    }
    // WCAG 1.4.13 - 트리거에서 말풍선 위로 마우스를 옮겨도 닫히지 않는다.
    // userEvent.hover 는 mouseout 에 relatedTarget 을 안 실어 React 가 「창 밖으로 나감」으로 읽는다 - 진짜 브라우저처럼 실어 보낸다
    const start = canvas.getByRole('button', { name: 'Start' })
    await userEvent.hover(start)
    const tip = await canvas.findByRole('tooltip')
    await expect(getComputedStyle(tip).pointerEvents).not.toBe('none') // 마우스가 말풍선을 지나치지 않는다
    start.dispatchEvent(new MouseEvent('mouseout', { bubbles: true, relatedTarget: tip }))
    tip.dispatchEvent(new MouseEvent('mouseover', { bubbles: true, relatedTarget: start }))
    await expect(canvas.getByRole('tooltip')).toBeVisible()
    await new Promise((resolve) => setTimeout(resolve, 100))
    await expect(canvas.getByRole('tooltip')).toBeVisible()
    tip.dispatchEvent(new MouseEvent('mouseout', { bubbles: true, relatedTarget: document.body }))
    await waitFor(() => expect(canvas.queryByRole('tooltip')).toBeNull())
  },
}

export const Dark: Story = {
  globals: { theme: 'dark' },
  play: async ({ canvas, userEvent }) => {
    await userEvent.tab()
    await expect(canvas.getByRole('tooltip')).toBeVisible()
  },
}
