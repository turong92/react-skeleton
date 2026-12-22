import { formatInstant } from '@skeleton/time'
import {
  Alert,
  Badge,
  Button,
  ConfirmDialog,
  DescriptionList,
  DetailLayout,
  PageBack,
  PageHeader,
  SectionCard,
  Skeleton,
  Stat,
  type DescriptionItem,
} from '@skeleton/ui'
import { useState, type ReactNode } from 'react'
import type { BroadcastAdminApi } from './adminApi'
import { broadcastErrorMessage, isToolOff, mergeBroadcastLabels } from './adminErrors'
import { percent } from './format'
import { useBroadcast, useBroadcastMutations } from './hooks'
import type { BroadcastAdminLabels } from './labels'
import { allowAll, BROADCAST_PERMISSIONS, type CanFn } from './permissions'
import type { BroadcastStatus } from './types'
import styles from './admin.module.css'

export type AdminBroadcastDetailProps = {
  api: Pick<
    BroadcastAdminApi,
    | 'get'
    | 'remove'
    | 'unschedule'
    | 'cancel'
    | 'resume'
    | 'create'
    | 'update'
    | 'sendTest'
    | 'send'
  >
  id: string
  /** 임시 저장의 「고치기」 단추 - 라우터로 편집 화면에 간다 */
  onEdit?: (id: string) => void
  /** 임시 저장을 지웠다 - 보통 목록으로 돌아간다 */
  onDeleted?: () => void
  /** 머리 위에 두는 돌아가기 링크 */
  back?: ReactNode
  typeLabels?: Record<string, string>
  /** 권한 질문 - 상태를 바꾸는 단추를 숨긴다(서버가 다시 판정한다). 기본 모두 허용 */
  can?: CanFn
  labels?: Partial<BroadcastAdminLabels>
  locale?: string
  formatTime?: (iso: string) => string
}

const tone = {
  DRAFT: 'neutral',
  SCHEDULED: 'info',
  SENDING: 'info',
  SENT: 'success',
  CANCELLED: 'neutral',
  FAILED: 'danger',
} as const satisfies Record<BroadcastStatus, 'neutral' | 'info' | 'success' | 'danger'>

type Confirm = 'cancel' | 'delete' | 'unschedule'

