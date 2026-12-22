import { formatInstant } from '@skeleton/time'
import {
  Alert,
  Badge,
  Button,
  DescriptionList,
  DetailLayout,
  PageBack,
  PageHeader,
  Skeleton,
} from '@skeleton/ui'
import { useState, type ReactNode } from 'react'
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
  /** 제목 위의 돌아가기 링크(라우팅은 앱이 한다) - 없으면 그리지 않는다 */
  back?: ReactNode
}

/** 작업 한 건 - 시도 횟수 · 마지막 오류, 멎은(DEAD) 작업만 「다시 돌리기」. 이미 돌았으면(409) 안내하고 다시 읽는다 */
export function AdminJobDetail({
  api,
  id,
  canRetry = true,
  labels: given,
  locale,
  formatTime = (iso) => formatInstant(iso, { locale }),
  back,
}: AdminJobDetailProps) {
  const labels = mergeJobQueueLabels(given)
  const t = labels.detail
  const detail = useJobDetail(api, id)
  const retry = useJobRetry(api)
  const [failure, setFailure] = useState<unknown>(null)

  // 읽는 중 · 실패에도 돌아갈 길은 남긴다
  const waiting = (body: ReactNode) => (
    <div className={styles.page}>
      <PageBack back={back} backIcon />
      {body}
    </div>
  )
  if (detail.isPending) return waiting(<Skeleton label={labels.loading} />)
  if (detail.isError) {
    const gone = isJobNotFound(detail.error)
    const off = !gone && isToolOff(detail.error)
    return waiting(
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
      </Alert>,
    )
  }

  const job = detail.data
  const run = () => {
    setFailure(null)
    retry.mutate(id, { onError: setFailure })
  }

  const facts = [
    { key: 'attempts', label: t.attempts, value: `${job.attempts} / ${job.maxAttempts}` },
    { key: 'nextRun', label: t.nextRun, value: formatTime(job.nextRunAt) },
    { key: 'created', label: t.created, value: formatTime(job.createdAt) },
    { key: 'updated', label: t.updated, value: formatTime(job.updatedAt) },
    ...(job.lane ? [{ key: 'lane', label: t.lane, value: job.lane }] : []),
    ...(job.logContext ? [{ key: 'logContext', label: t.logContext, value: job.logContext }] : []),
  ]

  return (
    <div className={styles.page}>
      <PageHeader
        title={job.type}
        back={back}
        backIcon
        badge={<Badge tone={jobStatusTone(job.status)}>{labels.status[job.status]}</Badge>}
        actions={
          canRetry && job.status === 'DEAD' ? (
            <Button loading={retry.isPending} loadingLabel={labels.loading} onClick={run}>
              {t.retry}
            </Button>
          ) : undefined
        }
      />
      {failure !== null && <Alert tone="danger">{jobErrorMessage(failure, labels)}</Alert>}
      <DetailLayout asideLabel={t.facts} aside={<DescriptionList items={facts} />}>
        <section>
          <h2 className={styles.heading}>{t.lastError}</h2>
          <p className={styles.error}>{job.lastError ?? t.noError}</p>
        </section>
      </DetailLayout>
    </div>
  )
}
