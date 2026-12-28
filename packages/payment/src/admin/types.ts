import type { Order, OrderStatus, Refund, RefundRequestReason, RefundStatus } from '../ledgerTypes'

/*
 * 운영자 경로의 응답 모양 — 백엔드 계약 문서(`docs/payment-http-contract.md` §1.4 · §1.5 · §1.6 · §3)와 컨트롤러 응답(`PaymentResponses.kt`)에 맞춘 것이다
 * (이 패키지 README 「운영자 API」 표).
 */

/**
 * 확인 필요 사유 — 스펙 §5.1(`review_reason`)과 B3 가 더한 `ORDER_MISMATCH`. 모르는 코드가 와도 화면은 중립 글자로 그린다(그래서 `string`).
 * `FULFILMENT_UNRESOLVED`(돈은 받았는데 지급 작업이 끝내 실패) · `REFUND_APPLY_UNRESOLVED`(환불은 됐는데 회수 작업이 끝내 실패)는 「결제사와 맞추기」가 그 작업을 다시 건다.
 * `STALE_CONFIRMING` · `STALE_REFUND` 는 줄에 찍힌 사유가 없을 때 **파생으로 붙는** 사유다(오래 「결제 확인 중」 · 「환불 중」인 채 남은 줄 - 목록 줄뿐 아니라 한 건 상세와 맞추기 응답에도 온다, 계약 7).
 * 지급 · 회수가 안 끝난 채 오래된 주문은 줄에 사유가 없어도 `FULFILMENT_UNRESOLVED` · `REFUND_APPLY_UNRESOLVED` 로 온다. 파생 사유는 「결제사와 맞추기」를 눌러도 풀리지 않을 수 있다
 */
export type ReviewReason =
  | 'AMOUNT_MISMATCH'
  | 'REFUND_MISMATCH'
  | 'MODE_MISMATCH'
  | 'CONFIRM_UNRESOLVED'
  | 'ORDER_MISMATCH'
  | 'FULFILMENT_UNRESOLVED'
  | 'REFUND_APPLY_UNRESOLVED'
  | 'BUYER_COUNTRY_KR'
  | 'SUBSCRIPTION_STALE_CHARGE'
  | 'SUBSCRIPTION_TOKEN_MISSING'
  | 'SUBSCRIPTION_CANCEL_REFUND_UNRESOLVED'
  | 'STALE_CONFIRMING'
  | 'STALE_REFUND'
  /** 쿠폰이 만료로 풀려 다른 주문이 쥔 뒤 첫 주문이 늦게 결제됐다 - 두 주문 모두 그대로이고 늦은 주문에 이 사유가 붙는다. 결제사와 맞춰도 풀리지 않는다 */
  | 'DISCOUNT_CONFLICT'

/**
 * 서버에서 환불을 보낼 수 없는 이유(설정만 보고 서버가 계산한다 - 계약 1.4): `UNSUPPORTED` 그 결제사에 환불·조회 능력이 없다(결제사 관리 화면에서 환불한다) ·
 * `PROVIDER_OFF` 결제사가 지금 꺼져 있다 · `MODE_MISMATCH` 지금 끼운 키의 모드가 주문과 다르다. 막힘이 없으면 `null`. 모르는 값이 와도 화면은 막는다(중립 문구)
 */
export type RefundBlock = 'UNSUPPORTED' | 'PROVIDER_OFF' | 'MODE_MISMATCH'

/** 운영자 주문 응답 — 사용자 응답(`Order`)에 운영자만 보는 칸을 더한다 */
export type AdminOrder = Order & {
  /** 서버에서 환불을 보낼 수 없는 이유 - 있으면 환불 단추를 막고 이유를 옆에 적는다. 구버전 서버는 칸이 없다 */
  refundBlock?: RefundBlock | string | null
  /**
   * 산 계정. 계정이 지워졌고 백엔드가 `skeleton.payment.erasure.account-id=TOMBSTONE` 이면 `deleted:` 로 시작하는 대체 값이다(`isErasedAccountId`) -
   * 기본 `KEEP` 이면 지워진 계정도 원래 id 그대로라 이 칸으로는 가를 수 없다 - 탈퇴 여부는 `accountErasedAt` 이 말한다
   */
  accountId: string | null
  /** 결제사 이름 */
  provider: string
  /** 결제사의 결제 번호(토스 paymentKey). 결제창을 열고 아직 승인 요청 전이면 `null` */
  providerPaymentId: string | null
  /**
   * 계정이 탈퇴한 시각(없으면 `null`). 백엔드가 늘 보낸다(계약 §1.4). 타입의 `?` 는 방어다 - 없으면 `deleted:` 대체 id 로만 가른다.
   * 「탈퇴한 계정」 표시는 이 칸을 먼저 본다(기본 `KEEP` 모드에서도 가를 수 있다)
   */
  accountErasedAt?: string | null
  /** `null` 이 아니면 사람이 봐야 한다. 「결제사와 맞추기」로 풀리면 `null` 이 된다 */
  reviewReason: string | null
  /**
   * 손 마감(결제사 화면에서 본 것을 적는 길)의 문이 열렸다 - 조회 없는 결제사, 또는 창 마감 결제사의 표시된 `PENDING`.
   * 서버가 받아 주는 판정과 같다. 상태 조건은 `orderManualActions` 가 따로 본다. 구버전 서버는 칸이 없다(없으면 닫힌 것으로 본다)
   */
  manualResolution?: boolean
}

