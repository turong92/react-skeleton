import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect } from 'storybook/test'
import { formatMoney } from './formatMoney'
import { mergeLabels } from './mergeLabels'

const defaults = { title: 'Orders', columns: { id: 'No.', total: 'Total' } }

/** 두 도우미를 함께 쓴 작은 표 — 앱은 바꿀 문구만 주고 나머지는 기본 문구가 남는다 */
function OrderTotal({ labels: given }: { labels?: { columns?: { total?: string } } }) {
  const labels = mergeLabels(defaults, given)
  return (
    <dl aria-label={labels.title}>
      <dt>{labels.columns.id}</dt>
      <dd>1024</dd>
      <dt>{labels.columns.total}</dt>
      <dd>{formatMoney(3000, 'KRW', { locale: 'ko-KR', currencySuffix: { KRW: '원' } })}</dd>
      <dd>{formatMoney(1250, 'USD', { locale: 'en-US' })}</dd>
    </dl>
  )
}

/**
 * 글자 도우미 — `mergeLabels` 는 기본 문구 위에 앱 문구를 덮고(깊은 단계까지, `undefined` 는 무시), `formatMoney` 는 최소 단위 정수를 통화 표기로 쓴다.
 */
const meta = {
  title: 'UI/Text helpers',
  component: OrderTotal,
} satisfies Meta<typeof OrderTotal>
export default meta
type Story = StoryObj<typeof meta>

export const Defaults: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Total')).toBeVisible()
    await expect(canvas.getByText('3,000원')).toBeVisible()
    await expect(canvas.getByText('$12.50')).toBeVisible()
  },
}

export const OneLabelChanged: Story = {
  args: { labels: { columns: { total: '합계' } } },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('합계')).toBeVisible()
    await expect(canvas.getByText('No.')).toBeVisible() // 주지 않은 문구는 기본 그대로
  },
}
