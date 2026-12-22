import { formatInstant } from '@skeleton/time'
import {
  Alert,
  Badge,
  Button,
  EmptyState,
  Field,
  FilterBar,
  Select,
  Skeleton,
  Table,
} from '@skeleton/ui'
import { useId, useState } from 'react'
import type { ModerationAdminApi } from '../moderationApi'
import { allowAll, MODERATION_PERMISSIONS, type CanFn } from '../permissions'
import { MODERATION_STATUSES, type ModerationStatus, type ModerationTarget } from '../types'
import { isToolOff, mergeModerationLabels, moderationErrorMessage } from './errors'
import { useModerationAction, useModerationTargets } from './hooks'
import type { ModerationLabels } from './labels'
import styles from './admin.module.css'

export type AdminModerationTargetsProps = {
  api: Pick<ModerationAdminApi, 'basePath' | 'targets' | 'hide' | 'unhide'>
  /** 대상 종류 코드 → 보이는 이름(앱이 정한 종류). 없으면 코드 그대로 */
  kindLabels?: Record<string, string>
  /** 권한 질문 - 가리기 · 풀기 단추를 숨긴다(`moderation.manage`, 서버가 다시 판정한다). 기본 모두 허용 */
  can?: CanFn
  labels?: Partial<ModerationLabels>
  locale?: string
  formatTime?: (iso: string) => string
}

/**
 * 신고 대상 목록 - 상태(보이는 중 / 가려짐)로 거르고 가리기 · 풀기. 되살릴 수 없는 대상은 풀기가 막히고(서버도 409),
 * 그래도 409 가 오면 안내하고 목록을 다시 읽는다. 백엔드 `moderation.read` · `moderation.manage`
 */
export function AdminModerationTargets({
  api,
  kindLabels = {},
  can = allowAll,
  labels: given,
  locale,
  formatTime = (iso) => formatInstant(iso, { locale }),
}: AdminModerationTargetsProps) {
  const labels = mergeModerationLabels(given)
  const t = labels.targets
  const [status, setStatus] = useState<ModerationStatus | ''>('')
  const list = useModerationTargets(api, status)
  const actions = {
    hide: useModerationAction(api, (ref) => api.hide(ref)),
    unhide: useModerationAction(api, (ref) => api.unhide(ref)),
  }
  const [failure, setFailure] = useState<unknown>(null)
  const idBase = useId()
  const reasonId = (row: ModerationTarget) =>
    `${idBase}-${encodeURIComponent(row.kind)}-${encodeURIComponent(row.id)}`
  const rows = list.data?.pages.flatMap((page) => page.items) ?? []
  const busy = actions.hide.isPending || actions.unhide.isPending
  const manage = can(MODERATION_PERMISSIONS.manage)

  const act = (kind: keyof typeof actions, row: ModerationTarget) => {
    setFailure(null)
    actions[kind].mutate({ kind: row.kind, id: row.id }, { onError: setFailure })
  }

  return (
    <div className={styles.page}>
      <FilterBar label={t.caption}>
        <Field label={t.filter} labelHidden>
          {(control) => (
            <Select
              {...control}
              value={status}
              onChange={(event) => setStatus(event.target.value as ModerationStatus | '')}
            >
              <option value="">{t.allStatuses}</option>
              {MODERATION_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {labels.status[s]}
                </option>
              ))}
            </Select>
          )}
        </Field>
      </FilterBar>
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
          <Table<ModerationTarget>
            caption={t.caption}
            rows={rows}
            rowKey={(row) => `${row.kind}/${row.id}`}
            empty={<EmptyState title={t.empty} headingLevel={2} />}
            columns={[
              {
                key: 'target',
                header: t.columns.target,
                wrap: 'anywhere',
                rowHeader: true,
                render: (row) => `${kindLabels[row.kind] ?? row.kind}, ${row.id}`,
              },
              {
                key: 'status',
                header: t.columns.status,
                render: (row) => (
                  <div className={styles.row}>
                    <Badge tone={row.status === 'HIDDEN' ? 'danger' : 'neutral'}>
                      {labels.status[row.status]}
                    </Badge>
                    {row.hiddenBy && (
                      <span className={styles.note}>{labels.hiddenBy[row.hiddenBy]}</span>
                    )}
                  </div>
                ),
              },
              {
                key: 'updated',
                header: t.columns.updated,
                render: (row) =>
                  row.updatedBy
                    ? `${formatTime(row.updatedAt)} (${t.updatedBy(row.updatedBy)})`
                    : formatTime(row.updatedAt),
              },
              ...(manage
                ? [
                    {
                      key: 'actions',
                      header: t.columns.actions,
                      render: (row: ModerationTarget) =>
                        row.status === 'OPEN' ? (
                          <Button
                            variant="secondary"
                            size="sm"
                            disabled={busy}
                            aria-label={t.hideTitle(row.kind, row.id)}
                            onClick={() => act('hide', row)}
                          >
                            {t.hide}
                          </Button>
                        ) : (
                          <div className={styles.row}>
                            <Button
                              variant="secondary"
                              size="sm"
                              disabled={busy}
                              aria-label={t.unhideTitle(row.kind, row.id)}
                              {...(row.restorable
                                ? { onClick: () => act('unhide', row) }
                                : {
                                    'aria-disabled': true,
                                    'aria-describedby': reasonId(row),
                                  })}
                            >
                              {t.unhide}
                            </Button>
                            {!row.restorable && (
                              <span id={reasonId(row)} className={styles.note}>
                                {t.notRestorable}
                              </span>
                            )}
                          </div>
                        ),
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
