import {
  Button,
  Card,
  EmptyState,
  PageHeader,
  SectionCard,
  Spinner,
  Split,
  StackedBar,
  Stat,
  StatGroup,
  Table,
  type TableColumn,
} from '@skeleton/ui'
import { LinkButton } from '@skeleton/ui/router'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn } from 'storybook/test'

/*
 * 대시보드 화면 틀 — 주제마다 얇은 테두리 판 하나(제목 + 「View …」 링크), 판 안에 판을 두지 않는다.
 * 1) 손볼 것 표(줄마다 열기 단추) 2) 세로 줄로 나눈 판(`Split` 3:2 — 비율 막대 · 숫자 줄) 3) 판 둘 나란히(표 · 숫자 + 표).
 * 복사해서 쓸 때: `DashboardState` 는 `useQuery` 결과에서 만든다(isPending → loading, isError → error, data → ready).
 * 한 화면의 데이터라 한 번에 가져와 한 상태로 다룬다. 비었을 때는 「왜 비었고 다음에 무엇을 하는가」를 말한다(`EmptyState` 의 `action`).
 * 좁은 화면에서는 `Split` 과 판 격자가 위아래로 쌓인다. 「View …」 는 앱의 라우터 링크로 바꾼다.
 * 표 안 링크는 TextLink(sample 의 `components/TextLink`) — 여기서는 앱을 import 하지 않아 같은 모양을 style 로 준다.
 */
type Todo = { id: string; what: string; detail: string; when: string; action: string; href: string }
type SyncJob = { kind: string; state: 'Waiting' | 'Stuck'; count: number }
type NoteSize = { id: string; title: string; size: string }
type Dashboard = {
  todos: Todo[]
  notes: { drafts: number; scheduled: number; published: number; archived: number; trashed: number }
  links: { expired: number; active: number; views: number; unopened: number }
  jobs: SyncJob[]
  storage: { today: string; month: string; largest: NoteSize[] }
}
type DashboardState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; data: Dashboard }

const stack = { display: 'grid', gap: 'var(--space-lg)' } as const
const pair = {
  display: 'grid',
  gap: 'var(--space-lg)',
  gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 22rem), 1fr))',
} as const
const textLink = {
  color: 'var(--text-strong)',
  fontWeight: 600,
  textDecoration: 'underline',
  textUnderlineOffset: '0.2em',
} as const
const muted = { color: 'var(--text-muted)', fontWeight: 500 } as const
const warning = { color: 'var(--amber)', fontWeight: 600 } as const

const jobColumns: TableColumn<SyncJob>[] = [
  { key: 'kind', header: 'Kind', render: (row) => row.kind, rowHeader: true },
  {
    key: 'state',
    header: 'State',
    render: (row) => (row.state === 'Stuck' ? <span style={warning}>{row.state}</span> : row.state),
  },
  { key: 'count', header: 'Count', render: (row) => row.count, align: 'end' },
]
const sizeColumns: TableColumn<NoteSize>[] = [
  {
    key: 'title',
    header: 'Note',
    render: (row) => (
      <a href={`#notes/${row.id}`} style={textLink}>
        {row.title}
      </a>
    ),
  },
  { key: 'size', header: 'Size', render: (row) => row.size, align: 'end' },
]

