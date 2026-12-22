import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect } from 'storybook/test'
import { Badge } from '../Badge/Badge'
import { DescriptionList } from './DescriptionList'

/** 이름 — 값 목록. 값 자리에는 `Badge` · `CopyButton` 같은 부품을 그대로 넣는다 */
const meta = {
  title: 'UI/DescriptionList',
  component: DescriptionList,
  args: {
    items: [
      { key: 'id', label: 'Account ID', value: 'acct_1024' },
      { key: 'status', label: 'Status', value: <Badge tone="success">Active</Badge> },
      { key: 'joined', label: 'Joined', value: '2026-03-02' },
    ],
  },
} satisfies Meta<typeof DescriptionList>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole('term')).toHaveLength(3)
    await expect(canvas.getByText('acct_1024')).toBeVisible()
  },
}
