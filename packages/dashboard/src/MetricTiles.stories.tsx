import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState, type ComponentProps } from 'react'
import { expect, within } from 'storybook/test'
import { defaultDashboardLabels } from './labels'
import { MetricTiles } from './MetricTiles'
import { fakeOverview } from './stories/fakeDashboard'

function Selectable(props: Omit<ComponentProps<typeof MetricTiles>, 'selectedKey' | 'onSelect'>) {
  const [key, setKey] = useState<string | null>(props.metrics[0]?.key ?? null)
  return <MetricTiles {...props} selectedKey={key} onSelect={setKey} />
}

/** 숫자 타일 줄 - 눌리는 칸이라 호버 · 눌림 · 선택(`aria-pressed`)이 모두 다르게 보인다. 돈은 통화마다 한 줄 */
const meta = {
  title: 'Packages/dashboard/MetricTiles',
  component: MetricTiles,
  args: {
    metrics: fakeOverview().metrics,
    selectedKey: 'cloudflare.visits',
    onSelect: () => {},
    compare: true,
    locale: 'en-US',
    labels: defaultDashboardLabels,
  },
  render: (args) => <Selectable {...args} />,
} satisfies Meta<typeof MetricTiles>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  play: async ({ canvas, userEvent }) => {
    const tiles = canvas.getAllByRole('button')
    await expect(tiles).toHaveLength(6)
    await userEvent.click(tiles[2])
    await expect(tiles[2]).toHaveAttribute('aria-pressed', 'true')
    await expect(tiles[0]).toHaveAttribute('aria-pressed', 'false')
    // 돈 타일: 둘째 통화 줄 + 직전 대비 증감, 활성 타일: 비교 불가
    const revenue = canvas.getByRole('button', { name: /Net revenue/ })
    await expect(within(revenue).getByText('$990.00')).toBeInTheDocument()
    await expect(
      within(canvas.getByRole('button', { name: /Active users/ })).getByText('Not comparable'),
    ).toBeInTheDocument()
    // 자세히 보기 링크는 단추 밖에
    await expect(canvas.getAllByRole('link', { name: 'See details' })).toHaveLength(2)
  },
}

export const CompareOff: Story = {
  args: { compare: false },
  play: async ({ canvas }) => {
    await expect(canvas.queryByText('vs previous period')).toBeNull()
    await expect(canvas.queryByText('Not comparable')).toBeNull()
  },
}

/** 목표가 있는 타일 - 「목표의 n%」 + 얇은 진도 막대(100% 를 넘으면 막대는 가득, 글자는 그대로). 「목표」 단추는 권한이 있을 때만 */
export const WithTarget: Story = {
  args: {
    metrics: fakeOverview({
      targets: {
        'payment.net-revenue': { perDay: 500_000, currency: 'KRW' },
        'account.signed-up': { perDay: 40, currency: null },
      },
    }).metrics,
    canManageTargets: true,
  },
  play: async ({ canvas }) => {
    // 4,610,000 ÷ 3,500,000 = 132% · 128 ÷ 280 = 46%
    await expect(canvas.getByText('132% of target')).toBeInTheDocument()
    await expect(canvas.getByText('46% of target')).toBeInTheDocument()
    const bar = canvas.getByRole('progressbar', { name: 'Signed up against its target' })
    await expect(Number(bar.getAttribute('value'))).toBeCloseTo(128 / 280, 3)
    await expect(canvas.getByRole('progressbar', { name: /Net revenue/ })).toHaveAttribute(
      'value',
      '1',
    )
    // 목표가 있으면 「바꾸기」, 없으면 「넣기」, 넣을 수 없는 타일(활성 이용자)은 단추 없음
    await expect(
      canvas.getByRole('button', { name: 'Change the target for Signed up' }),
    ).toBeInTheDocument()
    await expect(
      canvas.getByRole('button', { name: 'Set a target for Visits' }),
    ).toBeInTheDocument()
    await expect(canvas.queryByRole('button', { name: /target for Active users/ })).toBeNull()
  },
}

export const SourceMissing: Story = {
  args: { metrics: fakeOverview({ connected: false }).metrics },
  play: async ({ canvas }) => {
    const visits = canvas.getByRole('button', { name: /Visits/ })
    await expect(visits).toHaveTextContent('-')
    await expect(canvas.getByRole('button', { name: /Signed up/ })).toHaveTextContent('128')
  },
}
