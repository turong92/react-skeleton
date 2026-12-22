import { formatInstant } from '@skeleton/time'
import { Alert, Badge, Button, EmptyState, Skeleton, Table } from '@skeleton/ui'
import { useState } from 'react'
import type { ModerationAdminApi } from '../moderationApi'
import { allowAll, MODERATION_PERMISSIONS, type CanFn } from '../permissions'
import type { QueueItem, TargetRef } from '../types'
import { isToolOff, mergeModerationLabels, moderationErrorMessage } from './errors'
import { useModerationAction, useModerationQueue } from './hooks'
import type { ModerationLabels } from './labels'
import styles from './admin.module.css'

/** 목록에서 사본을 이만큼만 보이고 줄인다 - 전문은 신고 처리에 필요 없다 */
const PREVIEW_LENGTH = 120

export type AdminModerationQueueProps = {
  api: Pick<ModerationAdminApi, 'basePath' | 'queue' | 'uphold' | 'dismiss'>
  /** 대상 종류 코드 → 보이는 이름(앱이 정한 종류). 없으면 코드 그대로 */
  kindLabels?: Record<string, string>
  /** 권한 질문 - 인정 · 기각 단추를 숨긴다(`moderation.manage`, 서버가 다시 판정한다). 기본 모두 허용 */
  can?: CanFn
  labels?: Partial<ModerationLabels>
  locale?: string
  formatTime?: (iso: string) => string
}

const preview = (text: string) =>
  text.length > PREVIEW_LENGTH ? `${text.slice(0, PREVIEW_LENGTH)}…` : text

/**
 * 신고 대기열 - 열린 신고가 있는 대상 하나가 한 줄(종류 · id · 신고 수 · 사유 · 신고 때 본문 사본) + 인정 · 기각.
 * 백엔드 `skeleton.moderation.admin.enabled=true` + `moderation.read`(보기) · `moderation.manage`(누르기)
 */
export function AdminModerationQueue({
  api,
  kindLabels = {},
  can = allowAll,
  labels: given,
  locale,
  formatTime = (iso) => formatInstant(iso, { locale }),
}: AdminModerationQueueProps) {
  const labels = mergeModerationLabels(given)
  const t = labels.queue
  const list = useModerationQueue(api)
  const actions = {
    uphold: useModerationAction(api, (ref) => api.uphold(ref)),
    dismiss: useModerationAction(api, (ref) => api.dismiss(ref)),
  }
  const [failure, setFailure] = useState<unknown>(null)
  const rows = list.data?.pages.flatMap((page) => page.items) ?? []
  const busy = actions.uphold.isPending || actions.dismiss.isPending
  const manage = can(MODERATION_PERMISSIONS.manage)

  const act = (kind: keyof typeof actions, ref: TargetRef) => {
    setFailure(null)
    actions[kind].mutate(ref, { onError: setFailure })
  }

  return (
    <div className={styles.page}>
      {failure !== null && <Alert tone="danger">{moderationErrorMessage(failure, labels)}</Alert>}
      {list.isPending ? (
        <Skeleton label={labels.loading} />
      ) : list.isError && rows.length === 0 ? (
        <Alert
          tone="danger"
          action={
            isToolOff(list.error) ? undefined : (
              <Button variant="secondary" size="sm" onClick={() => void list.refetch()}>
                {labels.retry}
              </Button>
            )
          }
        >
          {isToolOff(list.error) ? labels.errors.notEnabled : labels.loadFailed}
        </Alert>
      ) : (
        <>
          <Table<QueueItem>
            caption={t.caption}
            rows={rows}
            rowKey={(row) => `${row.targetKind}/${row.targetId}`}
            empty={<EmptyState title={t.empty} headingLevel={2} />}
            columns={[
              {
                key: 'target',
                header: t.columns.target,
                wrap: 'anywhere',
                rowHeader: true,
                render: (row) => `${kindLabels[row.targetKind] ?? row.targetKind}, ${row.targetId}`,
              },
              {
                key: 'reports',
                header: t.columns.reports,
                align: 'end',
                render: (row) => (
                  <span title={formatTime(row.latestReportAt)}>{row.openReports}</span>
                ),
              },
              {
                key: 'reasons',
                header: t.columns.reasons,
                render: (row) =>
                  Object.entries(row.reasons)
                    .map(([reason, count]) => t.reasonCount(reason, count))
                    .join(', '),
              },
              {
                key: 'snapshot',
                header: t.columns.snapshot,
                render: (row) => (
                  <p className={styles.snapshot}>
                    {row.latestSnapshot ? preview(row.latestSnapshot) : t.noSnapshot}
                  </p>
                ),
              },
              {
                key: 'status',
                header: t.columns.status,
                render: (row) => (
                  <Badge tone={row.status === 'HIDDEN' ? 'danger' : 'neutral'}>
                    {labels.status[row.status]}
                  </Badge>
                ),
              },
              ...(manage
                ? [
                    {
                      key: 'actions',
                      header: t.columns.actions,
                      render: (row: QueueItem) => {
                        const ref = { kind: row.targetKind, id: row.targetId }
                        return (
                          <div className={styles.row}>
                            <Button
                              size="sm"
                              disabled={busy}
                              aria-label={t.upholdTitle(ref.kind, ref.id)}
                              onClick={() => act('uphold', ref)}
                            >
                              {t.uphold}
                            </Button>
                            <Button
                              variant="secondary"
                              size="sm"
                              disabled={busy}
                              aria-label={t.dismissTitle(ref.kind, ref.id)}
                              onClick={() => act('dismiss', ref)}
                            >
                              {t.dismiss}
                            </Button>
                          </div>
                        )
                      },
                    },
                  ]
                : []),
            ]}
          />
          {list.isFetchNextPageError ? (
            <Alert
              tone="danger"
              action={
                <Button variant="secondary" size="sm" onClick={() => void list.fetchNextPage()}>
                  {labels.retry}
                </Button>
              }
            >
              {labels.loadMoreFailed}
            </Alert>
          ) : (
            list.hasNextPage && (
              <div>
                <Button
                  variant="secondary"
                  onClick={() => void list.fetchNextPage()}
                  loading={list.isFetchingNextPage}
                  loadingLabel={labels.loading}
                >
                  {labels.loadMore}
                </Button>
              </div>
            )
          )}
        </>
      )}
    </div>
  )
}
