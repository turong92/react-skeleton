/** 백엔드 `modules/dashboard` 관리 API 응답(kotlin-skeleton docs/dashboard-http-contract.md, 계약 C1). 모두 `dashboard.read` 권한 */

export type DashboardInterval = 'HOUR' | 'DAY' | 'WEEK'
export type DashboardUnit = 'PEOPLE' | 'COUNT' | 'MONEY' | 'PERCENT'
/** `OK` 만 숫자가 있다. `NOT_CONNECTED` 키 없음 · `NO_HISTORY` 지난 기간인데 적재 표 없음 · `ERROR` 외부 호출 실패(화면 전체를 막지 않는다) */
export type DashboardStatus = 'OK' | 'NOT_CONNECTED' | 'NO_HISTORY' | 'ERROR'

export type DashboardFreshness = {
  /** `LIVE` 지금 계산 · `CACHED` 외부에서 가져온 시각이 asOf · `DAILY` 하루 한 번 적재한 시각이 asOf */
  kind: 'LIVE' | 'CACHED' | 'DAILY'
  asOf: string | null
}

/** 돈이 아니면 `currency` 는 null. 돈은 통화의 최소 단위 정수(KRW 0자리 · USD 센트). 매출 0 인 기간도 통화 하나의 0 한 줄(통화를 끝내 모를 때만 빈 목록) */
export type DashboardAmount = { amount: number; currency: string | null }
export type DashboardPoint = { at: string; value: number }
export type DashboardRow = { label: string; values: number[] }

export type DashboardRange = {
  from: string
  to: string
  zone: string
  interval: DashboardInterval
}

export type DashboardMetric = {
  key: string
  label: string
  unit: DashboardUnit
  source: string
  status: DashboardStatus
  freshness: DashboardFreshness | null
  value: DashboardAmount[] | null
  /** `compare=true` 여도 비교할 수 없는 지표(활성 이용자)는 null */
  previousValue: DashboardAmount[] | null
  series: DashboardPoint[] | null
  previousSeries: DashboardPoint[] | null
  link: string | null
  /** 기간 값 = 칸의 합인 타일(하루 목표 × 일수로 셀 수 있다)만 true - 목표를 넣을 수 있다 */
  canSetTarget: boolean
  /** 넣은 목표가 없으면(또는 저장소가 없으면) null */
  target: DashboardTarget | null
  /** 요일 × 시간 히트맵(`GET heatmap/{key}`)을 낼 수 있는 타일 - 시각이 찍힌 사건(가입 · 결제 건수 · 쿠폰 사용)과 CF 방문 · 페이지뷰 */
  hourly: boolean
}

/**
 * `GET heatmap/{metricKey}` - 판 둘은 7 × 24(행 0 = 월요일, 열 = 대시보드 시간대의 시). 칸 평균 = `totals ÷ hours`, `hours` 0 은 빈 칸.
 * `OK` 가 아니면 두 판 모두 0 이고 `freshness` 는 null
 */
export type DashboardHeatmap = {
  metric: string
  zone: string
  status: DashboardStatus
  freshness: DashboardFreshness | null
  totals: number[][]
  hours: number[][]
}

/**
 * 기간 목표 = 하루 목표(`perDay`) × 기간 일수(「오늘」이 든 기간도 하루 전체로 센다). `series` 는 `series` 와 같은 `at` 의 칸마다 목표,
 * 시간 간격이면 null. 돈은 최소 단위이고 `value.currency` 가 목표 통화
 */
export type DashboardTarget = {
  perDay: number
  value: DashboardAmount
  series: DashboardPoint[] | null
}

/** 저장된 목표 한 줄(`GET/PUT targets`) - 모두의 값이라 계정별이 아니다 */
export type DashboardTargetLine = {
  metricKey: string
  perDay: number
  currency: string | null
  updatedBy: string
  updatedAt: string
}

/** `PUT targets/{metricKey}` 본문 - `currency` 는 돈 타일만 */
export type DashboardTargetInput = { perDay: number; currency?: string }

export type DashboardRanking = {
  key: string
  group: string
  label: string
  source: string
  status: DashboardStatus
  freshness: DashboardFreshness | null
  columns: string[]
  rows: DashboardRow[]
}

