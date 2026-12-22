import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect } from 'storybook/test'
import { Stat } from './Stat'
import { StatGroup } from './StatGroup'

/** 대시보드의 숫자 한 칸 — 라벨 · 큰 숫자 · 보조 설명. 낭독기에는 「라벨: 값」으로 읽힌다. 여러 칸을 한 줄에 둘 때는 `StatGroup`(상자 없음), 상자 칸을 격자로 놓을 때는 호출하는 쪽이 놓는다. */
const meta = {
  title: 'UI/Stat',
  component: Stat,
  args: { label: 'Notes', value: 12, hint: '3 pinned' },
} satisfies Meta<typeof Stat>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Notes').tagName).toBe('DT') // 라벨 → 값 → 보조 설명 순서의 term / description
    await expect(canvas.getByText('Notes')).toBeVisible()
    await expect(canvas.getByText('12')).toBeVisible()
    await expect(canvas.getByText('3 pinned')).toBeVisible()
  },
}

export const Grid: Story = {
  render: () => (
    <div
      style={{
        display: 'grid',
        gap: 'var(--space-md)',
        gridTemplateColumns: 'repeat(auto-fit, minmax(10rem, 1fr))',
      }}
    >
      <Stat label="Notes" value={12} hint="3 pinned" />
      <Stat label="Active" value={7} tone="accent" />
      <Stat label="Drafts" value={4} tone="warning" hint="Finish them" />
      <Stat label="With files" value={0} />
    </div>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole('term')).toHaveLength(4)
    await expect(canvas.getByText('Drafts').closest('dl')).toHaveAttribute('data-tone', 'warning')
    // 상태 색은 숫자 글자색 — 라벨 앞 점은 없다
    const color = (text: string) => getComputedStyle(canvas.getByText(text)).color
    await expect(color('4')).not.toBe(color('12'))
    await expect(color('7')).toBe(color('12'))
    await expect(getComputedStyle(canvas.getByText('Drafts'), '::before').content).toBe('none')
  },
}

/** 여러 칸을 한 줄에 — 상자 없이 간격만, 모자라면 줄을 바꾼다 */
export const Group: Story = {
  render: () => (
    <StatGroup>
      <Stat label="Notes" value={12} />
      <Stat label="Active" value={7} />
      <Stat label="Drafts" value={4} tone="warning" />
    </StatGroup>
  ),
  play: async ({ canvas }) => {
    const cells = canvas.getAllByRole('term').map((term) => term.closest('dl')!)
    await expect(getComputedStyle(cells[0]).borderTopWidth).toBe('0px')
    await expect(cells[1].getBoundingClientRect().top).toBe(cells[0].getBoundingClientRect().top)
  },
}

export const Dark: Story = {
  globals: { theme: 'dark' },
  render: Grid.render,
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole('term')).toHaveLength(4)
  },
}