/** 운영자 환불 응답 — 사용자 응답(`Refund`)에 운영자 id · 결제사 거절 코드 */
export type AdminRefund = Refund & {
  requestedBy: string | null
  decidedBy: string | null
  /**
   * 줄에 찍히는 이유 코드. 결제사 거절 코드 말고 **우리 코드**도 온다(계약 6.1): `NOT_APPLIED` · `PROVIDER_PENDING` · `RESULT_MISMATCH` ·
   * `ORDER_REFUNDED` · `LATE_RESULT`(닫힌 뒤에 환불됨 응답이 도착했다) · `REFUND_DECLINED`(결제사가 코드 없이 확정 거절)(`SUCCEEDED` 줄에 `RESULT_MISMATCH` 가 남을 수 있다).
   * `PROVIDER_PENDING_EXPIRED` 는 줄에는 안 찍히고 **이력(`providerCode`)에만** 남는다. 화면은 아는 코드를 문장으로, 모르는 코드는 그대로 그린다
   */
  failureCode: string | null
  /** `true` = 운영자가 「구독도 해지」를 끄고 보낸 환불(전액 환불돼도 구독이 그대로다). 구버전 서버는 칸이 없다 */
  keepSubscription?: boolean
  /** 그 주문의 종류 - 구독 결제(`SUBSCRIPTION_INITIAL` · `SUBSCRIPTION_RENEWAL`)면 환불 창이 「구독도 해지」 선택을 보인다. 구버전 서버는 칸이 없다 */
  orderKind?: Order['kind'] | null
  /** 그 주문에 서버에서 환불을 보낼 수 없는 이유 - `AdminOrder.refundBlock` 과 같다. 구버전 서버는 칸이 없다 */
  refundBlock?: RefundBlock | string | null
  /**
   * 이 `PENDING` 줄을 손으로 닫을 수 있는 가장 이른 때(ISO, 보낸 때 + 백엔드 `refund.settle-delay`). 그 전에는 서버가 409.
   * 조회되는 결제사 · 열린 줄이 아니면 `null`. 구버전 서버는 칸이 없다(없으면 닫을 수 없는 것으로 본다)
   */
  manualResolvableAt?: string | null
}

/** 이력(`payment_events`) 한 줄 — 「이 결제가 왜 이 상태인가」 */
export type PaymentEvent = {
  /** 그 주문 이력 안의 순번(1 부터, 오래된 것부터). **다른 주문의 `id` 와 겹친다** - 전역 키로 쓰지 않는다(목록 키는 주문 id 와 같이) */
  id: number
  refundId: string | null
  /** `ORDER_CREATED` · `CONFIRM_SUCCEEDED` · `REFUND_SENT` … — 모르는 종류는 중립 글자 */
  type: string
  fromStatus: string | null
  toStatus: string | null
  actor: 'USER' | 'OPERATOR' | 'SYSTEM' | 'PROVIDER'
  /** 행위자가 사람이면 그 계정 · 운영자 id, 시스템 · 결제사면 `null`. 화면에 그리지 않는다(계정 id 를 이력마다 늘어놓지 않는다 - 한 건 화면의 「계정」 한 곳에서 본다) */
  actorId: string | null
  providerCode: string | null
  providerTraceId: string | null
  traceId: string | null
  createdAt: string
}

/** `GET /orders/{id}` — 한 건 + 환불 + 이력 */
export type AdminOrderDetail = {
  order: AdminOrder
  refunds: AdminRefund[]
  events: PaymentEvent[]
}

export type AdminOrderListParams = {
  status?: OrderStatus
  /** `EXEMPT` 면 결제 면제 주문만 */
  settlement?: 'EXEMPT'
  accountId?: string
  /** 결제 번호 또는 결제사 결제 번호의 정확한 값 */
  q?: string
  /** `true` 면 확인 필요만 - 탈퇴한 계정의 결제도 보인다 */
  review?: boolean
  /**
   * `true` 면 탈퇴한 계정의 결제도 - 서버는 이것들을 기본으로 숨긴다(계약 3.1). 결제 번호로 정확히 찾을 때(`q`)와 `review` 에서는 이 값과 상관없이 보인다.
   * 거짓이면 보내지 않는다
   */
  includeErased?: boolean
  cursor?: string
  size?: number
}

