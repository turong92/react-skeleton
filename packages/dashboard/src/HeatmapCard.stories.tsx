import { WithQuery } from '@skeleton/ui/testing'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { expect, screen, waitFor, within } from 'storybook/test'
import { HeatmapCard } from './HeatmapCard'
import { defaultDashboardLabels, koDashboardLabels } from './labels'
import {
  createFakeDashboardApi,
  fakeOverview,
  type FakeDashboardOptions,
} from './stories/fakeDashboard'
import type { DateSpan } from './types'

type Fake = ReturnType<typeof createFakeDashboardApi>
const fakes: Record<string, Fake> = {}
const WEEK: DateSpan = { from: '2026-10-19', to: '2026-10-25' }

function Demo({
  id,
  span = WEEK,
  options,
  ko = false,
}: {
  id: string
  span?: DateSpan
  options?: FakeDashboardOptions
  ko?: boolean
}) {
  const [fake] = useState(() => (fakes[id] = createFakeDashboardApi(options)))
  return (
    <WithQuery>
      <HeatmapCard
        api={fake.api}
        span={span}
        metrics={fakeOverview().metrics.filter((m) => m.hourly)}
        zone="Asia/Seoul"
        includesToday={false}
        locale={ko ? 'ko-KR' : 'en-US'}
        labels={ko ? koDashboardLabels : defaultDashboardLabels}
      />
    </WithQuery>
  )
}

/**
 * 요일 × 시간 히트맵 카드 - 시간별 타일(`hourly`) 중 하나를 고르면 `GET heatmap/{key}` 를 부른다. 칸은 강조색 하나의 농도 5단 + 범례,
 * 칸의 값은 툴팁(평균 · 든 시간 수 · 합)과 표(화면 읽기)로도 있다 - 색만으로 가르지 않는다. 칸 평균 = 합 ÷ 시간 수, 시간이 0 인 칸은 비운다.
 */
const meta = {
  title: 'Packages/dashboard/HeatmapCard',
  component: HeatmapCard,
  parameters: { layout: 'padded' },
  args: {
    api: createFakeDashboardApi().api,
    span: WEEK,
    metrics: [],
    zone: 'Asia/Seoul',
    includesToday: false,
    labels: defaultDashboardLabels,
  },
} satisfies Meta<typeof HeatmapCard>
export default meta
type Story = StoryObj<typeof meta>

const findCard = () => screen.findByRole('article', { name: 'By weekday and hour' })
const cellAt = (table: HTMLElement, day: number, hour: number) =>
  within(within(table).getAllByRole('row')[day + 1]).getAllByRole('cell')[hour]

/** 기본은 첫 시간별 지표(방문). 칸에 올리면 툴팁, 지표를 바꾸면 새 질의 */
export const Default: Story = {
  render: () => <Demo id="default" />,
  play: async ({ userEvent }) => {
    const card = await findCard()
    const select = within(card).getByLabelText('Metric')
    await expect(select).toHaveValue('cloudflare.visits')
    const table = await within(card).findByRole('table', {
      name: 'Visits - average per hour, by weekday',
    })
    await waitFor(() => expect(cellAt(table, 1, 12)).toHaveTextContent('70'))
    const trigger = cellAt(table, 1, 12).querySelector<HTMLElement>('[aria-describedby]')!
    await userEvent.hover(trigger)
    await expect(await screen.findByRole('tooltip')).toHaveTextContent(
      'Tue 12:00 · average 70 (70 over 1 hour)',
    )
    await userEvent.unhover(trigger)
    await expect(within(card).queryByText('Pick 7 days or more to see every weekday')).toBeNull()

    await userEvent.selectOptions(select, 'account.signed-up')
    await waitFor(() =>
      expect(fakes.default.calls.heatmap).toEqual(['cloudflare.visits', 'account.signed-up']),
    )
    await within(card).findByRole('table', { name: 'Signed up - average per hour, by weekday' })
  },
}

/** 7일보다 짧으면 든 요일만 칠하고 한 줄 안내 - 없던 칸은 비어 있다(0 이 아니다) */
export const ShortRange: Story = {
  render: () => <Demo id="short" span={{ from: '2026-10-26', to: '2026-10-26' }} />,
  play: async ({ userEvent }) => {
    const card = await findCard()
    await expect(
      await within(card).findByText('Pick 7 days or more to see every weekday'),
    ).toBeInTheDocument()
    const table = within(card).getByRole('table')
    const trigger = cellAt(table, 3, 12).querySelector<HTMLElement>('[aria-describedby]')!
    await userEvent.hover(trigger)
    await expect(await screen.findByRole('tooltip')).toHaveTextContent(
      'Thu 12:00 · not in this period',
    )
  },
}

/** 적재 전 기간(`NO_HISTORY`) · 실패는 판 대신 안내 */
export const NoHistory: Story = {
  render: () => <Demo id="nohistory" options={{ heatmapStatus: 'NO_HISTORY' }} />,
  play: async () => {
    const card = await findCard()
    await expect(
      await within(card).findByText(defaultDashboardLabels.status.noHistory),
    ).toBeInTheDocument()
    await expect(within(card).queryByRole('table')).toBeNull()
  },
}

/** 한국어 - 요일 이름은 locale, 시 이름은 6시간마다 보인다. 작은 폰(320px)에서도 옆으로 밀리지 않는다 */
export const KoreanOnPhone: Story = {
  render: () => <Demo id="ko" ko />,
  globals: { viewport: { value: 'mobile1', isRotated: false } },
  play: async () => {
    const card = await screen.findByRole('article', { name: '요일 × 시간' })
    const table = await within(card).findByRole('table')
    await expect(within(table).getByRole('rowheader', { name: '화' })).toBeInTheDocument()
    await expect(within(table).getByRole('columnheader', { name: '18시' })).toBeInTheDocument()
    await expect(window.innerWidth).toBeLessThanOrEqual(390)
    const root = document.documentElement
    await expect(root.scrollWidth).toBeLessThanOrEqual(root.clientWidth)
  },
}
