import {
  AdminShell,
  Avatar,
  Badge,
  Button,
  EmptyState,
  Field,
  FilterBar,
  PageHeader,
  RowMenu,
  Select,
  Table,
  type AdminNavGroup,
  type TableColumn,
} from '@skeleton/ui'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { expect, fn, within } from 'storybook/test'

/*
 * 어드민 화면 틀 — 왼쪽 메뉴 + 제목 · 주 단추 + 검색 · 필터 줄 + 표(이름 · 이메일, 상태, 줄마다 ⋯).
 * 복사해서 쓸 때: 메뉴(`nav`)의 `active` 는 라우터가 정하고, 행은 `useQuery` 결과로 바꾼다. 화면 문구는 앱의 것으로.
 * 촘촘한 높이(32px)는 `AdminShell` 안에서만이라 따로 할 일이 없다. 로딩 · 오류 · 쪽 이동은 「List page」를 따른다.
 */
type Status = 'active' | 'suspended'
type Account = { id: string; name: string; email: string; status: Status; joined: string }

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
    ],
  },
]

const STATUS = {
  active: { label: 'Active', tone: 'success' },
  suspended: { label: 'Suspended', tone: 'danger' },
} as const

const row = { display: 'flex', alignItems: 'center', gap: 'var(--space-sm)' } as const

function AccountsPage(props: {
  accounts: Account[]
  onCreate: () => void
  onOpen: (id: string) => void
  onSuspend: (id: string) => void
}) {
  const { accounts, onCreate, onOpen, onSuspend } = props
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState<Status | 'all'>('all')
  const needle = query.trim().toLowerCase()
  const rows = accounts.filter(
    (account) =>
      (status === 'all' || account.status === status) &&
      `${account.name} ${account.email}`.toLowerCase().includes(needle),
  )
  const columns: TableColumn<Account>[] = [
    {
      key: 'name',
      header: 'Name',
      rowHeader: true,
      render: (account) => (
        <span style={row}>
          <Avatar name={account.name} size="sm" alt="" />
          <span>
            {account.name}
            <br />
            <small style={{ color: 'var(--text-muted)' }}>{account.email}</small>
          </span>
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (account) => (
        <Badge tone={STATUS[account.status].tone}>{STATUS[account.status].label}</Badge>
      ),
    },
    {
      key: 'joined',
      header: 'Joined',
      render: (account) => <span style={{ whiteSpace: 'nowrap' }}>{account.joined}</span>,
      align: 'end',
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'end',
      render: (account) => (
        <RowMenu
          label={`Actions for ${account.name}`}
          items={[
            { key: 'open', label: 'Open', onSelect: () => onOpen(account.id) },
            {
              key: 'suspend',
              label: 'Suspend',
              danger: true,
              separatorBefore: true,
              onSelect: () => onSuspend(account.id),
            },
          ]}
        />
      ),
    },
  ]
  return (
    <AdminShell
      nav={nav}
      switcher={<strong>Acme Admin</strong>}
      user={
        <span style={row}>
          <Avatar name="Sam Lee" size="sm" alt="" />
          Sam Lee
        </span>
      }
    >
      <PageHeader title="Accounts" actions={<Button onClick={onCreate}>Create account</Button>} />
      <FilterBar
        label="Filter accounts"
        search={{
          label: 'Search accounts',
          value: query,
          onChange: setQuery,
          placeholder: 'Name or email',
        }}
        count={rows.length === 1 ? '1 account' : `${rows.length} accounts`}
      >
        <Field label="Status" labelHidden>
          {(control) => (
            <Select
              {...control}
              value={status}
              onChange={(event) => setStatus(event.target.value as Status | 'all')}
            >
              <option value="all">All statuses</option>
              <option value="active">Active</option>
              <option value="suspended">Suspended</option>
            </Select>
          )}
        </Field>
      </FilterBar>
      <Table
        caption="Accounts"
        captionHidden
        columns={columns}
        rows={rows}
        rowKey={(account) => account.id}
        empty={<EmptyState headingLevel={2} title="No accounts match" />}
      />
    </AdminShell>
  )
}

const meta = {
  title: 'Patterns/Admin shell',
  component: AccountsPage,
  parameters: {
    layout: 'fullscreen',
    viewport: {
      options: { phone: { name: 'Phone', styles: { width: '375px', height: '720px' } } },
    },
  },
  args: {
    accounts: [
      {
        id: '1',
        name: 'Alex Kim',
        email: 'alex@example.com',
        status: 'active',
        joined: '2026-03-02',
      },
      {
        id: '2',
        name: 'Dana Park',
        email: 'dana@example.com',
        status: 'active',
        joined: '2026-05-18',
      },
      {
        id: '3',
        name: 'Robin Cho',
        email: 'robin@example.com',
        status: 'suspended',
        joined: '2026-09-30',
      },
    ],
    onCreate: fn(),
    onOpen: fn(),
    onSuspend: fn(),
  },
} satisfies Meta<typeof AccountsPage>
export default meta
type Story = StoryObj<typeof meta>

export const Ready: Story = {
  play: async ({ canvas, args, userEvent }) => {
    const table = canvas.getByRole('table', { name: 'Accounts' })
    await expect(within(table).getAllByRole('row')).toHaveLength(4) // 머리글 + 3행

    // 틀 안은 촘촘하다
    const create = canvas.getByRole('button', { name: 'Create account' })
    await expect(getComputedStyle(create).minHeight).toBe('32px')
    const search = canvas.getByRole('searchbox', { name: 'Search accounts' })
    await expect(getComputedStyle(search).minHeight).toBe('32px')
    const more = canvas.getByRole('button', { name: 'Actions for Robin Cho' })
    await expect(getComputedStyle(more).minHeight).toBe('28px')

    await userEvent.type(search, 'dana@')
    await expect(canvas.getByRole('status')).toHaveTextContent('1 account')
    await userEvent.clear(search)
    await userEvent.selectOptions(canvas.getByRole('combobox', { name: 'Status' }), 'suspended')
    await expect(within(table).getAllByRole('row')).toHaveLength(2)

    await userEvent.click(canvas.getByRole('button', { name: 'Actions for Robin Cho' }))
    await userEvent.click(canvas.getByRole('menuitem', { name: 'Suspend' }))
    await expect(args.onSuspend).toHaveBeenCalledWith('3')
  },
}

export const Phone: Story = {
  globals: { viewport: { value: 'phone' } },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole('navigation', { name: 'Admin' })).toBeNull()
    await expect(canvas.getByRole('button', { name: 'Menu' })).toBeVisible()
    await expect(canvas.getByRole('table', { name: 'Accounts' })).toBeVisible()
  },
}

export const Dark: Story = {
  globals: { theme: 'dark' },
  play: async ({ canvas }) => {
    await expect(document.documentElement).toHaveAttribute('data-theme', 'dark')
    await expect(canvas.getByRole('table', { name: 'Accounts' })).toBeVisible()
  },
}