/** 공지 상세 - 상태 · 통계(알림함 읽음 · 푸시 넣음/성공/실패/보내지 않음/클릭) · 상태별 단추(확인 창을 거친다) · 누가 · 언제. 보내는 중이면 10초마다 다시 읽는다 */
export function AdminBroadcastDetail({
  api,
  id,
  onEdit,
  onDeleted,
  back,
  typeLabels = {},
  can = allowAll,
  labels: given,
  locale,
  formatTime = (iso) => formatInstant(iso, { locale }),
}: AdminBroadcastDetailProps) {
  const labels = mergeBroadcastLabels(given)
  const t = labels.detail
  const s = t.stats
  const detail = useBroadcast(api, id)
  const mutations = useBroadcastMutations(api)
  const [confirm, setConfirm] = useState<Confirm | null>(null)
  const allowed = can(BROADCAST_PERMISSIONS.send)

  // 읽는 중 · 실패에도 돌아갈 길은 남긴다
  const waiting = (body: ReactNode) => (
    <div className={styles.page}>
      <PageBack back={back} backIcon />
      {body}
    </div>
  )
  if (detail.isPending) return waiting(<Skeleton label={labels.loading} />)
  if (detail.isError)
    return waiting(
      <Alert
        tone="danger"
        action={
          isToolOff(detail.error) ? undefined : (
            <Button variant="secondary" size="sm" onClick={() => void detail.refetch()}>
              {labels.retry}
            </Button>
          )
        }
      >
        {isToolOff(detail.error)
          ? labels.errors.notEnabled
          : broadcastErrorMessage(detail.error, labels)}
      </Alert>,
    )

  const b = detail.data
  const { inbox, channels } = b.stats
  const push = channels.push
  const failure = mutations.cancel.error ?? mutations.unschedule.error ?? mutations.remove.error
  const time = (iso: string | null) => (iso ? formatTime(iso) : t.history.none)
  const number = (n: number | undefined) => (n === undefined ? s.unknown : String(n))
  const close = () => {
    mutations.cancel.reset()
    mutations.unschedule.reset()
    mutations.remove.reset()
    setConfirm(null)
  }
  const pending = {
    cancel: mutations.cancel.isPending,
    unschedule: mutations.unschedule.isPending,
    delete: mutations.remove.isPending,
  }

  const facts: DescriptionItem[] = []
  const fact = (key: string, label: string, value: ReactNode) => facts.push({ key, label, value })
  fact('type', t.content.type, typeLabels[b.type] ?? b.type)
  fact(
    'audience',
    t.content.audience,
    [labels.audienceKinds[b.audience.kind] ?? b.audience.kind, b.audience.param]
      .filter(Boolean)
      .join(' · '),
  )
  fact(
    'channels',
    t.content.channels,
    [labels.editor.inboxAlways, ...b.channels.map((c) => labels.channelNames[c] ?? c)].join(', '),
  )
  if (b.link) fact('link', t.content.link, b.link)
  if (b.body) fact('body', t.content.body, b.body)
  fact('createdBy', t.history.createdBy, `${b.createdBy} · ${time(b.createdAt)}`)
  if (b.scheduledAt) fact('scheduledAt', t.history.scheduledAt, time(b.scheduledAt))
  if (b.sentBy) fact('sentBy', t.history.sentBy, `${b.sentBy} · ${time(b.sendRequestedAt)}`)
  if (b.startedAt) fact('startedAt', t.history.startedAt, time(b.startedAt))
  if (b.finishedAt) fact('finishedAt', t.history.finishedAt, time(b.finishedAt))
  if (b.cancelledBy)
    fact('cancelledBy', t.history.cancelledBy, `${b.cancelledBy} · ${time(b.cancelledAt)}`)

  // 끝난 공지(보냄 · 취소)에는 머리의 단추 자리 자체를 그리지 않는다
  const actions = allowed && b.status !== 'SENT' && b.status !== 'CANCELLED' && (
    <>
      {b.status === 'DRAFT' && (
        <>
          {onEdit && (
            <Button variant="secondary" onClick={() => onEdit(b.id)}>
              {labels.edit}
            </Button>
          )}
          <Button variant="danger" onClick={() => setConfirm('delete')}>
            {labels.remove}
          </Button>
        </>
      )}
      {b.status === 'SCHEDULED' && (
        <Button variant="secondary" onClick={() => setConfirm('unschedule')}>
          {t.unschedule}
        </Button>
      )}
      {(b.status === 'SCHEDULED' || b.status === 'SENDING') && (
        <Button variant="danger" onClick={() => setConfirm('cancel')}>
          {t.cancel}
        </Button>
      )}
      {b.status === 'FAILED' && (
        <Button
          onClick={() => mutations.resume.mutate(b.id)}
          loading={mutations.resume.isPending}
          loadingLabel={labels.loading}
        >
          {t.resume}
        </Button>
      )}
    </>
  )

  return (
    <div className={styles.page}>
      <PageHeader
        back={back}
        backIcon
        title={b.title}
        badge={<Badge tone={tone[b.status]}>{labels.status[b.status]}</Badge>}
        actions={actions || undefined}
      />
      <DetailLayout asideLabel={t.history.title} aside={<DescriptionList items={facts} />}>
        {b.status === 'FAILED' && <Alert tone="danger">{t.failedBanner(b.failureReason)}</Alert>}
        {mutations.resume.isError && (
          <Alert tone="danger">{broadcastErrorMessage(mutations.resume.error, labels)}</Alert>
        )}
        <SectionCard id="broadcast-stats" title={s.title}>
          <div className={styles.stats}>
            <Stat label={s.estimate} value={b.estimate === null ? s.unknown : b.estimate} />
            <Stat label={s.recipients} value={b.recipients} />
            <Stat label={s.inboxStored} value={number(inbox?.stored)} />
            <Stat
              label={s.inboxRead}
              value={number(inbox?.read)}
              hint={inbox ? s.readRate(percent(inbox.read, inbox.stored)) : undefined}
            />
            {(b.channels.includes('push') || push) && (
              <>
                <Stat label={s.pushQueued} value={number(push?.queued)} />
                <Stat label={s.pushDelivered} value={number(push?.delivered)} />
                <Stat label={s.pushFailed} value={number(push?.failed)} />
                <Stat label={s.pushDropped} value={number(push?.dropped)} />
                <Stat
                  label={s.pushOpened}
                  value={number(push?.opened)}
                  hint={push ? s.clickRate(percent(push.opened, push.delivered)) : undefined}
                />
              </>
            )}
          </div>
        </SectionCard>
      </DetailLayout>
      {confirm && (
        <ConfirmDialog
          open
          title={labels.confirm[`${confirm}Title`]}
          confirmLabel={labels.confirm[`${confirm}Confirm`]}
          cancelLabel={labels.confirm.keep}
          closeLabel={labels.close}
          loadingLabel={labels.loading}
          tone={confirm === 'unschedule' ? 'primary' : 'danger'}
          busy={pending[confirm]}
          onClose={close}
          onConfirm={() => {
            const done = { onSuccess: close }
            if (confirm === 'cancel') mutations.cancel.mutate(b.id, done)
            else if (confirm === 'unschedule') mutations.unschedule.mutate(b.id, done)
            else
              mutations.remove.mutate(b.id, {
                onSuccess: () => {
                  close()
                  onDeleted?.()
                },
              })
          }}
          description={
            <>
              {failure && <Alert tone="danger">{broadcastErrorMessage(failure, labels)}</Alert>}
              <p>{labels.confirm[`${confirm}Body`]}</p>
            </>
          }
        />
      )}
    </div>
  )
}
