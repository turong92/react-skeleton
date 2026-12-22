import type { Meta, StoryObj } from '@storybook/react-vite'
import { MemoryRouter } from 'react-router-dom'
import { expect } from 'storybook/test'
import { LinkButton } from './LinkButton'

/**
 * 버튼 모양의 **링크**(`<a>`) — 어딘가로 가는 행동은 버튼이 아니라 링크다(새 탭 · 주소 복사 · 읽기 프로그램의 링크 목록이 그대로 된다).
 * 모양 · 크기 · hover · focus 는 `Button` 의 것이다. 라우터가 필요해 `@skeleton/ui/router` 에서 가져온다.
 */
const meta = {
  title: 'UI/LinkButton',
  component: LinkButton,
  args: { to: '/notes', children: 'View notes' },
  argTypes: {
    variant: {
      control: 'inline-radio',
      options: ['primary', 'secondary', 'ghost', 'danger', 'link', 'inverse'],
    },
    size: { control: 'inline-radio', options: ['md', 'sm'] },
  },
  decorators: [
    (Story) => (
      <MemoryRouter>
        <Story />
      </MemoryRouter>
    ),
  ],
} satisfies Meta<typeof LinkButton>
export default meta
type Story = StoryObj<typeof meta>

export const Primary: Story = {
  play: async ({ canvas }) => {
    const link = canvas.getByRole('link', { name: 'View notes' })
    // Cmd/Ctrl 클릭 · 새 탭은 브라우저 몫이다 — 진짜 주소가 있으면 된다
    await expect(link).toHaveAttribute('href', '/notes')
    await expect(link).toHaveAttribute('data-variant', 'primary')
    await expect(getComputedStyle(link).minHeight).toBe('36px')
    await expect(getComputedStyle(link).textDecorationLine).toBe('none')
  },
}

export const Small: Story = {
  args: { variant: 'secondary', size: 'sm', 'aria-label': 'Open the stuck job', children: 'Open' },
  play: async ({ canvas }) => {
    const link = canvas.getByRole('link', { name: 'Open the stuck job' })
    await expect(link).toHaveAttribute('data-size', 'sm')
    await expect(getComputedStyle(link).minHeight).toBe('32px')
    await expect(getComputedStyle(link).borderTopStyle).toBe('solid')
  },
}

export const Ghost: Story = { args: { variant: 'ghost' } }

/** 어두운 면(랜딩의 마지막 행동 구역) 위 — 면의 색을 뒤집는다 */
export const Inverse: Story = {
  args: { variant: 'inverse' },
  render: (args) => (
    <div style={{ background: 'var(--inverse)', padding: 'var(--space-xl)' }}>
      <LinkButton {...args} />
    </div>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('link')).toHaveAttribute('data-variant', 'inverse')
  },
}
