import { ApiRequestError, ErrorCodes } from '@skeleton/api-client'
import type { InquiryAdminApi } from '../adminApi'
import type { AdminInquiry } from '../types'

const at = '2026-12-03T09:00:00Z'

const seed = (): AdminInquiry[] => [
  {
    id: 3,
    kind: 'BUG',
    body: '저장 단추를 눌러도 아무 일도 일어나지 않아요. 폰에서만 그래요.',
    replyEmailMasked: 'ha***@example.com',
    signedIn: true,
    context: 'screen:profile',
    lang: 'ko',
    status: 'NEW',
    createdAt: at,
    handledAt: null,
    reply: null,
  },
  {
    id: 2,
    kind: 'QUESTION',
    body: 'Can I export my data as a file?',
    replyEmailMasked: null,
    signedIn: false,
    context: null,
    lang: 'en',
    status: 'NEW',
    createdAt: at,
    handledAt: null,
    reply: null,
  },
  {
    id: 1,
    kind: 'FEATURE',
    body: '다크 모드가 있으면 좋겠어요.',
    replyEmailMasked: 'mi***@example.com',
    signedIn: true,
    context: 'screen:settings',
    lang: 'ko',
    status: 'DONE',
    createdAt: at,
    handledAt: at,
    reply: { body: '다음 업데이트에 넣을게요. 알려 주셔서 고마워요.', at },
  },
]

const problem = (status: number, code: string) =>
  new ApiRequestError({ code, status, title: 'error', timestamp: at }, 't', 's', 'p')

/** 스토리용 가짜 운영 API - 메모리에서 답하고 상태를 바꾼다. 원문 이메일은 고정값 */
export function createFakeInquiryAdmin(initial: AdminInquiry[] = seed()) {
  let rows = initial
  const find = (id: number) => {
    const row = rows.find((r) => r.id === id)
    if (!row) throw problem(404, ErrorCodes.INQUIRY_NOT_FOUND)
    return row
  }
  const put = (next: AdminInquiry) => {
    rows = rows.map((r) => (r.id === next.id ? next : r))
    return next
  }
  const api: InquiryAdminApi = {
    basePath: '/admin/inquiries',
    list: async ({ status, page, size }) => {
      const matched = rows.filter((r) => !status || r.status === status)
      return {
        items: matched.slice(page * size, (page + 1) * size),
        total: matched.length,
        page,
        size,
      }
    },
    get: async (id) => find(id),
    reply: async (id, body) => {
      const row = find(id)
      if (row.reply) throw problem(409, ErrorCodes.INQUIRY_ALREADY_REPLIED)
      return put({ ...row, status: 'DONE', handledAt: at, reply: { body, at } })
    },
    setStatus: async (id, status) =>
      put({ ...find(id), status, handledAt: status === 'DONE' ? at : null }),
    revealReplyEmail: async (id) => {
      find(id)
      return 'hana@example.com'
    },
  }
  return { api }
}
