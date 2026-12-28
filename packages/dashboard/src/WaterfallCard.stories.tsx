import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, userEvent, waitFor, within } from 'storybook/test'
import { defaultDashboardLabels } from './labels'
import { fakeWaterfall } from './stories/fakeDashboard'
import type { DashboardWaterfallPart, DashboardWaterfallStep } from './types'
import { WaterfallCard } from './WaterfallCard'

/** 매출 계단 - 할인 전 → 할인 → 결제 → 환불 → 순매출 → 수수료 → 정산받을 돈. 정산받을 돈은 겹으로 나뉘고, 모르는 수수료는 빗금 겹으로 따로(추정하지 않는다) */
const meta = {
  title: 'Packages/dashboard/WaterfallCard',
  component: WaterfallCard,
  args: { waterfall: fakeWaterfall('known'), labels: defaultDashboardLabels, locale: 'en-US' },
} satisfies Meta<typeof WaterfallCard>
export default meta
type Story = StoryObj<typeof meta>

/** 수수료를 다 안다 - 정산받을 돈은 「정산 확정」 한 겹뿐 */
export const AllFeesKnown: Story = {
  play: async ({ canvas }) => {
    const steps = canvas.getByRole('list', { name: 'Revenue bridge in KRW' })
    await expect(within(steps).getAllByRole('listitem')).toHaveLength(7)
    await expect(within(steps).getByText('₩140,000')).toBeInTheDocument() // 순매출 = 타일
    await expect(canvas.getByRole('img', { name: /^Settled ₩135,800/ })).toBeInTheDocument()
    await expect(canvas.queryByRole('img', { name: /Fees not known yet/ })).toBeNull()
    await expect(canvas.getByRole('link', { name: 'Payments' })).toHaveAttribute(
      'href',
      '/admin/payments',
    )
  },
}

/** 일부 모름 - 빗금 겹 둘(수수료 아직 모름 · 수수료를 안 알려 주는 결제사). 무늬가 서로 달라 색만으로 가르지 않고, 짚으면 툴팁에 사유 */
export const SomeFeesUnknown: Story = {
  args: { waterfall: fakeWaterfall('partly') },
  play: async ({ canvas, canvasElement }) => {
    const pending = canvas.getByRole('img', { name: /^Fees not known yet ₩50,000/ })
    await userEvent.hover(pending)
    pending.focus()
    await expect(await canvas.findByRole('tooltip')).toHaveTextContent(
      'Fees not known yet ₩50,000 - the provider reports fees, but none for this part so far',
    )
    const provider = canvas.getByRole('img', { name: /^naverpay ₩50,000/ })
    provider.focus()
    await expect(
      await canvas.findByText('naverpay ₩50,000 - this provider does not report fees', {
        selector: '[role="tooltip"]',
      }),
    ).toBeVisible()
    // 겹마다 무늬가 다르다: 확정은 꽉 찬 막대, 정산 전 · 결제사 몫은 서로 다른 빗금
    const fills = [...canvasElement.querySelectorAll('rect[data-part]')].map((rect) => [
      rect.getAttribute('data-part'),
      rect.getAttribute('data-pattern'),
    ])
    await expect(fills).toEqual([
      ['settled', 'solid'],
      ['pending', 'hatch'],
      ['unreported', 'cross'],
    ])
    // 범례에도 같은 사유가 글자로 남는다(터치에는 툴팁이 없다)
    const legend = canvas.getByRole('list', { name: 'To be paid out' })
    await expect(within(legend).getAllByRole('listitem')).toHaveLength(3)
  },
}

