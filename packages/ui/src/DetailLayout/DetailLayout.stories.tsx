import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect } from 'storybook/test'
import { DescriptionList } from '../DescriptionList/DescriptionList'
import { DetailLayout } from './DetailLayout'

/** 상세 화면의 두 칸 — 왼쪽 본문, 오른쪽 속성. 좁은 화면에서는 속성이 본문 아래로 */
const meta = {
  title: 'UI/DetailLayout',
  component: DetailLayout,
  args: {
    asideLabel: 'Properties',
    children: <p>Recent activity for this account.</p>,
    aside: <DescriptionList items={[{ key: 'plan', label: 'Plan', value: 'Team' }]} />,
  },
} satisfies Meta<typeof DetailLayout>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('complementary', { name: 'Properties' })).toBeVisible()
  },
}
