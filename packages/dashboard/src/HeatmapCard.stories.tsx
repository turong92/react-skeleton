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
/** 색 판(화면 읽기에서는 숨김 - 값은 「표로 보기」 표에) 의 칸 */
const swatchAt = (card: HTMLElement, day: number, hour: number) => {
  const row = card.querySelectorAll('table[aria-hidden="true"] tbody tr')[day]
  return row.querySelectorAll('td')[hour].querySelector<HTMLElement>('[data-level]')!
}
/** 열린 칸 툴팁 - 색 판이 화면 읽기에서 숨어 있어 역할로는 못 찾는다(마우스 몫) */
const shownTip = () => document.querySelector<HTMLElement>('[role="tooltip"]:not([hidden])')
const findTip = () =>
  waitFor(() => {
    const tip = shownTip()
    expect(tip).not.toBeNull()
    return tip!
  })
/** 「표로 보기」 표 - 행 = 시, 열 = 요일(폰에서도 옆으로 안 넘친다) */
const tableCellAt = (table: HTMLElement, day: number, hour: number) =>
  within(within(table).getAllByRole('row')[hour + 1]).getAllByRole('cell')[day]

/** 기본은 첫 시간별 지표(방문). 칸에 올리면 툴팁, 「표로 보기」 를 열면 요일 × 시 평균 표, 지표를 바꾸면 새 질의 */
export const Default: Story = {
  render: () => <Demo id="default" />,
  play: async ({ userEvent }) => {
    const card = await findCard()
    const select = within(card).getByLabelText('Metric')
    await expect(select).toHaveValue('cloudflare.visits')
    const summary = await within(card).findByText('Show as table')
    await waitFor(() => expect(swatchAt(card, 1, 12).dataset.level).not.toBe('empty'))
    const trigger = swatchAt(card, 1, 12)
    await userEvent.hover(trigger)
    await expect(await findTip()).toHaveTextContent('Tue 12:00 · average 70 (70 over 1 hour)')
    await userEvent.unhover(trigger)
    await expect(within(card).queryByText('Pick 7 days or more to see every weekday')).toBeNull()

    // 표는 닫혀 있다가 「표로 보기」 로 열린다(키보드 · 터치로도 값을 읽는 길)
    const details = summary.closest('details')!
    await expect(details.open).toBe(false)
    await userEvent.click(summary)
    await expect(details.open).toBe(true)
    const table = within(details).getByRole('table', {
      name: 'Visits - average per hour, by weekday',
    })
    await expect(within(table).getByRole('columnheader', { name: 'Tue' })).toBeInTheDocument()
    await expect(within(table).getByRole('rowheader', { name: '12:00' })).toBeInTheDocument()
    await expect(tableCellAt(table, 1, 12)).toHaveTextContent('70')

    await userEvent.selectOptions(select, 'account.signed-up')
    await waitFor(() =>
      expect(fakes.default.calls.heatmap).toEqual(['cloudflare.visits', 'account.signed-up']),
    )
    await within(card).findByRole('table', { name: 'Signed up - average per hour, by weekday' })
  },
}

/** 종이(인쇄)에서 숨는가 - `@media print` 안의 `display: none` 규칙이 이 요소에 맞는지 CSSOM 으로 본다(스토리 브라우저는 인쇄 매체로 못 바꾼다) */
const hiddenOnPaper = (element: Element) =>
  [...document.styleSheets].some((sheet) =>
    [...sheet.cssRules].some(
      (rule) =>
        rule instanceof CSSMediaRule &&
        rule.media.mediaText.includes('print') &&
        [...rule.cssRules].some(
          (inner) =>
            inner instanceof CSSStyleRule &&
            inner.style.display === 'none' &&
            element.matches(inner.selectorText),
        ),
    ),
  )

/** 종이 - 누르는 자리(지표 고르기 · 「표로 보기」 단추)는 숨긴다. 펼친 표는 그대로 찍힌다 */
export const OnPaper: Story = {
  render: () => <Demo id="paper" />,
  play: async () => {
    const card = await findCard()
    const summary = await within(card).findByText('Show as table')
    const picker = within(card).getByLabelText('Metric') as HTMLSelectElement
    await expect(hiddenOnPaper(picker)).toBe(true)
    // 고르기를 숨겨도 종이에는 무엇을 센 판인지 지표 이름이 남는다
    const paperName = card.querySelector('h3 ~ p')
    await expect(paperName).toHaveTextContent(picker.selectedOptions[0]!.textContent!)
    await expect(hiddenOnPaper(paperName!)).toBe(false)
    await expect(hiddenOnPaper(summary)).toBe(true)
    await expect(hiddenOnPaper(summary.closest('details')!.querySelector('table')!)).toBe(false)
  },
}

/** 받는 동안은 빈 틀만 - 칸에 툴팁이 없고(「기간에 없음」 이라고 말하지 않는다) 표도 아직 없다 */
export const Loading: Story = {
  render: () => <Demo id="loading" options={{ delayMs: 60_000 }} />,
  play: async ({ userEvent }) => {
    const card = await findCard()
    const swatch = swatchAt(card, 3, 12)
    await expect(swatch.dataset.level).toBe('empty')
    await expect(card.querySelector('[aria-describedby]')).toBeNull()
    await userEvent.hover(swatch)
    await expect(shownTip()).toBeNull()
    await expect(within(card).queryByText('Show as table')).toBeNull()
    await expect(card.querySelector('[aria-busy="true"]')).not.toBeNull()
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
    const trigger = swatchAt(card, 3, 12)
    await userEvent.hover(trigger)
    await expect(await findTip()).toHaveTextContent('Thu 12:00 · not in this period')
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

/** 넓은 화면(1280px) - 지표 고르기는 글자 폭만큼(카드 폭 전체로 늘어나지 않는다) */
export const Wide: Story = {
  render: () => <Demo id="wide" />,
  parameters: {
    viewport: {
      options: { wide: { name: 'Wide', styles: { width: '1280px', height: '800px' } } },
    },
  },
  globals: { viewport: { value: 'wide', isRotated: false } },
  play: async () => {
    await expect(window.innerWidth).toBeGreaterThanOrEqual(1200)
    const card = await findCard()
    const select = within(card).getByLabelText('Metric').getBoundingClientRect()
    await expect(select.width).toBeLessThan(card.getBoundingClientRect().width / 2)
  },
}

/** 한국어 - 요일 이름은 locale, 시 이름은 6시간마다 보인다. 작은 폰(320px)에서도 옆으로 밀리지 않는다 */
export const KoreanOnPhone: Story = {
  render: () => <Demo id="ko" ko />,
  globals: { viewport: { value: 'mobile1', isRotated: false } },
  play: async ({ userEvent }) => {
    const card = await screen.findByRole('article', { name: '요일 × 시간' })
    await userEvent.click(await within(card).findByText('표로 보기'))
    const table = within(card).getByRole('table')
    await expect(within(table).getByRole('columnheader', { name: '화' })).toBeInTheDocument()
    await expect(within(table).getByRole('rowheader', { name: '18시' })).toBeInTheDocument()
    await expect(window.innerWidth).toBeLessThanOrEqual(390)
    const root = document.documentElement
    await expect(root.scrollWidth).toBeLessThanOrEqual(root.clientWidth)
  },
}
