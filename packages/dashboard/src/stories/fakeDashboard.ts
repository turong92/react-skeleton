import type { DashboardApi } from '../api'
import { ApiRequestError } from '@skeleton/api-client'
import type {
  DashboardAmount,
  DashboardHeatmap,
  DashboardLayout,
  DashboardMetric,
  DashboardOverview,
  DashboardPoint,
  DashboardRanking,
  DashboardStatus,
  DashboardFlow,
  DashboardWaterfall,
  DashboardWaterfallCurrency,
  DashboardWaterfallPart,
  DashboardWaterfallStep,
  DashboardTargetInput,
} from '../types'

/** 스토리 · 시험용 가짜 대시보드 API - 메모리 안의 숫자(7일, 서울 시간대, 일 단위) */

const DAYS = [
  '2026-10-19',
  '2026-10-20',
  '2026-10-21',
  '2026-10-22',
  '2026-10-23',
  '2026-10-24',
  '2026-10-25',
]
const at = (day: string) => `${day}T15:00:00Z` // 서울 자정 = 전날 15:00Z

const series = (base: number, wave: number): DashboardPoint[] =>
  DAYS.map((day, i) => ({
    at: at(day),
    value: Math.round(base + wave * Math.sin(i * 1.3) + i * (base / 20)),
  }))

const money = (amount: number, currency: string): DashboardAmount => ({ amount, currency })
const count = (amount: number): DashboardAmount => ({ amount, currency: null })

const ASOF = '2026-10-26T04:30:00Z'

export type FakeDashboardOptions = {
  /** false 면 Cloudflare · GA 출처는 `NOT_CONNECTED`(키 없이 띄운 모습) */
  connected?: boolean
  /** 개요 호출을 이 시간(ms) 뒤에 답한다(로딩 모습) */
  delayMs?: number
  /** `unavailable` 이면 화면 설정 저장소가 없다(404 `DASHBOARD.LAYOUT_UNAVAILABLE`) - 기본은 메모리 안 서버 저장 */
  layout?: 'server' | 'unavailable' | 'rejects'
  /** 퍼널의 상태(기본 `OK`, 아니면 단계가 비어 온다) */
  funnelStatus?: 'OK' | 'TOO_LARGE' | 'ERROR'
  /** false 면 실시간 경로가 없다(404), `not-connected` 면 200 인데 `NOT_CONNECTED`(GA 키 없음) */
  realtime?: boolean | 'not-connected'
  /** true 면 개요 호출이 실패한다 */
  failing?: boolean
  /** true 면 개요에 매출 계단이 있다(`fakeWaterfall('partly')`) */
  waterfall?: boolean
  /** true 면 개요에 유입 흐름도가 있다(`fakeFlow()`) */
  flow?: boolean
  /** 처음부터 들어 있는 목표(기본 없음) */
  targets?: FakeTargets
  /** `unavailable` 이면 목표 저장소가 없다(404), `rejects` 면 저장이 400 `DASHBOARD.TARGET_INVALID` */
  targetStore?: 'server' | 'unavailable' | 'rejects'
  /** true 면 매출 타일이 `value: []`(설정 통화 없음 · 결제 0건 · 목표 없음 - 서버도 통화를 모른다) */
  noRevenue?: boolean
  /** 히트맵 판의 상태(기본 `OK`, 아니면 0 판) */
  heatmapStatus?: DashboardStatus
}

const bridge = (
  currency: string,
  [gross, discount, refunds, fees]: number[],
  parts: DashboardWaterfallPart[],
): DashboardWaterfallCurrency => {
  const paid = gross + discount
  const net = paid + refunds
  const steps: DashboardWaterfallStep[] = [
    { key: 'gross', label: 'Before discounts', amount: gross, kind: 'START', parts: null },
    { key: 'discount', label: 'Discounts', amount: discount, kind: 'DELTA', parts: null },
    { key: 'paid', label: 'Paid', amount: paid, kind: 'SUBTOTAL', parts: null },
    { key: 'refunds', label: 'Refunds', amount: refunds, kind: 'DELTA', parts: null },
    { key: 'net', label: 'Net revenue', amount: net, kind: 'SUBTOTAL', parts: null },
    { key: 'fees', label: 'Fees', amount: fees, kind: 'DELTA', parts: null },
    { key: 'payout', label: 'To be paid out', amount: net + fees, kind: 'TOTAL', parts },
  ]
  return { currency, steps }
}

