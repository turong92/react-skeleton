import { formatInstant } from '@skeleton/time'
import { Alert, Button, EmptyState, LoadState, Table } from '@skeleton/ui'
import type { ScreeningAdminApi } from '../screeningApi'
import type { ScreeningRejection } from '../types'
import { isToolOff, mergeScreeningLabels } from './errors'
import { useScreeningRejections } from './hooks'
import type { ScreeningLabels } from './labels'
import styles from './admin.module.css'

export type AdminScreeningRejectionsProps = {
  api: Pick<ScreeningAdminApi, 'basePath' | 'rejections'>
  labels?: Partial<ScreeningLabels>
  locale?: string
  formatTime?: (iso: string) => string
}

/** 거절 기록 - 어떤 글(참조)이 어떤 낱말에 걸려 거절됐나, 최근 순 · 커서 더 보기. 백엔드 `screening.read` */
export function AdminScreeningRejections({
  api,
  labels: given,
  locale,
  formatTime = (iso) => formatInstant(iso, { locale }),
}: AdminScreeningRejectionsProps) {
  const labels = mergeScreeningLabels(given)
  const t = labels.rejections
  const list = useScreeningRejections(api)
  const rows = list.data?.pages.flatMap((page) => page.items) ?? []

  return (
    <div className={styles.page}>
      {list.isPending || (list.isError && rows.length === 0) ? (
        <LoadState
          loading={list.isPending}
          off={isToolOff(list.error)}
          onRetry={() => void list.refetch()}
          labels={{
            loading: labels.loading,
            failed: labels.loadFailed,
            retry: labels.retry,
            off: labels.errors.notEnabled,
          }}
        />
      ) : (
        <>
          <Table<ScreeningRejection>
            caption={t.caption}
            rows={rows}
            rowKey={(row) => String(row.id)}
            empty={<EmptyState title={t.empty} headingLevel={2} />}
            columns={[
              {
                key: 'time',
                header: t.columns.time,
                rowHeader: true,
                render: (row) => formatTime(row.createdAt),
              },
              {
                key: 'ref',
                header: t.columns.ref,
                wrap: 'anywhere',
                render: (row) => row.ref ?? t.noRef,
              },
              { key: 'terms', header: t.columns.terms, render: (row) => row.terms },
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
