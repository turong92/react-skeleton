import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, userEvent, within } from 'storybook/test'
import { FlowCard } from './FlowCard'
import { defaultDashboardLabels, koDashboardLabels } from './labels'
import { fakeFlow } from './stories/fakeDashboard'

/** 유입 흐름도 - 왼쪽 출처, 오른쪽 어디까지 갔나(가입만 · 다시 옴까지 · 결제까지). 띠는 강조색 하나의 농도로만, 짚으면 툴팁 · 아래 「표로 보기」에 같은 글자 */
const meta = {
  title: 'Packages/dashboard/FlowCard',
  component: FlowCard,
  args: { flow: fakeFlow(), labels: defaultDashboardLabels, locale: 'en-US' },
} satisfies Meta<typeof FlowCard>
export default meta
type Story = StoryObj<typeof meta>

/** 띠를 짚으면 출발 → 도착 · 수 · 출발 대비 % — 같은 줄이 표에도 있다 */
export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/Counts only people who signed up after/)).toBeVisible()
    const band = canvas.getByRole('img', { name: /^google → Up to Paid/ })
    await userEvent.hover(band)
    band.focus()
    await expect(await canvas.findByRole('tooltip')).toHaveTextContent(
      'google → Up to Paid: 18 (30% of google sign-ups)',
    )
    await expect(canvas.getAllByText('Unknown source').length).toBeGreaterThan(0)
    await userEvent.click(canvas.getByText('Show as a table'))
    const table = canvas.getByRole('table', { name: 'Sign-up sources and how far each went' })
    const row = within(table).getByRole('row', { name: /newsletter Up to Paid 12 100%/ })
    await expect(row).toBeVisible()
  },
}

/** 넓은 화면(1280px) - 띠 그림은 칸 높이에 맞춰 늘어나고 카드 밖으로 넘치지 않는다(아래 카드 · 인쇄를 덮지 않는다) */
export const Wide: Story = {
  parameters: {
    viewport: {
      options: { wide: { name: 'Wide', styles: { width: '1280px', height: '800px' } } },
    },
  },
  globals: { viewport: { value: 'wide', isRotated: false } },
  play: async ({ canvas, canvasElement }) => {
    await expect(window.innerWidth).toBeGreaterThanOrEqual(1200)
    const card = canvas.getByRole('article', { name: defaultDashboardLabels.flow.title })
    const svg = canvasElement.querySelector('figure svg')!.getBoundingClientRect()
    const table = canvas.getByText('Show as a table').getBoundingClientRect()
    await expect(svg.height).toBeGreaterThan(100)
    await expect(svg.bottom).toBeLessThanOrEqual(table.top)
    await expect(svg.bottom).toBeLessThanOrEqual(card.getBoundingClientRect().bottom)
  },
}

/** 출처 하나를 직접 방문(`source:(direct)`)으로 바꾼 흐름 - 띠 합은 그대로 */
const withDirect = () => {
  const flow = fakeFlow()
  const direct = (id: string) => (id === 'source:newsletter' ? 'source:(direct)' : id)
  return {
    ...flow,
    nodes: flow.nodes.map((n) => ({ ...n, id: direct(n.id) })),
    links: flow.links.map((l) => ({ ...l, from: direct(l.from) })),
  }
}

/** 한국어 - 서버 영어 라벨 대신 「출처 모름」 · 「직접 방문」 · 「가입만」 · 「결제까지」 */
export const Korean: Story = {
  args: { flow: withDirect(), labels: koDashboardLabels, locale: 'ko-KR' },
  play: async ({ canvas }) => {
    await expect(canvas.getAllByText('직접 방문').length).toBeGreaterThan(0)
    await expect(canvas.getAllByText('출처 모름').length).toBeGreaterThan(0)
    await expect(canvas.getAllByText('가입만').length).toBeGreaterThan(0)
    const band = canvas.getByRole('img', { name: /^출처 모름 → 다시 옴까지/ })
    band.focus()
    await expect(await canvas.findByRole('tooltip')).toHaveTextContent(
      '출처 모름 → 다시 옴까지 6명 (출처 모름 가입의 21.4%)',
    )
  },
}

/** 「다시 옴」에서 멈춘 사람이 없다 - 노드는 자리만(값 0), 그쪽 띠는 없다 */
export const StepNobodyStoppedAt: Story = {
  args: { flow: fakeFlow('noReturn') },
  play: async ({ canvas }) => {
    await expect(canvas.getAllByText('Up to Came back').length).toBeGreaterThan(0)
    await expect(canvas.queryByRole('img', { name: /Up to Came back/ })).toBeNull()
  },
}

/** 기간이 너무 길다 - 그림 대신 안내 */
export const TooLarge: Story = {
  args: { flow: fakeFlow('TOO_LARGE') },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/too long to draw the flow/)).toBeVisible()
    await expect(canvas.queryByRole('img')).toBeNull()
  },
}

/** 계산 실패 - 다른 카드는 그대로, 이 카드만 안내 */
export const Failed: Story = {
  args: { flow: fakeFlow('ERROR') },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(defaultDashboardLabels.status.error)).toBeVisible()
  },
}