/**
 * 매출 계단 - `known` 수수료를 다 앎 · `partly` 일부 모름(수수료 아직 모름 · 수수료를 안 알려 주는 결제사) · `two` 통화 둘 ·
 * `negative` 수수료 아직 모름 겹이 음수(지난 기간 결제를 이번에 돌려줬는데 수수료 취소 내역이 아직 없음)
 */
export function fakeWaterfall(
  kind: 'known' | 'partly' | 'two' | 'negative' = 'partly',
): DashboardWaterfall {
  const krw =
    kind === 'known'
      ? bridge(
          'KRW',
          [180000, -30000, -10000, -4200],
          [{ key: 'settled', label: 'Settled', amount: 135800 }],
        )
      : kind === 'negative'
        ? bridge(
            'KRW',
            [180000, -30000, -10000, -1320],
            [
              { key: 'settled', label: 'Settled', amount: 158680 },
              { key: 'pending', label: 'Fees not known yet', amount: -20000 },
            ],
          )
        : bridge(
            'KRW',
            [180000, -30000, -10000, -1320],
            [
              { key: 'settled', label: 'Settled', amount: 38680 },
              { key: 'pending', label: 'Fees not known yet', amount: 50000 },
              { key: 'unreported.naverpay', label: 'naverpay', amount: 50000 },
            ],
          )
  const usd = bridge(
    'USD',
    [5000, 0, -1000, -250],
    [{ key: 'settled', label: 'Settled', amount: 3750 }],
  )
  return {
    key: 'payment.revenue-bridge',
    label: 'Revenue bridge',
    link: '/admin/payments',
    status: 'OK',
    freshness: { kind: 'LIVE', asOf: ASOF },
    currencies: kind === 'two' ? [krw, usd] : [krw],
  }
}

/** 히트맵을 내는(`hourly`) 타일 → 한 시간 평균의 크기 */
const HEAT_BASE: Record<string, number> = {
  'cloudflare.visits': 70,
  'cloudflare.pageviews': 180,
  'account.signed-up': 1,
  'payment.paid-count': 0.6,
}

/** 서버처럼 기간의 날마다 그 요일 행에 시간 칸 하나씩 - 낮 · 저녁에 많고 주말엔 적다 */
export function fakeHeatmap(
  key: string,
  span: { from: string; to: string },
  status: DashboardStatus = 'OK',
): DashboardHeatmap {
  const zeros = () => Array.from({ length: 7 }, () => Array<number>(24).fill(0))
  const totals = zeros()
  const hours = zeros()
  if (status === 'OK') {
    const [fy, fm, fd] = span.from.split('-').map(Number)
    const [ty, tm, td] = span.to.split('-').map(Number)
    const base = HEAT_BASE[key] ?? 1
    for (let t = Date.UTC(fy, fm - 1, fd); t <= Date.UTC(ty, tm - 1, td); t += 86_400_000) {
      const d = (new Date(t).getUTCDay() + 6) % 7 // 월요일 = 0
      for (let h = 0; h < 24; h++) {
        const shape = Math.max(0, Math.sin(((h - 6) / 24) * 2 * Math.PI)) + (h === 21 ? 0.6 : 0)
        totals[d][h] += Math.round(base * shape * (d >= 5 ? 0.6 : 1) * 10) / 10
        hours[d][h] += 1
      }
    }
  }
  return {
    metric: key,
    zone: 'Asia/Seoul',
    status,
    freshness: status === 'OK' ? { kind: 'LIVE', asOf: ASOF } : null,
    totals,
    hours,
  }
}

function metric(
  over: Partial<DashboardMetric> & Pick<DashboardMetric, 'key' | 'label' | 'unit' | 'source'>,
): DashboardMetric {
  return {
    status: 'OK',
    freshness: { kind: 'LIVE', asOf: ASOF },
    value: [count(0)],
    previousValue: null,
    series: null,
    previousSeries: null,
    link: null,
    // 칸 합 = 기간 값인 타일만 목표를 넣는다(서버 `additive`) - 서로 다른 사람 수(활성 이용자)는 아니다
    canSetTarget: over.key !== 'auth-session.active',
    hourly: over.key in HEAT_BASE,
    target: null,
    ...over,
  }
}

/** 저장된 하루 목표 - 지표 키 → 값(돈은 최소 단위 + 통화) */
export type FakeTargets = Record<string, { perDay: number; currency: string | null }>

/** 서버처럼 기간 목표 = 하루 × 7일, 칸 목표 = 하루. 돈은 첫 통화가 목표 통화일 때만 */
function withTarget(m: DashboardMetric, targets: FakeTargets): DashboardMetric {
  const stored = targets[m.key]
  if (!stored || !m.canSetTarget) return m
  if (m.unit === 'MONEY' && m.value?.[0]?.currency !== stored.currency) return m
  return {
    ...m,
    target: {
      perDay: stored.perDay,
      value: { amount: stored.perDay * DAYS.length, currency: stored.currency },
      series: DAYS.map((day) => ({ at: at(day), value: stored.perDay })),
    },
  }
}

