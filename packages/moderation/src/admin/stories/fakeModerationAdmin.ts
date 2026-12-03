import { ApiRequestError, ErrorCodes } from '@skeleton/api-client'
import type { ModerationAdminApi } from '../../moderationApi'
import type { ModerationTarget, QueueItem } from '../../types'

const at = '2026-12-03T09:00:00Z'

const queue = (): QueueItem[] => [
  {
    targetKind: 'post',
    targetId: 'p-101',
    openReports: 3,
    latestReportAt: at,
    reasons: { spam: 2, abuse: 1 },
    latestSnapshot: '싸게 파는 시계, 지금 연락 주세요',
    status: 'HIDDEN',
    hiddenBy: 'AUTO',
    restorable: true,
  },
  {
    targetKind: 'comment',
    targetId: 'c-7',
    openReports: 1,
    latestReportAt: at,
    reasons: { abuse: 1 },
    latestSnapshot: null,
    status: 'OPEN',
    hiddenBy: null,
    restorable: true,
  },
]

const targets = (): ModerationTarget[] => [
  {
    kind: 'post',
    id: 'p-101',
    status: 'HIDDEN',
    hiddenBy: 'AUTO',
    restorable: true,
    updatedAt: at,
    updatedBy: null,
  },
  {
    kind: 'post',
    id: 'p-102',
    status: 'OPEN',
    hiddenBy: null,
    restorable: true,
    updatedAt: at,
    updatedBy: null,
  },
  {
    kind: 'post',
    id: 'p-103',
    status: 'HIDDEN',
    hiddenBy: 'OPERATOR',
    restorable: false,
    updatedAt: at,
    updatedBy: 'ops',
  },
]

const conflict = () =>
  new ApiRequestError(
    { code: ErrorCodes.MODERATION_NOT_RESTORABLE, status: 409, title: 'Conflict', timestamp: at },
    't',
    's',
    'p',
  )

/** 스토리용 가짜 운영 API - 메모리에서 처리하고(처리한 줄은 대기열에서 빠진다), 되살릴 수 없는 대상의 풀기는 409 */
export function createFakeModerationAdmin(
  initial: { queue?: QueueItem[]; targets?: ModerationTarget[] } = {},
) {
  let queueRows = initial.queue ?? queue()
  let targetRows = initial.targets ?? targets()
  const find = (kind: string, id: string) =>
    targetRows.find((row) => row.kind === kind && row.id === id)
  const change = (kind: string, id: string, patch: Partial<ModerationTarget>) => {
    const next = {
      ...(find(kind, id) ?? { kind, id, restorable: true, updatedBy: null }),
      updatedAt: at,
      ...patch,
    } as ModerationTarget
    targetRows = [...targetRows.filter((row) => row !== find(kind, id)), next]
    return next
  }
  const settle = (kind: string, id: string) => {
    queueRows = queueRows.filter((row) => !(row.targetKind === kind && row.targetId === id))
  }
  const api: ModerationAdminApi = {
    basePath: '/admin/moderation',
    queue: async () => ({ items: queueRows, nextCursor: null }),
    targets: async ({ status } = {}) => ({
      items: targetRows.filter((row) => !status || row.status === status),
      nextCursor: null,
    }),
    uphold: async ({ kind, id }) => (settle(kind, id), change(kind, id, { status: 'HIDDEN' })),
    dismiss: async ({ kind, id }) => (
      settle(kind, id),
      change(kind, id, { status: 'OPEN', hiddenBy: null })
    ),
    hide: async ({ kind, id }) => change(kind, id, { status: 'HIDDEN', hiddenBy: 'OPERATOR' }),
    unhide: async ({ kind, id }) => {
      if (find(kind, id)?.restorable === false) throw conflict()
      return change(kind, id, { status: 'OPEN', hiddenBy: null })
    },
  }
  return { api }
}
