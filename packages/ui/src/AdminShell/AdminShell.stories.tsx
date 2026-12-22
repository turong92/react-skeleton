import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, userEvent, within } from 'storybook/test'
import { Avatar } from '../Avatar/Avatar'
import { PageHeader } from '../PageHeader/PageHeader'
import { AdminShell, type AdminNavGroup } from './AdminShell'

const nav: AdminNavGroup[] = [
  {
    key: 'overview',
    items: [{ key: 'dashboard', label: 'Dashboard', href: '#dashboard', icon: 'dashboard' }],
  },
  {
    key: 'people',
    label: 'People',
    items: [
      { key: 'accounts', label: 'Accounts', href: '#accounts', icon: 'users', active: true },
      { key: 'roles', label: 'Roles', href: '#roles', icon: 'shield' },
      {
        key: 'requests',
        label: 'Requests',
        href: '#requests',
        icon: 'inbox',
        badge: 3,
        badgeLabel: '3 waiting',
      },
    ],
  },
]

/**
 * 어드민 틀 — 왼쪽 메뉴(묶음 · 아이콘 · 알약 · 현재 표시), 위 머리, 본문. 메뉴는 `nav` 데이터로 주고,
 * 라우터를 쓰면 `renderLink={(props) => <Link {...props} to={props.href} />}`. 폰 폭에서는 메뉴가 서랍으로 들어간다.
 * 강조색을 바꾸려면 `--teal` 하나를 덮는다(`docs/design-tokens.md`).
 */
const meta = {
  title: 'UI/AdminShell',
  component: AdminShell,
  parameters: {
    layout: 'fullscreen',
    viewport: {
      options: { phone: { name: 'Phone', styles: { width: '375px', height: '720px' } } },
    },
  },
  args: {
    nav,
    switcher: <strong>Acme Admin</strong>,
    user: (
      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-sm)' }}>
        <Avatar name="Sam Lee" size="sm" />
        <span>Sam Lee</span>
      </div>
    ),
    children: <PageHeader title="Accounts" />,
  },
} satisfies Meta<typeof AdminShell>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  play: async ({ canvas }) => {
    const menu = canvas.getByRole('navigation', { name: 'Admin' })
    await expect(within(menu).getByRole('link', { name: 'Accounts' })).toHaveAttribute(
      'aria-current',
      'page',
    )
    await expect(within(menu).getByRole('link', { name: /Requests/ })).toHaveTextContent(
      '3 waiting',
    )
  },
}

export const Phone: Story = {
  globals: { viewport: { value: 'phone' } },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole('navigation')).toBeNull()
    await userEvent.click(canvas.getByRole('button', { name: 'Menu' }))
    const drawer = await canvas.findByRole('dialog', { name: 'Admin' })
    await userEvent.click(within(drawer).getByRole('link', { name: 'Roles' }))
    await expect(canvas.queryByRole('dialog')).toBeNull()
  },
}