export type AdminRefundListParams = {
  status?: RefundStatus
  cursor?: string
  size?: number
}

/** 운영자가 직접 하는 환불의 사유 — 본인이 고르는 셋 + 운영자 판단(`OPERATOR`) */
export type OperatorRefundReason = RefundRequestReason | 'OPERATOR'

/**
 * 금액을 비우면 남은 전액. 이 패키지의 화면은 늘 금액을 적어 보낸다(창이 보인 금액 = 보낸 금액).
 * `endSubscription: false` = 구독 결제를 전액 환불해도 구독을 끝내지 않는다(생략 = `true` = 끝낸다) - 구독 결제 환불 창에서 체크를 끈 때만 싣는다
 */
export type OperatorRefundInput = {
  reasonCode: OperatorRefundReason
  amount?: number
  endSubscription?: boolean
  /**
   * 화면에 보인 환불 가능액(이 환불 전 = 결제액 − 환불된 금액, 최소 단위). 주면 서버가 장부와 다를 때 결제사를 부르지 않고
   * 409 `PAYMENT.REFUND_STALE_VIEW` - 다른 운영자가 먼저 환불한 화면으로 또 보내지 않게 한다
   */
  expectedRefundable?: number
}

/**
 * 조회 없는 결제사의 손 마감 - 결제사 화면에서 직접 본 결과를 적는다(서버는 결제사를 부르지 않는다).
 * 본문의 `confirmedAtProvider: true` 는 호출이 붙인다
 */
export type ResolvePaidInput = {
  /** 결제사 화면에서 본 결제 금액(최소 단위). 주문 금액과 다르면 409 `PAYMENT.MANUAL_AMOUNT_MISMATCH` */
  paidAmount: number
  /** 결제사의 결제 번호. 장부에 결제 키가 없으면 필수(없으면 400) */
  providerPaymentId?: string
}

/** 결과를 모르는 환불 줄(`PENDING`)을 결제사 화면에서 본 대로 닫는다. `succeeded: true` 면 `providerRefundId` 필수 */
export type ResolveRefundInput = {
  succeeded: boolean
  providerRefundId?: string
}

/** 결제사 화면에서 직접 한 환불을 장부에 적는다(`origin: PROVIDER` 줄) */
export type RecordRefundInput = {
  reasonCode: OperatorRefundReason
  amount: number
  providerRefundId: string
}

/** 손 마감의 종류 - 주문에 붙는 넷과 결과를 모르는 환불 줄(`PENDING`)에 붙는 둘 */
export type ManualOrderAction = 'paid' | 'unpaid' | 'clearReview' | 'record'
export type ManualRefundAction = 'refundLanded' | 'refundNotApplied'
export type ManualAction =
  | { kind: ManualOrderAction }
  | { kind: ManualRefundAction; refundId: string }

/** 손 마감 한 번(`useManualResolve` 의 변수) - 확인 창이 채워 넘긴다 */
export type ManualResolveInput = { orderId: string } & (
  | ({ kind: 'paid' } & ResolvePaidInput)
  | { kind: 'unpaid' }
  | { kind: 'clearReview' }
  | ({ kind: 'record' } & RecordRefundInput)
  | { kind: 'refundLanded'; refundId: string; providerRefundId: string }
  | { kind: 'refundNotApplied'; refundId: string }
)

/** 수신함 줄의 상태 — 계약 3 「수신함」 */
export type WebhookEventStatus = 'RECEIVED' | 'PROCESSED' | 'IGNORED' | 'FAILED' | 'DEAD'

/** 웹훅 수신함 한 줄 — 받은 사실과 처리 결과. 본문은 없다 */
export type WebhookEvent = {
  id: number
  provider: string
  /** 결제사의 이벤트 이름(토스: `PAYMENT_STATUS_CHANGED`) */
  eventType: string
  resourceType: string
  /**
   * **우리 주문의 결제 키**(`providerPaymentId`, 토스 `paymentKey`) - 결제사의 자원 번호가 아니다. 결제 키가 아직 없는 주문(결제창만 열고 승인 전)은 `order:<주문 id>` 모양이다 -
   * 화면은 이 모양을 코드로 보이지 않고 「결제사 결제 번호 없음」으로 푼다(`isOrderResourceId`)
   */
  resourceId: string
  orderId: string | null
  status: WebhookEventStatus
  /** 같은 이벤트가 도착한 횟수 */
  deliveries: number
  /** 우리 쪽 이유 코드(`MODE_MISMATCH` · `LOOKUP_UNAVAILABLE` …) — 문장이 아니다 */
  lastError: string | null
  receivedAt: string
  processedAt: string | null
}

export type WebhookEventListParams = {
  status?: WebhookEventStatus
  cursor?: string
  size?: number
}
