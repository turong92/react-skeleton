import { ApiRequestError, ErrorCodes } from '@skeleton/api-client'
import type { ScreeningAdminApi } from '../../screeningApi'
import type { ScreeningRejection, ScreeningStat, ScreeningTerm } from '../../types'

const at = '2026-12-03T09:00:00Z'

const terms = (): ScreeningTerm[] => [
  { kind: 'profanity', term: 'Bad Word', normalized: 'badword' },
  { kind: 'profanity', term: 'worse', normalized: 'worse' },
  { kind: 'spam', term: 'Casino', normalized: 'casino' },
]

const stats = (): ScreeningStat[] => [
  { day: '2026-12-03', kind: 'profanity', term: 'badword', count: 4 },
  { day: '2026-12-02', kind: 'spam', term: 'casino', count: 1 },
]

const rejections = (): ScreeningRejection[] => [
  { id: 2, ref: 'post:77', terms: 'badword,worse', createdAt: at },
  { id: 1, ref: null, terms: 'casino', createdAt: at },
]

const invalid = () =>
  new ApiRequestError(
    { code: ErrorCodes.COMMON_VALIDATION_FAILED, status: 400, title: 'Bad Request', timestamp: at },
    't',
    's',
    'p',
  )

/** 스토리용 가짜 운영 API - 메모리에서 더하고 뺀다. 한 글자 낱말은 400(길이 밖) */
export function createFakeScreeningAdmin(initial: { terms?: ScreeningTerm[] } = {}) {
  let rows = initial.terms ?? terms()
  const api: ScreeningAdminApi = {
    basePath: '/admin/screening',
    terms: async () => rows,
    addTerm: async ({ kind, term }) => {
      if (term.trim().length < 2) throw invalid()
      const row = { kind, term, normalized: term.toLowerCase().replace(/\s+/g, '') }
      rows = [...rows.filter((r) => !(r.kind === kind && r.normalized === row.normalized)), row]
      return row
    },
    removeTerm: async ({ kind, term }) => {
      rows = rows.filter((r) => !(r.kind === kind && r.term === term))
    },
    stats: async () => stats(),
    rejections: async () => ({ items: rejections(), nextCursor: null }),
  }
  return { api }
}