function ranking(
  key: string,
  group: string,
  label: string,
  source: string,
  columns: string[],
  rows: [string, ...number[]][],
  status: DashboardStatus,
): DashboardRanking {
  const ok = status === 'OK'
  return {
    key,
    group,
    label,
    source,
    status,
    freshness: ok ? { kind: source === 'app' ? 'LIVE' : 'DAILY', asOf: ASOF } : null,
    columns,
    rows: ok ? rows.map(([name, ...values]) => ({ label: name, values })) : [],
  }
}

/**
 * 유입 흐름도 - 출처 셋 + 출처 모름 → 가입만 · 다시 옴까지 · 결제까지. 띠 합 = 가입 묶음 128명(퍼널과 같다).
 * `noReturn` 은 「다시 옴」에서 멈춘 사람이 없다(노드 값 0), `TOO_LARGE` · `ERROR` 면 nodes · links 가 비어 온다.
 */
export function fakeFlow(kind: 'ok' | 'noReturn' | 'TOO_LARGE' | 'ERROR' = 'ok'): DashboardFlow {
  if (kind === 'TOO_LARGE' || kind === 'ERROR')
    return { status: kind, columns: ['source', 'reached'], nodes: [], links: [] }
  const signed = 'reached:account.signed-up'
  const back = 'reached:auth-session.active'
  const paid = 'reached:payment.paid'
  const links = [
    { from: 'source:google', to: signed, value: 30 },
    { from: 'source:google', to: back, value: 12 },
    { from: 'source:google', to: paid, value: 18 },
    { from: 'source:naver', to: signed, value: 20 },
    { from: 'source:naver', to: back, value: 8 },
    { from: 'source:newsletter', to: paid, value: 12 },
    { from: 'source:(unknown)', to: signed, value: 22 },
    { from: 'source:(unknown)', to: back, value: 6 },
  ]
  return {
    status: 'OK',
    columns: ['source', 'reached'],
    nodes: [
      { id: 'source:google', column: 'source', label: 'google' },
      { id: 'source:naver', column: 'source', label: 'naver' },
      { id: 'source:newsletter', column: 'source', label: 'newsletter' },
      { id: 'source:(unknown)', column: 'source', label: 'Unknown source' },
      { id: signed, column: 'reached', label: 'Signed up' },
      { id: back, column: 'reached', label: 'Came back' },
      { id: paid, column: 'reached', label: 'Paid' },
    ],
    links: kind === 'noReturn' ? links.filter((l) => l.to !== back) : links,
  }
}

