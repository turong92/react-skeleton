import { useEmailBeforeWrite } from '@skeleton/auth'
import { formatInstant } from '@skeleton/time'
import { Badge, Button, Card, Dialog, EmptyState, PageHeader, Spinner, Tabs } from '@skeleton/ui'
import { useWorkspace } from '@skeleton/workspace'
import { useState } from 'react'
import { toast } from 'sonner'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { emailRequired } from '../api/emailRequired'
import { AttachmentPanel } from '../components/AttachmentPanel'
import { NoteVideoPanel } from '../components/NoteVideoPanel'
import { LoadError } from '../components/LoadError'
import { NoteStatusBadge } from '../components/NoteStatusBadge'
import { useDeleteNote, useExportNote, useNote } from '../notes/queries'
import { useNotesBase } from '../notes/useNotesBase'
import { NoteErrorCodes, type Note } from '../notes/types'
import { isErrorCode } from '@skeleton/api-client'
import { NotePushPrompt } from '../push/NotePushPrompt'
import { useT } from '../i18n'
import styles from './NoteDetailPage.module.css'

function NoteDetail({ note }: { note: Note }) {
  const { t } = useT()
  const navigate = useNavigate()
  const justSaved = (useLocation().state as { saved?: boolean } | null)?.saved === true
  const base = useNotesBase()
  const inWorkspace = useWorkspace() !== null
  const remove = useDeleteNote()
  const exportNote = useExportNote()
  const [confirming, setConfirming] = useState(false)
  const emailBeforeWrite = useEmailBeforeWrite(emailRequired)

  async function confirmDelete() {
    await remove.mutateAsync(note.id)
    setConfirming(false)
    navigate(base, { replace: true })
  }

  async function startExport() {
    await exportNote.mutateAsync(note.id)
    toast.success(t('detail.exportStarted'))
  }

  return (
    <div className={styles.page}>
      <PageHeader
        back={<Link to={base}>{t('detail.back')}</Link>}
        backIcon
        title={note.title}
        description={`${t('detail.updated')} ${formatInstant(note.updatedAt)}`}
        actions={
          <>
            <Button
              variant="secondary"
              loading={exportNote.isPending}
              loadingLabel={t('detail.exporting')}
              onClick={() => void startExport()}
            >
              {t('detail.export')}
            </Button>
            <Button onClick={() => navigate(`${base}/${note.id}/edit`)}>{t('common.edit')}</Button>
          </>
        }
      />
      <NotePushPrompt open={justSaved} />
      <div className={styles.badges}>
        <NoteStatusBadge status={note.status} />
        {note.pinned && <Badge tone="info">{t('notes.pinned')}</Badge>}
      </div>

      <Tabs
        aria-label={t('detail.sections')}
        items={[
          {
            id: 'content',
            label: t('detail.tabContent'),
            content: (
              <Card>
                {note.body ? (
                  <p className={styles.body}>{note.body}</p>
                ) : (
                  <p className={styles.empty}>{t('detail.bodyEmpty')}</p>
                )}
                <dl className={styles.meta}>
                  <div>
                    <dt>{t('detail.created')}</dt>
                    <dd>{formatInstant(note.createdAt)}</dd>
                  </div>
                  <div>
                    <dt>{t('detail.updated')}</dt>
                    <dd>{formatInstant(note.updatedAt)}</dd>
                  </div>
                </dl>
              </Card>
            ),
          },
          // 첨부 · 영상은 내 노트만(서버의 키 검사가 계정 기준) — 팀 노트에는 탭이 없다
          ...(inWorkspace
            ? []
            : [
                {
                  id: 'attachment',
                  label: t('detail.tabAttachment'),
                  content: <AttachmentPanel note={note} />,
                },
                {
                  id: 'video',
                  label: t('detail.tabVideo'),
                  content: <NoteVideoPanel note={note} />,
                },
              ]),
        ]}
      />

      <Card title={t('detail.deleteSection')}>
        <div className={styles.danger}>
          <p>{t('detail.deleteHint')}</p>
          {/* 확인 창(네이티브 모달) 안에서 삭제가 이메일 403 에 붙잡히면 이메일 화면이 창 밑에 깔린다 - 창을 열기 전에 이메일부터 */}
          <Button variant="danger" onClick={() => emailBeforeWrite.ensure() && setConfirming(true)}>
            {t('detail.deleteButton')}
          </Button>
        </div>
      </Card>
      <Dialog
        open={confirming}
        onClose={() => setConfirming(false)}
        title={t('detail.deleteTitle', { title: note.title })}
        closeLabel={t('common.close')}
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirming(false)}>
              {t('common.cancel')}
            </Button>
            <Button
              variant="danger"
              loading={remove.isPending}
              onClick={() => void confirmDelete()}
            >
              {t('detail.deleteConfirm')}
            </Button>
          </>
        }
      >
        <p>{t('detail.deleteBody')}</p>
      </Dialog>
    </div>
  )
}

/** Patterns/Detail page — 제목 + 액션 · 탭(내용 / 첨부) · 위험 구역(삭제는 확인) · 로딩 · 없음 */
export function NoteDetailPage() {
  const { t } = useT()
  const { id = '' } = useParams()
  const base = useNotesBase()
  const note = useNote(id)
  if (note.isPending) return <Spinner label={t('common.loading')} />
  if (note.isError) {
    if (isErrorCode(note.error, NoteErrorCodes.NOT_FOUND))
      return (
        <EmptyState
          headingLevel={2}
          title={t('detail.notFoundTitle')}
          description={t('detail.notFoundBody')}
          action={<Link to={base}>{t('detail.back')}</Link>}
        />
      )
    return <LoadError error={note.error} onRetry={() => void note.refetch()} />
  }
  // 노트가 바뀌면 칸을 새로 세운다 - 앞 노트의 올리기 줄 · 확인 창 상태가 다음 노트로 새면 영상이 엉뚱한 노트에 붙는다
  return <NoteDetail key={note.data.id} note={note.data} />
}
