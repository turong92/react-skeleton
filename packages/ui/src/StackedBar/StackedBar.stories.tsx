import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect } from 'storybook/test'
import { StackedBar } from './StackedBar'

/** 전체 가운데 부분들의 몫 — 얇은 막대 하나와 그 아래 범례(색 견본 · 이름 · 숫자). 낭독기는 이름이 붙은 묶음 안의 범례를 읽는다. */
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

/** 색 값(`rgb()` · `color(srgb)`)의 상대 휘도 */
function luminance(color: string) {
  const scale = color.startsWith('color(') ? 1 : 255
  const [r, g, b] = (color.match(/[\d.]+/g) ?? []).map((n) => {
    const c = Number(n) / scale
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** 모든 조각이 면 바탕(`--surface`)과 비텍스트 대비 3:1 이상 */
async function expectVisibleParts(bar: Element) {
  const probe = bar.appendChild(document.createElement('i'))
  probe.style.background = 'var(--surface)'
  const surface = luminance(getComputedStyle(probe).backgroundColor)
  probe.remove()
  for (const part of bar.children) {
    const own = luminance(getComputedStyle(part).backgroundColor)
    const ratio = (Math.max(own, surface) + 0.05) / (Math.min(own, surface) + 0.05)
    await expect(ratio).toBeGreaterThanOrEqual(3)
  }
}

export const Default: Story = {
  args: {
    segments: [
      { label: 'Drafts', value: 5, tone: 'accent-soft' },
      { label: 'Scheduled', value: 3, tone: 'accent-mid' },
      { label: 'Published', value: 20 },
      { label: 'Archived', value: 0, tone: 'neutral' },
      { label: 'Trashed', value: 1, tone: 'warning' },
    ],
  },
  play: async ({ canvas }) => {
    // 낭독기는 이름이 붙은 묶음 안에서 범례를 한 번만 읽는다(막대는 숨김)
    const group = canvas.getByRole('group', { name: 'Notes by status' })
    const bar = group.firstElementChild!
    await expect(bar).toHaveAttribute('aria-hidden', 'true')
    await expect(canvas.queryByRole('img')).toBeNull()
    // 0 은 막대에 자리를 갖지 않고 범례에는 남는다
    await expect(bar.children).toHaveLength(4)
    await expect(canvas.getAllByRole('term')).toHaveLength(5)
    await expect(bar.getBoundingClientRect().height).toBeLessThanOrEqual(24)
    const [drafts, , published] = [...bar.children].map((part) => part.getBoundingClientRect())
    await expect(published.width).toBeGreaterThan(drafts.width * 3)
  },
}

/** 중립 조각까지 넣은 대비 검사 — 라이트 · 다크 */
export const AllTones: Story = {
  args: {
    segments: (['accent', 'accent-mid', 'accent-soft', 'neutral', 'warning'] as const).map(
      (tone) => ({ label: tone, value: 1, tone }),
    ),
  },
  play: async ({ canvas }) => {
    await expectVisibleParts(canvas.getByRole('group').firstElementChild!)
  },
}

export const Dark: Story = { ...AllTones, globals: { theme: 'dark' } }

/** 범례 숫자는 천 단위로 끊어 보인다 — 다르게 쓰려면 `formatValue` */
export const LargeValues: Story = {
  args: {
    segments: [
      { label: 'Published', value: 12345 },
      { label: 'Archived', value: 678, tone: 'neutral' },
    ],
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('12,345')).toBeVisible()
  },
}