function DashboardPage(props: {
  state: DashboardState
  onCreate: () => void
  onRetry: () => void
}) {
  const { state, onCreate, onRetry } = props
  const create = <Button onClick={onCreate}>New note</Button>
  const todoColumns: TableColumn<Todo>[] = [
    { key: 'what', header: 'What', render: (row) => row.what, rowHeader: true },
    { key: 'detail', header: 'Detail', render: (row) => row.detail },
    { key: 'when', header: 'Since', render: (row) => row.when, align: 'end' },
    {
      key: 'open',
      header: 'Action',
      align: 'end',
      render: (row) => (
        <LinkButton variant="secondary" size="sm" to={row.href}>
          {row.action}
        </LinkButton>
      ),
    },
  ]

  function ready(data: Dashboard) {
    const { notes, links, todos } = data
    const total = Object.values(notes).reduce((sum, count) => sum + count, 0)
    return (
      <>
        <SectionCard
          id="todos"
          title={
            <>
              Needs attention <span style={muted}>{todos.length}</span>
            </>
          }
        >
          <Table
            caption="Things to fix"
            captionHidden
            columns={todoColumns}
            rows={todos}
            rowKey={(row) => row.id}
            empty={
              <EmptyState
                headingLevel={3}
                title="Nothing needs attention"
                description="Failed syncs and stale drafts show up here."
              />
            }
          />
        </SectionCard>
        <Split columns={[3, 2]}>
          <SectionCard
            id="notes"
            title={
              <>
                Notes <span style={muted}>{total}</span>
              </>
            }
            aside={<a href="#notes">View notes</a>}
          >
            {total === 0 ? (
              <EmptyState
                headingLevel={3}
                title="No notes yet"
                description="Write your first note — it shows up here."
                action={create}
              />
            ) : (
              <StackedBar
                label="Notes by status"
                segments={[
                  { label: 'Drafts', value: notes.drafts, tone: 'accent-soft' },
                  { label: 'Scheduled', value: notes.scheduled, tone: 'accent-mid' },
                  { label: 'Published', value: notes.published },
                  { label: 'Archived', value: notes.archived, tone: 'neutral' },
                  { label: 'Trashed', value: notes.trashed, tone: 'warning' },
                ]}
              />
            )}
          </SectionCard>
          <SectionCard id="links" title="Shared links" aside={<a href="#links">View links</a>}>
            <StatGroup>
              <Stat
                label="Expired"
                value={links.expired}
                tone={links.expired > 0 ? 'warning' : 'neutral'}
              />
              <Stat label="Active" value={links.active} />
              <Stat label="Views today" value={links.views} />
              <Stat label="Unopened" value={links.unopened} />
            </StatGroup>
          </SectionCard>
        </Split>
        <div style={pair}>
          <SectionCard id="jobs" title="Sync jobs" aside={<a href="#jobs">View queue</a>}>
            <Table
              caption="Jobs by kind"
              captionHidden
              columns={jobColumns}
              rows={data.jobs}
              rowKey={(row) => row.kind}
              empty="No jobs in the queue."
            />
          </SectionCard>
          <SectionCard id="storage" title="Storage" aside={<a href="#storage">View usage</a>}>
            <StatGroup>
              <Stat label="Added today" value={data.storage.today} />
              <Stat label="Added this month" value={data.storage.month} />
            </StatGroup>
            <Table
              caption="Largest notes"
              captionHidden
              columns={sizeColumns}
              rows={data.storage.largest}
              rowKey={(row) => row.id}
              empty="Nothing stored yet."
            />
          </SectionCard>
        </div>
      </>
    )
  }

  return (
    <div style={stack}>
      <PageHeader
        title="Good morning, Sumin"
        description="Things to fix come first."
        actions={create}
      />
      {state.status === 'loading' && <Spinner label="Loading your dashboard" />}
      {state.status === 'error' && (
        <Card title="Could not load your dashboard">
          <div role="alert" style={stack}>
            <p>{state.message}</p>
            <div>
              <Button variant="secondary" onClick={onRetry}>
                Try again
              </Button>
            </div>
          </div>
        </Card>
      )}
      {state.status === 'ready' && ready(state.data)}
    </div>
  )
}

const data: Dashboard = {
  todos: [
    {
      id: 't1',
      what: 'Stuck sync',
      detail: 'Uploading “Quarterly plan” timed out',
      when: 'Dec 21, 12:12',
      action: 'Open job',
      href: '/jobs/t1',
    },
    {
      id: 't2',
      what: 'Expired link',
      detail: 'The shared link to “Reading list” no longer opens',
      when: 'Dec 21',
      action: 'Open link',
      href: '/links/t2',
    },
    {
      id: 't3',
      what: 'Stale draft',
      detail: '“Meeting notes” has not changed in 30 days',
      when: 'Nov 22',
      action: 'Open draft',
      href: '/notes/t3',
    },
  ],
  notes: { drafts: 5, scheduled: 3, published: 20, archived: 13, trashed: 1 },
  links: { expired: 1, active: 2, views: 4, unopened: 1 },
  jobs: [
    { kind: 'Export', state: 'Waiting', count: 3 },
    { kind: 'Upload', state: 'Stuck', count: 1 },
  ],
  storage: {
    today: '12 MB',
    month: '987 MB',
    largest: [
      { id: 'n1', title: 'Quarterly plan', size: '39 MB' },
      { id: 'n2', title: 'Meeting notes', size: '18 MB' },
      { id: 'n3', title: 'Reading list', size: '7 MB' },
    ],
  },
}

