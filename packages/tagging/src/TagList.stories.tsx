import { LinkButton } from '@skeleton/ui/router'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { MemoryRouter } from 'react-router-dom'
import { expect } from 'storybook/test'
import { allTags } from './stories/fixtures'
import { TagList } from './TagList'

/** 대상에 달린 태그 — 그대로면 눌리지 않는 글자, `renderLink` 를 주면 태그별 목록으로 가는 링크 단추. */
const meta = {
  title: 'Packages/tagging/TagList',
  component: TagList,
  args: { tags: allTags.slice(0, 4) },
} satisfies Meta<typeof TagList>
export default meta
type Story = StoryObj<typeof meta>

export const PlainText: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('list', { name: 'Tags' })).toBeVisible()
    await expect(canvas.queryByRole('link')).toBeNull()
  },
}

export const Links: Story = {
  args: {
    renderLink: (tag) => (
      <LinkButton to={`/posts?tag=${tag.code}`} variant="secondary" size="sm">
        {tag.label}
      </LinkButton>
    ),
  },
  decorators: [
    (Story) => (
      <MemoryRouter>
        <Story />
      </MemoryRouter>
    ),
  ],
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('link', { name: 'Food' })).toHaveAttribute(
      'href',
      '/posts?tag=food',
    )
  },
}
