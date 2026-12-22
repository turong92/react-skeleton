import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, userEvent, waitFor, within } from 'storybook/test'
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
    // 라우터 링크처럼 주소 이동을 막는다 — 그냥 `<a>` 를 누르면 스토리(시험) 화면이 다른 곳으로 가 버린다
    renderLink: ({ onClick, ...props }) => (
      <a
        {...props}
        onClick={(event) => {
          event.preventDefault()
          onClick()
        }}
      />
    ),
    switcher: <strong>Acme Admin</strong>,
    user: (
      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-sm)' }}>
        <Avatar name="Sam Lee" size="sm" alt="" />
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

/**
 * 브랜드 색 하나 덮기 — 앱 CSS 에 `:root:root { --teal: … }` 한 줄이면 현재 메뉴 · 고른 바탕 · 포커스가 따라온다.
 * 여기서는 그 한 줄을 이 스토리에만 싣는다.
 */
export const BrandColour: Story = {
  tags: ['!autodocs'], // 문서 화면에 실리면 다른 스토리까지 물든다
  decorators: [
    (Story) => (
      <>
        <style>{':root:root { --teal: #6d28d9; }'}</style>
        <Story />
      </>
    ),
  ],
  play: async ({ canvas }) => {
    const brand = 'rgb(109, 40, 217)'
    const current = canvas.getByRole('link', { name: 'Accounts' })
    await expect(getComputedStyle(current).color).toBe(brand)
    await expect(getComputedStyle(current).borderLeftColor).toBe(brand)
    // 옅은 바탕도 같은 색에서 섞는다(0.427 0.157 0.851 = #6d28d9)
    await expect(getComputedStyle(current).backgroundColor).toMatch(/^color\(srgb 0\.42/)
    await userEvent.tab()
    const focused = canvas.getByRole('link', { name: 'Dashboard' })
    await expect(focused).toHaveFocus()
    await expect(getComputedStyle(focused).outlineColor).toBe(brand)
  },
}

export const Phone: Story = {
  globals: { viewport: { value: 'phone' } },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole('navigation')).toBeNull()
    await userEvent.click(canvas.getByRole('button', { name: 'Menu' }))
    const drawer = await canvas.findByRole('dialog', { name: 'Admin' })
    await userEvent.click(within(drawer).getByRole('link', { name: 'Roles' }))
    await waitFor(() => expect(canvas.queryByRole('dialog')).toBeNull())
  },
}

/** `switcher` 를 함수로 주면 고른 뒤 `close()` 로 폰 서랍을 닫는다(넓은 화면에서는 아무 일도 없다) */
export const PhoneSwitcherCloses: Story = {
  globals: { viewport: { value: 'phone' } },
  args: {
    switcher: ({ close }) => (
      <button type="button" onClick={close}>
        Other app
      </button>
    ),
  },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Menu' }))
    const drawer = await canvas.findByRole('dialog', { name: 'Admin' })
    await userEvent.click(within(drawer).getByRole('button', { name: 'Other app' }))
    await waitFor(() => expect(canvas.queryByRole('dialog')).toBeNull())
  },
}