export function fakeOverview({
  connected = true,
  funnelStatus = 'OK',
  waterfall = false,
  flow = false,
  targets = {},
  noRevenue = false,
}: Pick<
  FakeDashboardOptions,
  'connected' | 'funnelStatus' | 'waterfall' | 'flow' | 'targets' | 'noRevenue'
> = {}): DashboardOverview {
  const external: DashboardStatus = connected ? 'OK' : 'NOT_CONNECTED'
  const daily = connected ? { kind: 'DAILY' as const, asOf: ASOF } : null
  const metrics: DashboardMetric[] = [
    metric({
      key: 'cloudflare.visits',
      label: 'Visits',
      unit: 'PEOPLE',
      source: 'cloudflare',
      status: external,
      freshness: daily,
      value: connected ? [count(12480)] : null,
      previousValue: connected ? [count(11750)] : null,
      series: connected ? series(1700, 300) : null,
      previousSeries: connected ? series(1600, 250) : null,
    }),
    metric({
      key: 'cloudflare.pageviews',
      label: 'Pageviews',
      unit: 'COUNT',
      source: 'cloudflare',
      status: external,
      freshness: daily,
      value: connected ? [count(31200)] : null,
      previousValue: connected ? [count(30900)] : null,
      series: connected ? series(4400, 600) : null,
      previousSeries: connected ? series(4300, 500) : null,
    }),
    metric({
      key: 'account.signed-up',
      label: 'Signed up',
      unit: 'PEOPLE',
      source: 'db',
      value: [count(128)],
      previousValue: [count(114)],
      series: series(18, 6),
      previousSeries: series(16, 5),
    }),
    metric({
      key: 'auth-session.active',
      label: 'Active users',
      unit: 'PEOPLE',
      source: 'db',
      value: [count(912)],
      previousValue: null,
      series: series(130, 20),
      previousSeries: null,
    }),
    metric({
      key: 'payment.net-revenue',
      label: 'Net revenue',
      unit: 'MONEY',
      source: 'db',
      value: [money(4_610_000, 'KRW'), money(99_000, 'USD')],
      previousValue: [money(4_240_000, 'KRW'), money(120_000, 'USD')],
      series: series(658_000, 120_000),
      previousSeries: series(600_000, 100_000),
      link: '/admin/payments',
    }),
    metric({
      key: 'payment.paid-count',
      label: 'Paid orders',
      unit: 'COUNT',
      source: 'db',
      value: [count(87)],
      previousValue: [count(91)],
      series: series(12, 4),
      previousSeries: series(13, 4),
      link: '/admin/payments',
    }),
  ]
  const rankings: DashboardRanking[] = [
    ranking(
      'cloudflare.referrers',
      'traffic',
      'Sources',
      'cloudflare',
      ['Source', 'Visits'],
      [
        ['google.com', 2140],
        ['direct', 1820],
        ['instagram.com', 960],
        ['t.co', 540],
        ['naver.com', 412],
      ],
      external,
    ),
    ranking(
      'ga.channels',
      'traffic',
      'Channels',
      'ga',
      ['Channel', 'Sessions', 'Conversions'],
      [
        ['Organic Search', 4210, 102],
        ['Direct', 2980, 64],
        ['Social', 2230, 71],
      ],
      'NOT_CONNECTED',
    ),
    ranking(
      'ga.returning',
      'traffic',
      'Returning',
      'ga',
      ['Users'],
      [
        ['New', 380],
        ['Returning', 120],
      ],
      'OK',
    ),
    ranking(
      'cloudflare.paths',
      'pages',
      'Top pages',
      'cloudflare',
      ['Page', 'Views'],
      [
        ['/s/sample-birthday', 3210],
        ['/', 2880],
        ['/templates', 1640],
      ],
      external,
    ),
    ranking(
      'ga.page-transitions',
      'pages',
      'Page transitions',
      'ga',
      ['Transition', 'Count'],
      [['/ → /templates', 1420]],
      'NOT_CONNECTED',
    ),
    ranking(
      'cloudflare.countries',
      'geo',
      'Countries',
      'cloudflare',
      ['Country', 'Visits'],
      [
        ['KR', 8120],
        ['US', 1240],
        ['JP', 980],
        ['XX', 12],
      ],
      external,
    ),
    ranking(
      'cloudflare.devices',
      'geo',
      'Devices',
      'cloudflare',
      ['Device', 'Visits'],
      [
        ['Mobile', 7240],
        ['Desktop', 4580],
        ['Tablet', 660],
      ],
      external,
    ),
    ranking(
      'app.templates',
      'app',
      'Templates used',
      'app',
      ['Template', 'Uses'],
      [
        ['Birthday board', 412],
        ['Debut anniversary', 305],
      ],
      'OK',
    ),
  ]
  return {
    range: { from: '2026-10-20', to: '2026-10-26', zone: 'Asia/Seoul', interval: 'DAY' },
    previous: { from: '2026-10-13', to: '2026-10-19' },
    metrics: metrics
      .map((m) =>
        noRevenue && m.key === 'payment.net-revenue'
          ? { ...m, value: [], previousValue: [], series: [], previousSeries: [] }
          : m,
      )
      .map((m) => withTarget(m, targets)),
    rankings,
    funnel: {
      status: funnelStatus,
      steps:
        funnelStatus !== 'OK'
          ? []
          : [
              { key: 'account.signed-up', label: 'Signed up', reached: 128, rate: 1 },
              { key: 'app.activated', label: 'Activated', reached: 96, rate: 0.75 },
              { key: 'payment.paid', label: 'Paid', reached: 41, rate: 0.43 },
            ],
      reference: connected
        ? { key: 'cloudflare.visits', label: 'Visits', value: 12480, rate: 0.01 }
        : null,
    },
    waterfall: waterfall ? fakeWaterfall() : null,
    flow: flow ? fakeFlow() : null,
  }
}

const apiError = (code: string, status: number) =>
  new ApiRequestError(
    { code, title: code, status, timestamp: '2026-10-26T00:00:00Z' },
    'trace',
    'span',
    '00-trace-span-01',
  )

const layoutUnavailable = () =>
  new ApiRequestError(
    {
      code: 'DASHBOARD.LAYOUT_UNAVAILABLE',
      title: 'Layout unavailable',
      status: 404,
      timestamp: '2026-10-26T00:00:00Z',
    },
    'trace',
    'span',
    '00-trace-span-01',
  )