/** 음수 겹 - 돌려준 몫이 더 커서 「수수료 아직 모름」 겹이 음수. 0 선 아래로 따로 그린다(위 겹과 겹치지 않는다) */
export const NegativePart: Story = {
  args: { waterfall: fakeWaterfall('negative') },
  play: async ({ canvas, canvasElement }) => {
    const pending = canvas.getByRole('img', { name: /^Fees not known yet -₩20,000/ })
    pending.focus()
    await expect(await canvas.findByRole('tooltip')).toHaveTextContent(
      'Fees not known yet -₩20,000',
    )
    const zero = canvasElement.querySelector('line[data-zero]')!.getBoundingClientRect().y
    const rect = (part: string) =>
      canvasElement.querySelector(`rect[data-part="${part}"]`)!.getBoundingClientRect()
    await expect(rect('settled').bottom).toBeLessThanOrEqual(zero + 1) // 위로
    await expect(rect('pending').top).toBeGreaterThanOrEqual(zero - 1) // 아래로
    await expect(rect('pending').height).toBeGreaterThan(1)
    // 겹이 위아래로 갈리면 막대 끝이 합계가 아니다 - 합계 높이에 가는 표시선
    const mark = canvasElement.querySelector('line[data-total]')!.getBoundingClientRect().y
    await expect(mark).toBeLessThan(zero)
    await expect(mark).toBeGreaterThan(rect('settled').top)
  },
}

/** 글자 노드가 몇 줄로 그려졌나 - 낱말 중간에서 끊기면 2 이상 */
const lines = (element: Element) => {
  const range = document.createRange()
  range.selectNodeContents(element)
  return new Set([...range.getClientRects()].map((r) => Math.round(r.top))).size
}

/** 폰(390px) - 오른쪽 끝 겹의 툴팁도 화면 안에 붙들리고(가로 스크롤 없음), 단계 이름 · 금액은 낱말 중간에서 끊기지 않는다 */
export const NegativePartOnPhone: Story = {
  args: { waterfall: fakeWaterfall('negative') },
  parameters: {
    viewport: {
      options: { phone: { name: 'Phone', styles: { width: '390px', height: '844px' } } },
    },
  },
  globals: { viewport: { value: 'phone', isRotated: false } },
  play: async ({ canvas }) => {
    await expect(window.innerWidth).toBeLessThanOrEqual(390)
    canvas.getByRole('img', { name: /^Fees not known yet -₩20,000/ }).focus()
    const tip = (await canvas.findByRole('tooltip')).getBoundingClientRect()
    await expect(tip.left).toBeGreaterThanOrEqual(0)
    await expect(tip.right).toBeLessThanOrEqual(window.innerWidth)
    const root = document.documentElement
    await expect(root.scrollWidth).toBeLessThanOrEqual(root.clientWidth)
    const steps = canvas.getByRole('list', { name: 'Revenue bridge in KRW' })
    for (const amount of steps.querySelectorAll('b')) await expect(lines(amount)).toBe(1)
    for (const word of ['Discounts', 'Refunds', 'Paid', 'Fees'])
      await expect(lines(within(steps).getByText(word))).toBe(1)
  },
}

/** 두 상자가 포개지나 */
const overlaps = (a: DOMRect, b: DOMRect) =>
  a.left < b.right - 0.5 &&
  b.left < a.right - 0.5 &&
  a.top < b.bottom - 0.5 &&
  b.top < a.bottom - 0.5