const meta = {
  title: 'Patterns/Dashboard page',
  component: DashboardPage,
  args: {
    state: { status: 'ready', data },
    onCreate: fn(),
    onRetry: fn(),
  },
  // 손볼 것 줄의 `LinkButton` 이 라우터를 쓴다(.storybook/preview.tsx 가 감싼다)
  parameters: { router: true },
} satisfies Meta<typeof DashboardPage>
export default meta
type Story = StoryObj<typeof meta>

export const Ready: Story = {
  play: async ({ canvas, args, userEvent }) => {
    await expect(
      canvas.getByRole('heading', { level: 1, name: 'Good morning, Sumin' }),
    ).toBeVisible()
    await expect(canvas.getAllByRole('table')).toHaveLength(3)
    await expect(canvas.getByRole('group', { name: 'Notes by status' })).toBeVisible()
    await expect(
      getComputedStyle(canvas.getByRole('link', { name: 'Quarterly plan' })).textDecorationLine,
    ).toBe('underline')
    // 좁은 폭에서 열 머리가 줄마다 반복되므로 판 제목 · 표 이름과 다른 짧은 낱말
    await expect(canvas.queryAllByText('Largest notes', { selector: 'th *, th, td *' })).toEqual([])
    for (const name of ['View notes', 'View links', 'View queue', 'View usage'])
      await expect(canvas.getByRole('link', { name })).toBeVisible()
    await expect(canvas.getByRole('link', { name: 'Open job' })).toHaveAttribute('href', '/jobs/t1')
    await userEvent.click(canvas.getByRole('button', { name: 'New note' }))
    await expect(args.onCreate).toHaveBeenCalledTimes(1)
  },
}

export const Empty: Story = {
  args: {
    state: {
      status: 'ready',
      data: {
        todos: [],
        notes: { drafts: 0, scheduled: 0, published: 0, archived: 0, trashed: 0 },
        links: { expired: 0, active: 0, views: 0, unopened: 0 },
        jobs: [],
        storage: { today: '0 MB', month: '0 MB', largest: [] },
      },
    },
  },
  play: async ({ canvas, args, userEvent }) => {
    await expect(canvas.getByRole('heading', { name: 'Nothing needs attention' })).toBeVisible()
    await expect(canvas.getByRole('heading', { name: 'No notes yet' })).toBeVisible()
    await userEvent.click(canvas.getAllByRole('button', { name: 'New note' })[1])
    await expect(args.onCreate).toHaveBeenCalledTimes(1)
  },
}

export const Loading: Story = {
  args: { state: { status: 'loading' } },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('status')).toHaveTextContent('Loading your dashboard')
    await expect(canvas.queryByRole('table')).toBeNull()
  },
}

export const ErrorWithRetry: Story = {
  args: { state: { status: 'error', message: 'The server did not answer in time.' } },
  play: async ({ canvas, args, userEvent }) => {
    await expect(canvas.getByRole('alert')).toHaveTextContent('The server did not answer in time.')
    await userEvent.click(canvas.getByRole('button', { name: 'Try again' }))
    await expect(args.onRetry).toHaveBeenCalledTimes(1)
  },
}

/** 다크에서도 같은 화면 — 대비(a11y)가 다크에서도 검사된다 */
export const Dark: Story = {
  globals: { theme: 'dark' },
  play: async ({ canvas }) => {
    await expect(document.documentElement).toHaveAttribute('data-theme', 'dark')
    await expect(canvas.getByRole('table', { name: 'Things to fix' })).toBeVisible()
  },
}
