import { ApiRequestError, ErrorCodes } from '@skeleton/api-client'
import { formatInstant } from '@skeleton/time'
import {
  Alert,
  Badge,
  Button,
  ConfirmDialog,
  DescriptionList,
  DetailLayout,
  Field,
  PageBack,
  PageHeader,
  Skeleton,
  Textarea,
} from '@skeleton/ui'
import { useMutation } from '@tanstack/react-query'
import { useState, type FormEvent, type ReactNode } from 'react'
import type { InquiryAdminApi } from './adminApi'
import { inquiryAdminErrorMessage, isToolOff, mergeInquiryAdminLabels } from './errors'
import { useInquiryAdminDetail, useInquiryAdminMutation } from './hooks'
import type { InquiryAdminLabels } from './labels'
import { allowAll, INQUIRY_PERMISSIONS, type CanFn } from './permissions'
import styles from './admin.module.css'

export type AdminInquiryDetailProps = {
  api: Pick<InquiryAdminApi, 'basePath' | 'get' | 'reply' | 'setStatus' | 'revealReplyEmail'>
  id: number
  /** 권한 질문 - 답장 칸과 처리 단추를 숨긴다(`inquiry.handle`, 서버가 다시 판정한다). 기본 모두 허용 */
  can?: CanFn
  labels?: Partial<InquiryAdminLabels>
  locale?: string
  formatTime?: (iso: string) => string
  /** 제목 위의 돌아가기 링크(라우팅은 앱이 한다) - 없으면 그리지 않는다 */
  back?: ReactNode
}

/**
 * 문의 한 건 - 본문 · 가린 이메일(「보기」를 누르면 원문, 서버가 열람을 기록) · 답 · 처리 상태.
 * 이미 답이 달렸으면(409) 안내하고 다시 읽는다. 백엔드 `inquiry.read` · `inquiry.handle`
 */
export function AdminInquiryDetail(props: AdminInquiryDetailProps) {
  // 문의가 바뀌면 열어 본 원문 · 쓰던 답장 · 오류를 이어 쓰지 않는다
  return <InquiryDetailBody key={props.id} {...props} />
}

function InquiryDetailBody({
  api,
  id,
  can = allowAll,
  labels: given,
  locale,
  formatTime = (iso) => formatInstant(iso, { locale }),
  back,
}: AdminInquiryDetailProps) {
  const labels = mergeInquiryAdminLabels(given)
  const t = labels.detail
  const detail = useInquiryAdminDetail(api, id)
  const reply = useInquiryAdminMutation(api, (body: string) => api.reply(id, body))
  const status = useInquiryAdminMutation(api, (next: 'NEW' | 'DONE') => api.setStatus(id, next))
  const reveal = useMutation({ mutationFn: () => api.revealReplyEmail(id) })
  const [draft, setDraft] = useState('')
  const [failure, setFailure] = useState<unknown>(null)
  const [confirming, setConfirming] = useState(false)
  const handle = can(INQUIRY_PERMISSIONS.handle)
  const mayReveal = can(INQUIRY_PERMISSIONS.reveal)

  // 읽는 중 · 실패에도 돌아갈 길은 남긴다
  const waiting = (body: ReactNode) => (
    <div className={styles.page}>
      <PageBack back={back} backIcon />
      {body}
    </div>
  )
  if (detail.isPending) return waiting(<Skeleton label={labels.loading} />)
  if (detail.isError) {
    const gone = isNotFound(detail.error)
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

  const row = detail.data
  const ask = (event: FormEvent) => {
    event.preventDefault()
    if (draft.trim()) setConfirming(true)
  }
  const send = () => {
    setConfirming(false)
    setFailure(null)
    reply.mutate(draft.trim(), { onSuccess: () => setDraft(''), onError: setFailure })
  }
  const showEmail = () => {
    setFailure(null)
    reveal.mutate(undefined, { onError: setFailure })
  }
  const flip = () => {
    setFailure(null)
    status.mutate(row.status === 'NEW' ? 'DONE' : 'NEW', { onError: setFailure })
  }

  const email =
    row.replyEmailMasked === null ? (
      t.noEmail
    ) : (
      <span className={styles.inline}>
        <span>{reveal.data ?? row.replyEmailMasked}</span>
        {mayReveal && reveal.data === undefined && (
          <Button
            variant="secondary"
            size="sm"
            loading={reveal.isPending}
            loadingLabel={t.revealing}
            onClick={showEmail}
          >
            {t.revealEmail}
          </Button>
        )}
      </span>
    )
  const facts = [
    { key: 'created', label: t.created, value: formatTime(row.createdAt) },
    ...(row.handledAt
      ? [{ key: 'handled', label: t.handled, value: formatTime(row.handledAt) }]
      : []),
    { key: 'language', label: t.language, value: row.lang },
    { key: 'context', label: t.context, value: row.context ?? '-' },
    { key: 'account', label: t.account, value: row.signedIn ? t.signedIn : t.guest },
    { key: 'email', label: t.email, value: email },
  ]

  return (
    <div className={styles.page}>
      <PageHeader
        title={labels.kind[row.kind]}
        back={back}
        backIcon
        badge={
          <Badge tone={row.status === 'NEW' ? 'warning' : 'success'}>
            {labels.status[row.status]}
          </Badge>
        }
        actions={
          handle ? (
            <Button
              variant="secondary"
              loading={status.isPending}
              loadingLabel={labels.loading}
              onClick={flip}
            >
              {row.status === 'NEW' ? t.markDone : t.markNew}
            </Button>
          ) : undefined
        }
      />
      {failure !== null && <Alert tone="danger">{inquiryAdminErrorMessage(failure, labels)}</Alert>}
      <DetailLayout asideLabel={t.facts} aside={<DescriptionList items={facts} />}>
        <section aria-label={t.body}>
          <p className={styles.body}>{row.body}</p>
        </section>
        {row.reply ? (
          <section aria-label={t.reply.heading}>
            <h2 className={styles.heading}>{t.reply.heading}</h2>
            <p className={styles.body}>{row.reply.body}</p>
            <p>{t.reply.sentAt(formatTime(row.reply.at))}</p>
          </section>
        ) : (
          handle && (
            <form className={styles.page} onSubmit={ask}>
              <Field label={t.reply.label}>
                {(control) => (
                  <Textarea
                    {...control}
                    rows={5}
                    value={draft}
                    onChange={(event) => setDraft(event.target.value)}
                  />
                )}
              </Field>
              <div>
                <Button
                  type="submit"
                  disabled={!draft.trim()}
                  loading={reply.isPending}
                  loadingLabel={labels.loading}
                >
                  {t.reply.send}
                </Button>
              </div>
              <ConfirmDialog
                open={confirming}
                onClose={() => setConfirming(false)}
                onConfirm={send}
                title={t.reply.confirm.title}
                description={t.reply.confirm.description}
                confirmLabel={t.reply.confirm.confirm}
                cancelLabel={t.reply.confirm.cancel}
                loadingLabel={labels.loading}
              />
            </form>
          )
        )}
      </DetailLayout>
    </div>
  )
}

const isNotFound = (error: unknown) =>
  error instanceof ApiRequestError && error.apiError.code === ErrorCodes.INQUIRY_NOT_FOUND
