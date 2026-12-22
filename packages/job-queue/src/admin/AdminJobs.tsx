import { formatInstant } from '@skeleton/time'
import {
  Alert,
  Badge,
  Button,
  EmptyState,
  Field,
  Input,
  Pagination,
  Select,
  Skeleton,
  Table,
} from '@skeleton/ui'
import { useState, type FormEvent } from 'react'
import type { JobAdminApi } from '../jobAdminApi'
import { JOB_STATUSES, type AdminJob, type JobStatus } from '../types'
import { isToolOff, mergeJobQueueLabels } from './errors'
import { JOB_ADMIN_PAGE_SIZE, useJobList } from './hooks'
import { jobStatusTone } from './jobStatusTone'
import type { JobQueueLabels } from './labels'
import styles from './admin.module.css'

export type AdminJobsProps = {
  api: Pick<JobAdminApi, 'basePath' | 'list'>
  /** 「열기」를 누른 작업 번호 - 상세로 가는 일(라우팅)은 앱이 한다 */
  onOpen: (id: number) => void
  labels?: Partial<JobQueueLabels>
  locale?: string
  formatTime?: (iso: string) => string
}

/** 작업 목록 - 상태(기본 멈춘 것)와 종류로 거르고 쪽을 넘긴다 */
export function AdminJobs({
  api,
  onOpen,
  labels: given,
  locale,
  formatTime = (iso) => formatInstant(iso, { locale }),
}: AdminJobsProps) {
  const labels = mergeJobQueueLabels(given)
  const t = labels.list
  const [status, setStatus] = useState<JobStatus | ''>('DEAD')
  const [typeDraft, setTypeDraft] = useState('')
  const [type, setType] = useState('')
  const [page, setPage] = useState(0)
  const list = useJobList(api, { ...(status ? { status } : {}), ...(type ? { type } : {}) }, page)
  const totalPages = list.data ? Math.ceil(list.data.total / JOB_ADMIN_PAGE_SIZE) : 0

  const apply = (event: FormEvent) => {
    event.preventDefault()
    setType(typeDraft.trim())
    setPage(0)
  }

  return (
    <div className={styles.page}>
      <form className={styles.toolbar} onSubmit={apply}>
        <Field label={t.filterStatus}>
          {(control) => (
            <Select
              {...control}
              value={status}
              onChange={(event) => {
                setStatus(event.target.value as JobStatus | '')
                setPage(0)
              }}
            >
              <option value="">{t.allStatuses}</option>
              {JOB_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {labels.status[s]}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field label={t.filterType}>
          {(control) => (
            <Input
              {...control}
              value={typeDraft}
              onChange={(event) => setTypeDraft(event.target.value)}
            />
          )}
        </Field>
        <Button type="submit" variant="secondary">
          {t.apply}
        </Button>
      </form>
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
          <Table<AdminJob>
            caption={t.caption}
            rows={list.data.items}
            rowKey={(row) => String(row.id)}
            empty={<EmptyState title={t.empty} headingLevel={2} />}
            columns={[
              { key: 'id', header: t.columns.id, render: (row) => row.id },
              { key: 'type', header: t.columns.type, rowHeader: true, render: (row) => row.type },
              {
                key: 'status',
                header: t.columns.status,
                render: (row) => (
                  <Badge tone={jobStatusTone(row.status)}>{labels.status[row.status]}</Badge>
                ),
              },
              {
                key: 'attempts',
                header: t.columns.attempts,
                render: (row) => `${row.attempts} / ${row.maxAttempts}`,
              },
              {
                key: 'nextRun',
                header: t.columns.nextRun,
                render: (row) => formatTime(row.nextRunAt),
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