export type DashboardFunnelStep = {
  key: string
  label: string
  reached: number
  rate: number
}

/** `OK` · `TOO_LARGE`(기간의 묶음이 5만 계정을 넘어 못 센다 - 기간을 줄인다) · `ERROR`(계산 실패) - 둘째부터는 `steps` 가 비어 있다 */
export type DashboardFunnelStatus = 'OK' | 'TOO_LARGE' | 'ERROR'

export type DashboardFunnel = {
  status: DashboardFunnelStatus
  steps: DashboardFunnelStep[]
  /** 퍼널 앞의 기준(예: 방문 수) — 없으면 null */
  reference: { key: string; label: string; value: number; rate: number } | null
}

/** 매출 계단 합계 막대의 한 겹 — `settled`(수수료 앎) · `pending`(수수료를 알려 주는 결제사, 아직 정산 줄 없음) · `unreported.<결제사>`(수수료를 알려 주지 않는 결제사, `label` = 결제사 id) */
export type DashboardWaterfallPart = { key: string; label: string; amount: number }

/** `START`(0 부터) · `DELTA`(앞 막대 끝에서 떠 있는 계단, 음수는 아래로) · `SUBTOTAL`(0 부터, 중간 확인) · `TOTAL`(마지막, 0 부터 — 이것만 `parts`) */
export type DashboardWaterfallStep = {
  key: string
  label: string
  /** 통화의 최소 단위 정수 */
  amount: number
  kind: 'START' | 'DELTA' | 'SUBTOTAL' | 'TOTAL'
  /** 합계 막대의 겹 — 합이 `amount` 와 정확히 같다. 그 밖의 단계는 null */
  parts: DashboardWaterfallPart[] | null
}

/** 통화 하나의 계단 — 통화끼리 더하지 않는다 */
export type DashboardWaterfallCurrency = { currency: string; steps: DashboardWaterfallStep[] }

/** 매출 계단(할인 전 → 순매출 → 정산받을 돈). `ERROR` 면 `currencies` 가 비어 있다. 통화 순서는 타일과 같다(설정 통화 먼저) */
export type DashboardWaterfall = {
  key: string
  label: string
  link: string | null
  status: DashboardStatus
  freshness: DashboardFreshness | null
  currencies: DashboardWaterfallCurrency[]
}

/** 흐름도 노드 — id 는 `source:<값>` · `source:(other)` · `source:(unknown)` · `reached:<묶음 키 또는 퍼널 단계 키>`, label 은 서버 영어 원문 */
export type DashboardFlowNode = { id: string; column: 'source' | 'reached'; label: string }

/** 한 사람 = 띠 하나(가장 멀리 간 단계). 0 띠는 오지 않는다 */
export type DashboardFlowLink = { from: string; to: string; value: number }

/** 유입 흐름도(출처 → 어디까지 갔나). `TOO_LARGE` · `ERROR` 면 nodes · links 가 비어 있다. 노드 값은 0 일 수 있다 */
export type DashboardFlow = {
  status: DashboardFunnelStatus
  columns: string[]
  nodes: DashboardFlowNode[]
  links: DashboardFlowLink[]
}

export type DashboardOverview = {
  range: DashboardRange
  previous: { from: string; to: string } | null
  metrics: DashboardMetric[]
  rankings: DashboardRanking[]
  funnel: DashboardFunnel | null
  /** 매출 계단 — 기여하는 모듈(`payment-jdbc`)이 없으면 null. 옛 서버는 칸이 없다(없음 = null) */
  waterfall?: DashboardWaterfall | null
  /** 유입 흐름도 — 퍼널이 없거나 가입 출처를 안 켰으면 null. 옛 서버는 칸이 없다 */
  flow?: DashboardFlow | null
}

export type DashboardRealtime = {
  status: DashboardStatus
  freshness: DashboardFreshness | null
  activeUsers: number | null
  pages: DashboardRow[]
  countries: DashboardRow[]
}

/** 화면 설정(계정별) — 숨긴 카드 키와 카드 순서 */
export type DashboardLayout = { hidden: string[]; order: string[] }

/** 조회 기간 — 대시보드 시간대의 날짜(`YYYY-MM-DD`, 양 끝 포함) */
export type DateSpan = { from: string; to: string }
