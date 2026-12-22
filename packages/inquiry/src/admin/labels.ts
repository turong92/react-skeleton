import type { InquiryKind } from '../types'
import type { AdminInquiryStatus } from './types'

/** 운영 화면의 모든 문구 - 기본 영어(`labels.en.ts`), 한국어는 `koInquiryAdminLabels`. 일부만 넘기면 나머지는 기본값 */
export type InquiryAdminLabels = {
  loading: string
  loadFailed: string
  retry: string
  errors: {
    /** 답이 이미 달림(409) */
    alreadyReplied: string
    /** 답 길이가 1~2000 밖(400) */
    invalid: string
    notFound: string
    forbidden: string
    /** 목록 조회의 404 - 서버에서 이 도구가 꺼져 있음 */
    notEnabled: string
    generic: string
  }
  kind: Record<InquiryKind, string>
  status: Record<AdminInquiryStatus, string>
  list: {
    caption: string
    empty: string
    filter: string
    allStatuses: string
    columns: {
      created: string
      kind: string
      body: string
      email: string
      status: string
      open: string
    }
    open: string
    openTitle: (id: number) => string
    pagination: { label: string; previous: string; next: string; page: (n: number) => string }
  }
  detail: {
    /** 상세의 속성 칸 이름 */
    facts: string
    kind: string
    status: string
    created: string
    handled: string
    language: string
    context: string
    account: string
    signedIn: string
    guest: string
    body: string
    email: string
    revealEmail: string
    revealing: string
    noEmail: string
    markDone: string
    markNew: string
    reply: {
      heading: string
      label: string
      send: string
      sentAt: (when: string) => string
      /** 보내기 전 확인 창 - 되돌릴 수 없다는 것을 말한다 */
      confirm: { title: string; description: string; confirm: string; cancel: string }
    }
  }
}