/** 카드 폭 560px · 8단계 · 8자리 금액 - 막대 아래 칸이 금액보다 좁으면 「이름 … 금액」 줄 목록으로(금액끼리 포개지지 않는다) */
export const EightStepsInNarrowCard: Story = {
  args: {
    waterfall: (() => {
      const waterfall = fakeWaterfall('known')
      const steps: DashboardWaterfallStep[] = [
        { key: 'gross', label: 'Before discounts', amount: 12345678, kind: 'START', parts: null },
        { key: 'discount', label: 'Discounts', amount: -1234567, kind: 'DELTA', parts: null },
        { key: 'paid', label: 'Paid', amount: 11111111, kind: 'SUBTOTAL', parts: null },
        { key: 'refunds', label: 'Refunds', amount: -1000000, kind: 'DELTA', parts: null },
        { key: 'net', label: 'Net revenue', amount: 10111111, kind: 'SUBTOTAL', parts: null },
        { key: 'fees', label: 'Fees', amount: -1111111, kind: 'DELTA', parts: null },
        { key: 'tax', label: 'Tax', amount: -1000000, kind: 'DELTA', parts: null },
        {
          key: 'payout',
          label: 'To be paid out',
          amount: 8000000,
          kind: 'TOTAL',
          parts: [{ key: 'settled', label: 'Settled', amount: 8000000 }],
        },
      ]
      return { ...waterfall, currencies: [{ currency: 'KRW', steps }] }
    })(),
  },
  decorators: [
    (Story) => (
      <div style={{ width: '560px' }}>
        <Story />
      </div>
    ),
  ],
  play: async ({ canvas }) => {
    const steps = canvas.getByRole('list', { name: 'Revenue bridge in KRW' })
    const amounts = [...steps.querySelectorAll('b')]
    await expect(amounts).toHaveLength(8)
    await expect(within(steps).getByText('₩12,345,678')).toBeInTheDocument()
    // 32rem CSS 규칙이 아니라 실제 측정으로 줄 목록이 됐는지
    await waitFor(() => expect(steps).toHaveAttribute('data-rows', 'true'))
    // 금액 글자 자체의 상자(칸 밖으로 넘친 몫까지)
    const box = (element: Element) => {
      const range = document.createRange()
      range.selectNodeContents(element)
      return range.getBoundingClientRect()
    }
    await waitFor(() => {
      for (const [index, amount] of amounts.entries()) {
        const next = amounts[index + 1]
        if (next) expect(overlaps(box(amount), box(next))).toBe(false)
        expect(box(amount).right).toBeLessThanOrEqual(steps.getBoundingClientRect().right + 0.5)
      }
    })
  },
}

/** 넓은 화면(1280px) - 막대가 가로로 늘어나도 겹 무늬는 범례 견본과 같은 규칙(빗금이 눕지 않는다), 인쇄에도 견본 · 무늬가 남는다.
 * 합계 막대는 맨 오른쪽이라 툴팁은 막대 앞쪽(왼쪽) 옆에 뜨고, 말풍선 위로 마우스를 옮겨도 닫히지 않는다(WCAG 1.4.13) */
export const PatternsMatchLegendWhenWide: Story = {
  args: { waterfall: fakeWaterfall('partly') },
  parameters: {
    viewport: {
      options: { wide: { name: 'Wide', styles: { width: '1280px', height: '800px' } } },
    },
  },
  globals: { viewport: { value: 'wide', isRotated: false } },
  play: async ({ canvas, canvasElement }) => {
    await expect(window.innerWidth).toBeGreaterThanOrEqual(1200)
    const legend = canvas.getByRole('list', { name: 'To be paid out' })
    for (const pattern of ['hatch', 'cross']) {
      const bar = canvasElement.querySelector(`[data-hatch="${pattern}"]`)
      const swatch = legend.querySelector(`[data-hatch="${pattern}"]`)
      await expect(bar).not.toBeNull()
      await expect(swatch).not.toBeNull()
      const image = getComputedStyle(bar!).backgroundImage
      await expect(image).not.toBe('none')
      await expect(image).toBe(getComputedStyle(swatch!).backgroundImage)
      await expect(getComputedStyle(bar!).backgroundSize).toBe(
        getComputedStyle(swatch!).backgroundSize,
      )
    }
    // 인쇄: 범례 견본(꽉 참 포함) · 겹 위 무늬가 배경 생략으로 빈 네모가 되지 않는다
    for (const swatch of legend.querySelectorAll('[data-pattern]'))
      await expect(getComputedStyle(swatch).printColorAdjust).toBe('exact')
    for (const hit of canvasElement.querySelectorAll('[data-hatch]'))
      await expect(getComputedStyle(hit).printColorAdjust).toBe('exact')
    // 툴팁은 합계 막대 앞쪽 옆 - 막대를 덮지 않는다
    const target = canvas.getByRole('img', { name: /^Fees not known yet ₩50,000/ })
    await userEvent.hover(target)
    const tip = await canvas.findByRole('tooltip')
    await expect(tip).toHaveAttribute('data-placement', 'start')
    await expect(tip.getBoundingClientRect().right).toBeLessThanOrEqual(
      target.getBoundingClientRect().left,
    )
    await expect(getComputedStyle(tip).pointerEvents).not.toBe('none')
    // userEvent.hover 는 mouseout 에 relatedTarget 을 안 실어 React 가 「창 밖으로 나감」으로 읽는다 - 진짜 브라우저처럼 실어 보낸다
    target.dispatchEvent(new MouseEvent('mouseout', { bubbles: true, relatedTarget: tip }))
    tip.dispatchEvent(new MouseEvent('mouseover', { bubbles: true, relatedTarget: target }))
    await expect(canvas.getByRole('tooltip')).toBeVisible()
    // 상태 갱신이 늦게 반영돼도 잡히게 잠깐 기다렸다 한 번 더
    await new Promise((resolve) => setTimeout(resolve, 100))
    await expect(canvas.getByRole('tooltip')).toBeVisible()
  },
}