const notFound = () => new Error('404 fake: this endpoint is not open')

/** 호출 기록을 같이 돌려준다(`calls.overview` …) */
export function createFakeDashboardApi(options: FakeDashboardOptions = {}) {
  const calls = {
    overview: [] as { from: string | null; to: string | null; compare: boolean }[],
    ranking: [] as string[],
    layoutSaved: [] as DashboardLayout[],
    targetSaved: [] as ({ metricKey: string } & DashboardTargetInput)[],
    targetDeleted: [] as string[],
    heatmap: [] as string[],
  }
  let layout: DashboardLayout = { hidden: [], order: [] }
  let targets: FakeTargets = options.targets ?? {}
  const line = (metricKey: string, perDay: number, currency: string | null) => ({
    metricKey,
    perDay,
    currency,
    updatedBy: 'acc_1',
    updatedAt: ASOF,
  })
  const wait = () => new Promise<void>((resolve) => setTimeout(resolve, options.delayMs ?? 0))
  const api: DashboardApi = {
    overview: async (span, compare) => {
      calls.overview.push({ from: span?.from ?? null, to: span?.to ?? null, compare })
      await wait()
      if (options.failing) throw notFound()
      const overview = fakeOverview({ ...options, targets })
      return compare
        ? overview
        : {
            ...overview,
            previous: null,
            metrics: overview.metrics.map((m) => ({
              ...m,
              previousValue: null,
              previousSeries: null,
            })),
          }
    },
    ranking: async (key) => {
      calls.ranking.push(key)
      const found = fakeOverview(options).rankings.find((r) => r.key === key)
      if (!found) throw notFound()
      const extra = Array.from({ length: 20 }, (_, i): [string, ...number[]] => [
        `item-${i + 1}`,
        100 - i,
      ])
      return {
        ...found,
        rows: [
          ...found.rows,
          ...(found.status === 'OK' ? extra.map(([label, ...values]) => ({ label, values })) : []),
        ],
      }
    },
    heatmap: async (key, span) => {
      calls.heatmap.push(key)
      await wait()
      if (!(key in HEAT_BASE)) throw apiError('DASHBOARD.HEATMAP_NOT_FOUND', 404)
      return fakeHeatmap(key, span, options.heatmapStatus)
    },
    realtime: async () => {
      if (options.realtime === false) throw notFound()
      if (options.realtime === 'not-connected') {
        return {
          status: 'NOT_CONNECTED' as const,
          freshness: null,
          activeUsers: null,
          pages: [],
          countries: [],
        }
      }
      return {
        status: 'OK' as const,
        freshness: { kind: 'CACHED' as const, asOf: ASOF },
        activeUsers: 7,
        pages: [
          { label: '/s/sample-birthday', values: [4] },
          { label: '/', values: [3] },
        ],
        countries: [
          { label: 'South Korea', values: [5] },
          { label: 'Japan', values: [2] },
        ],
      }
    },
    layout: async () => {
      if (options.layout === 'unavailable') throw layoutUnavailable()
      return layout
    },
    saveLayout: async (next) => {
      if (options.layout === 'unavailable') throw layoutUnavailable()
      if (options.layout === 'rejects') throw notFound() // 저장 실패(서버 오류)
      calls.layoutSaved.push(next)
      layout = next
      return layout
    },
    targets: async () => {
      if (options.targetStore === 'unavailable')
        throw apiError('DASHBOARD.TARGETS_UNAVAILABLE', 404)
      return Object.entries(targets).map(([metricKey, t]) => line(metricKey, t.perDay, t.currency))
    },
    saveTarget: async (metricKey, input) => {
      calls.targetSaved.push({ metricKey, ...input })
      if (options.targetStore === 'unavailable')
        throw apiError('DASHBOARD.TARGETS_UNAVAILABLE', 404)
      if (options.targetStore === 'rejects') throw apiError('DASHBOARD.TARGET_INVALID', 400)
      targets = {
        ...targets,
        [metricKey]: { perDay: input.perDay, currency: input.currency ?? null },
      }
      return line(metricKey, input.perDay, input.currency ?? null)
    },
    deleteTarget: async (metricKey) => {
      calls.targetDeleted.push(metricKey)
      if (options.targetStore === 'unavailable')
        throw apiError('DASHBOARD.TARGETS_UNAVAILABLE', 404)
      targets = Object.fromEntries(Object.entries(targets).filter(([key]) => key !== metricKey))
    },
  }
  return { api, calls }
}
