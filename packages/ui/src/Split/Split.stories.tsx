import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect } from 'storybook/test'
import { SectionCard } from '../SectionCard/SectionCard'
import { Stat } from '../Stat/Stat'
import { StatGroup } from '../Stat/StatGroup'
import { Split } from './Split'

/**
 * 한 판을 세로 hairline 으로 나눈 칸 — 판(테두리 · 바탕)은 `Split` 하나뿐이고, 안에 둔 `SectionCard` 는 상자를 벗고 제목 줄만 남긴다.
 * `columns` 는 칸 폭 비율. 판이 좁아지면 위아래로 쌓이고 가로 hairline 으로 나뉜다(화면이 아니라 판 폭 기준).
 */
const meta = {
  title: 'UI/Split',
  component: Split,
  args: { columns: [3, 2], children: null },
  render: ({ columns }) => (
    <Split columns={columns}>
      <SectionCard id="split-notes" title="Notes" aside={<a href="#notes">View notes</a>}>
        <StatGroup>
          <Stat label="Published" value={20} />
          <Stat label="Drafts" value={5} />
        </StatGroup>
      </SectionCard>
      <SectionCard id="split-links" title="Shared links">
        <StatGroup>
          <Stat label="Expired" value={1} tone="warning" />
        </StatGroup>
      </SectionCard>
    </Split>
  ),
} satisfies Meta<typeof Split>
export default meta
type Story = StoryObj<typeof meta>

const boxes = (canvasElement: HTMLElement) =>
  ['split-notes', 'split-links'].map((id) =>
    canvasElement.querySelector(`#${id}`)!.parentElement!.getBoundingClientRect(),
  )

export const Wide: Story = {
  decorators: [(Story) => <div style={{ width: '60rem' }}>{Story()}</div>],
  play: async ({ canvas, canvasElement }) => {
    const [left, right] = boxes(canvasElement)
    await expect(right.left).toBeGreaterThanOrEqual(left.right - 1)
    await expect(left.width / right.width).toBeGreaterThan(1.3)
    // 판 안에 판이 없다
    const inner = canvas.getByRole('region', { name: 'Notes' })
    await expect(getComputedStyle(inner).borderTopWidth).toBe('0px')
  },
}

export const Narrow: Story = {
  decorators: [(Story) => <div style={{ width: '20rem' }}>{Story()}</div>],
  play: async ({ canvasElement }) => {
    const [top, bottom] = boxes(canvasElement)
    await expect(bottom.top).toBeGreaterThanOrEqual(top.bottom - 1)
    await expect(Math.round(bottom.width)).toBe(Math.round(top.width))
  },
}
