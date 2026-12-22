import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect } from 'storybook/test'
import { Icon, ICON_NAMES } from './Icon'

/**
 * 선 아이콘 — 색은 주변 글자색, 크기는 `size`. 글자 옆에 두면 장식이라 이름이 없고,
 * 그림만으로 뜻을 전하면 `label` 을 준다. 그림이 더 필요하면 여기에 더한다(화면마다 따로 그리지 않는다).
 */
const meta = {
  title: 'UI/Icon',
  component: Icon,
  args: { name: 'search' },
} satisfies Meta<typeof Icon>
export default meta
type Story = StoryObj<typeof meta>

export const All: Story = {
  render: () => (
    <ul style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-lg)', listStyle: 'none' }}>
      {ICON_NAMES.map((name) => (
        <li key={name} style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-sm)' }}>
          <Icon name={name} />
          {name}
        </li>
      ))}
    </ul>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole('listitem')).toHaveLength(ICON_NAMES.length)
  },
}

export const Labelled: Story = {
  args: { name: 'external-link', label: 'Opens in a new tab' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('img', { name: 'Opens in a new tab' })).toBeVisible()
  },
}
