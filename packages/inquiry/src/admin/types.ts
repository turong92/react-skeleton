import type { InquiryKind } from '../types'

/** 운영 화면이 다루는 문의 상태 - 처리 전 · 처리됨 */
export const ADMIN_INQUIRY_STATUSES = ['NEW', 'DONE'] as const
export type AdminInquiryStatus = (typeof ADMIN_INQUIRY_STATUSES)[number]

/**
 * 운영 화면에 보이는 문의 한 건. 답장 이메일은 가린 꼴(`ha***@example.com`)만 들어 있고 원문은
 * `InquiryAdminApi.revealReplyEmail` 로만 얻는다 - 서버는 그 호출을 열람 기록으로 남긴다
 */
export type AdminInquiry = {
  id: number
  kind: InquiryKind
  body: string
  replyEmailMasked: string | null
  signedIn: boolean
  context: string | null
  lang: string
  status: AdminInquiryStatus
  createdAt: string
  handledAt: string | null
  /** 문의당 답은 하나(서버가 두 번째 답을 409 로 막는다) */
  reply: { body: string; at: string } | null
}

export type AdminInquiryPage = { items: AdminInquiry[]; total: number; page: number; size: number }
