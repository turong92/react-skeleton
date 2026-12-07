import type { AdminInquiry, AdminInquiryPage, AdminInquiryStatus } from './types'

/**
 * 운영 화면이 받는 문의 API. 패키지는 HTTP 모양을 정하지 않는다 - 앱이 자기 서버(또는 DB)에 맞춰 채운다.
 * `basePath` 는 캐시 키의 기준이라 한 어드민이 여러 앱을 보여도 캐시가 섞이지 않는다
 */
export type InquiryAdminApi = {
  basePath: string
  /** `status` 가 없으면 전체. `page` 는 0 부터 */
  list: (query: {
    status?: AdminInquiryStatus
    page: number
    size: number
  }) => Promise<AdminInquiryPage>
  get: (id: number) => Promise<AdminInquiry>
  /** 답을 남기고 처리됨으로 바꾼다. 이미 답이 있으면 409 `INQUIRY.ALREADY_REPLIED` */
  reply: (id: number, body: string) => Promise<AdminInquiry>
  setStatus: (id: number, status: AdminInquiryStatus) => Promise<AdminInquiry>
  /** 답장 이메일 원문 - 서버가 누가 언제 열었는지 기록한다 */
  revealReplyEmail: (id: number) => Promise<string>
}
