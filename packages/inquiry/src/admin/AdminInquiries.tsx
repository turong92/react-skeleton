import { formatInstant } from '@skeleton/time'
import {
  Alert,
  Badge,
  Button,
  EmptyState,
  Field,
  FilterBar,
  Pagination,
  Select,
  Skeleton,
  Table,
} from '@skeleton/ui'
import { useState } from 'react'
import type { InquiryAdminApi } from './adminApi'
import { isToolOff, mergeInquiryAdminLabels } from './errors'
import { INQUIRY_ADMIN_PAGE_SIZE, useInquiryAdminList } from './hooks'
import type { InquiryAdminLabels } from './labels'
import type { AdminInquiry, AdminInquiryStatus } from './types'
import styles from './admin.module.css'

export type AdminInquiriesProps = {
  api: Pick<InquiryAdminApi, 'basePath' | 'list'>
  /** 「열기」를 누른 문의 번호 - 상세로 가는 일(라우팅)은 앱이 한다 */
  onOpen: (id: number) => void
  labels?: Partial<InquiryAdminLabels>
  locale?: string
  formatTime?: (iso: string) => string
}

/**
 * 문의 목록 - 상태로 거르고(기본 처리 전) 쪽을 넘긴다. 답장 이메일은 가린 꼴만 보인다.
 * 백엔드 `inquiry.read`
 */
export function AdminInquiries({
  api,
  onOpen,
  labels: given,
  locale,
  formatTime = (iso) => formatInstant(iso, { locale }),
}: AdminInquiriesProps) {
  const labels = mergeInquiryAdminLabels(given)
  const t = labels.list
  const [status, setStatus] = useState<AdminInquiryStatus | ''>('NEW')
  const [page, setPage] = useState(0)
  const list = useInquiryAdminList(api, status || undefined, page)
  const totalPages = list.data ? Math.ceil(list.data.total / INQUIRY_ADMIN_PAGE_SIZE) : 0

  return (
    <div className={styles.page}>
      <FilterBar label={t.caption}>
        <Field label={t.filter} labelHidden>
          {(control) => (
            <Select
              {...control}
              value={status}
              onChange={(event) => {
                setStatus(event.target.value as AdminInquiryStatus | '')
                setPage(0)
              }}
            >
              <option value="">{t.allStatuses}</option>
              <option value="NEW">{labels.status.NEW}</option>
              <option value="DONE">{labels.status.DONE}</option>
            </Select>
          )}
        </Field>
      </FilterBar>
      {list.isPending ? (
        <Skeleton label={labels.loading} />
      ) : list.isError ? (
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
          <Table<AdminInquiry>
            caption={t.caption}
            rows={list.data.items}
            rowKey={(row) => String(row.id)}
            empty={<EmptyState title={t.empty} headingLevel={2} />}
            columns={[
              {
                key: 'created',
                header: t.columns.created,
                render: (row) => formatTime(row.createdAt),
              },
              { key: 'kind', header: t.columns.kind, render: (row) => labels.kind[row.kind] },
              {
                key: 'body',
                header: t.columns.body,
                rowHeader: true,
                render: (row) => <span className={styles.clamp}>{row.body}</span>,
              },
              {
                key: 'email',
                header: t.columns.email,
                wrap: 'anywhere',
                render: (row) => row.replyEmailMasked ?? '-',
              },
              {
                key: 'status',
                header: t.columns.status,
                render: (row) => (
                  <Badge tone={row.status === 'NEW' ? 'warning' : 'success'}>
                    {labels.status[row.status]}
                  </Badge>
                ),
              },
              {
                key: 'open',
                header: t.columns.open,
                render: (row) => (
                  <Button
                    variant="secondary"
                    size="sm"
                    aria-label={t.openTitle(row.id)}
                    onClick={() => onOpen(row.id)}
                  >
                    {t.open}
                  </Button>
                ),
              },
            ]}
          />
          <Pagination
            page={page}
            totalPages={totalPages}
            onPageChange={setPage}
            label={t.pagination.label}
            previousLabel={t.pagination.previous}
            nextLabel={t.pagination.next}
            pageLabel={t.pagination.page}
          />
        </>
      )}
    </div>
  )
}