const withPayoutParts = (parts: DashboardWaterfallPart[]) => {
  const waterfall = fakeWaterfall('known')
  const [krw] = waterfall.currencies
  return {
    ...waterfall,
    currencies: [
      {
        ...krw!,
        steps: krw!.steps.map((step) => (step.kind === 'TOTAL' ? { ...step, parts } : step)),
      },
    ],
  }
}

/** 처음 보는 겹 키 - 확정처럼 꽉 찬 막대로 그리지 않고 「모름」 빗금으로 */
export const UnknownPartKey: Story = {
  args: {
    waterfall: withPayoutParts([
      { key: 'settled', label: 'Settled', amount: 100000 },
      { key: 'something.new', label: 'New kind', amount: 35800 },
    ]),
  },
  play: async ({ canvasElement }) => {
    const fills = [...canvasElement.querySelectorAll('rect[data-part]')].map((rect) => [
      rect.getAttribute('data-part'),
      rect.getAttribute('data-pattern'),
    ])
    await expect(fills).toEqual([
      ['settled', 'solid'],
      ['pending', 'hatch'],
    ])
  },
}

/** 겹이 빈 배열 - 합계 막대를 한 덩어리로 그린다(사라지지 않는다), 범례 없음 */
export const EmptyParts: Story = {
  args: { waterfall: withPayoutParts([]) },
  play: async ({ canvas, canvasElement }) => {
    await expect(canvasElement.querySelector('rect[data-kind="TOTAL"]')).not.toBeNull()
    await expect(canvas.queryByRole('list', { name: 'To be paid out' })).toBeNull()
  },
}

/** 통화 둘 - 더하지 않고 탭으로 나눈다(설정 통화 먼저) */
export const TwoCurrencies: Story = {
  args: { waterfall: fakeWaterfall('two') },
  play: async ({ canvas }) => {
    const usd = canvas.getByRole('tab', { name: 'USD' })
    await expect(canvas.getByRole('tab', { name: 'KRW' })).toHaveAttribute('aria-selected', 'true')
    await userEvent.click(usd)
    const panel = canvas.getByRole('tabpanel')
    await expect(within(panel).getByRole('list', { name: 'Revenue bridge in USD' })).toBeVisible()
    await expect(within(panel).getAllByText('$37.50').length).toBeGreaterThan(0)
  },
}

/** 계산 실패 - 막대 대신 안내 */
export const Failed: Story = {
  args: { waterfall: { ...fakeWaterfall('known'), status: 'ERROR', currencies: [] } },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole('list')).toBeNull()
    await expect(canvas.getByRole('article', { name: 'Revenue bridge' })).toBeInTheDocument()
  },
}
