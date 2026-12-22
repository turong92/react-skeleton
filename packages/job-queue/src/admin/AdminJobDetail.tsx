import { formatInstant } from '@skeleton/time'
import { Alert, Badge, Button, Skeleton } from '@skeleton/ui'
import { useState } from 'react'
import type { JobAdminApi } from '../jobAdminApi'
import { jobStatusTone } from './jobStatusTone'
import { isJobNotFound, isToolOff, jobErrorMessage, mergeJobQueueLabels } from './errors'
import { useJobDetail, useJobRetry } from './hooks'
import type { JobQueueLabels } from './labels'
import styles from './admin.module.css'

export type AdminJobDetailProps = {
  api: Pick<JobAdminApi, 'basePath' | 'get' | 'retry'>
  id: number
  /** false 면 다시 시도 단추를 숨긴다(서버가 다시 판정한다). 기본 true */
  canRetry?: boolean
  labels?: Partial<JobQueueLabels>
  locale?: string
  formatTime?: (iso: string) => string
}

/** 작업 한 건 - 시도 횟수 · 마지막 오류, 멎은(DEAD) 작업만 「다시 돌리기」. 이미 돌았으면(409) 안내하고 다시 읽는다 */
export function AdminJobDetail({
  api,
  id,
  canRetry = true,
  labels: given,
  locale,
  formatTime = (iso) => formatInstant(iso, { locale }),
}: AdminJobDetailProps) {
  const labels = mergeJobQueueLabels(given)
  const t = labels.detail
  const detail = useJobDetail(api, id)
  const retry = useJobRetry(api)
  const [failure, setFailure] = useState<unknown>(null)

  if (detail.isPending) return <Skeleton label={labels.loading} />
  if (detail.isError) {
    const gone = isJobNotFound(detail.error)
    const off = !gone && isToolOff(detail.error)
    return (
      <Alert
        tone="danger"
        action={
          gone || off ? undefined : (
            <Button variant="secondary" size="sm" onClick={() => void detail.refetch()}>
              {labels.retry}
            </Button>
          )
        }
      >
        {gone ? labels.errors.notFound : off ? labels.errors.notEnabled : labels.loadFailed}
      </Alert>
    )
  }

  const job = detail.data
  const run = () => {
    setFailure(null)
    retry.mutate(id, { onError: setFailure })
  }

  return (
    <div className={styles.page}>
      {failure !== null && <Alert tone="danger">{jobErrorMessage(failure, labels)}</Alert>}
      <dl className={styles.facts}>
        <dt>{t.type}</dt>
        <dd>{job.type}</dd>
        <dt>{t.status}</dt>
        <dd>
          <Badge tone={jobStatusTone(job.status)}>{labels.status[job.status]}</Badge>
        </dd>
        <dt>{t.attempts}</dt>
        <dd>{`${job.attempts} / ${job.maxAttempts}`}</dd>
        <dt>{t.nextRun}</dt>
        <dd>{formatTime(job.nextRunAt)}</dd>
        <dt>{t.created}</dt>
        <dd>{formatTime(job.createdAt)}</dd>
        <dt>{t.updated}</dt>
        <dd>{formatTime(job.updatedAt)}</dd>
        {job.lane && (
          <>
            <dt>{t.lane}</dt>
            <dd>{job.lane}</dd>
          </>
        )}
        {job.logContext && (
          <>
            <dt>{t.logContext}</dt>
            <dd>{job.logContext}</dd>
          </>
        )}
        <dt>{t.lastError}</dt>
        <dd>
          <p className={styles.error}>{job.lastError ?? t.noError}</p>
        </dd>
      </dl>
      {canRetry && job.status === 'DEAD' && (
        <div>
          <Button loading={retry.isPending} loadingLabel={labels.loading} onClick={run}>
            {t.retry}
          </Button>
        </div>
      )}
    </div>
  )
}
