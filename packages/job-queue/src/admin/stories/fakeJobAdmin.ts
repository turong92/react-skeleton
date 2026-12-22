import { ApiRequestError, ErrorCodes } from '@skeleton/api-client'
import type { JobAdminApi } from '../../jobAdminApi'
import type { AdminJob } from '../../types'

const at = '2026-12-03T09:00:00Z'

const seed = (): AdminJob[] => [
  {
    id: 12,
    type: 'mail.send',
    status: 'DEAD',
    attempts: 5,
    maxAttempts: 5,
    nextRunAt: at,
    lastError: 'smtp timeout after 10s',
    createdAt: at,
    updatedAt: at,
    logContext: 'trace=4f2a',
  },
  {
    id: 11,
    type: 'report.build',
    status: 'DEAD',
    attempts: 3,
    maxAttempts: 3,
    nextRunAt: at,
    lastError: 'out of memory',
    createdAt: at,
    updatedAt: at,
  },
  {
    id: 10,
    type: 'mail.send',
    status: 'PENDING',
    attempts: 0,
    maxAttempts: 5,
    nextRunAt: at,
    lastError: null,
    createdAt: at,
    updatedAt: at,
  },
]

const problem = (status: number, code: string) =>
  new ApiRequestError({ code, status, title: 'error', timestamp: at }, 't', 's', 'p')

/** 스토리용 가짜 운영 API - 메모리에서 다시 시도한다. DEAD 가 아닌 작업은 409 */
export function createFakeJobAdmin(initial: AdminJob[] = seed()) {
  let rows = initial
  const find = (id: number) => {
    const row = rows.find((r) => r.id === id)
    if (!row) throw problem(404, ErrorCodes.JOB_NOT_FOUND)
    return row
  }
  const api: JobAdminApi = {
    basePath: '/admin/jobs',
    list: async ({ status, type, page, size }) => {
      const matched = rows.filter(
        (r) => (!status || r.status === status) && (!type || r.type === type),
      )
      return {
        items: matched.slice(page * size, (page + 1) * size),
        total: matched.length,
        page,
        size,
      }
    },
    get: async (id) => find(id),
    retry: async (id) => {
      const row = find(id)
      if (row.status !== 'DEAD') throw problem(409, ErrorCodes.JOB_NOT_RETRYABLE)
      const next: AdminJob = { ...row, status: 'PENDING', attempts: 0, lastError: null }
      rows = rows.map((r) => (r.id === id ? next : r))
      return next
    },
  }
  return { api }
}
