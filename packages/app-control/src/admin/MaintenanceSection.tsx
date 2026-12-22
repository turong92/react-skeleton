import { Alert, Button, Field, Input, SectionCard, SwitchRow } from '@skeleton/ui'
import { useState, type FormEvent } from 'react'
import { appControlAdminErrorMessage, type AppControlAdminLabels } from './adminLabels'
import type { AdminMaintenance, AppControlAdminApi, MaintenanceInput } from './appControlAdminApi'
import { useAppControlAction } from './hooks'
import styles from './admin.module.css'

type Props = {
  api: Pick<AppControlAdminApi, 'basePath' | 'setMaintenance'>
  maintenance: AdminMaintenance
  writable: boolean
  labels: AppControlAdminLabels
}

const pad = (n: number) => String(n).padStart(2, '0')
/** ISO → `datetime-local` 칸의 값(내 시간대의 `YYYY-MM-DDTHH:mm`) */
const toLocalInput = (iso: string | null) => {
  if (!iso) return ''
  const d = new Date(iso)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

/** 점검 모드 — 스위치 · 안내 문구 · 끝 예정을 한 번에 저장한다(스위치만 눌러서는 저장되지 않는다) */
export function MaintenanceSection({ api, maintenance, writable, labels }: Props) {
  const t = labels.maintenance
  const save = useAppControlAction(api, (v: MaintenanceInput) => api.setMaintenance(v))
  const [enabled, setEnabled] = useState(maintenance.enabled)
  const [message, setMessage] = useState(maintenance.message ?? '')
  const [endsAt, setEndsAt] = useState(toLocalInput(maintenance.endsAt))

  const submit = (event: FormEvent) => {
    event.preventDefault()
    save.mutate({
      enabled,
      message: message.trim() || null,
      endsAt: endsAt ? new Date(endsAt).toISOString() : null,
    })
  }

  return (
    <SectionCard id="app-control-maintenance" title={t.title}>
      <form className={styles.form} aria-label={t.title} onSubmit={submit}>
        {save.isError && (
          <Alert tone="danger">{appControlAdminErrorMessage(save.error, labels)}</Alert>
        )}
        {save.isSuccess && <Alert tone="success">{labels.saved}</Alert>}
        <SwitchRow
          title={t.switchTitle}
          checked={enabled}
          disabled={!writable}
          onChange={setEnabled}
        />
        <div className={styles.fields}>
          <Field label={t.messageLabel}>
            {(control) => (
              <Input
                {...control}
                value={message}
                disabled={!writable}
                onChange={(e) => setMessage(e.target.value)}
              />
            )}
          </Field>
          <Field label={t.endsAtLabel} hint={t.endsAtHint}>
            {(control) => (
              <Input
                {...control}
                type="datetime-local"
                value={endsAt}
                disabled={!writable}
                onChange={(e) => setEndsAt(e.target.value)}
              />
            )}
          </Field>
        </div>
        {writable && (
          <div>
            <Button type="submit" loading={save.isPending} loadingLabel={labels.loading}>
              {labels.save}
            </Button>
          </div>
        )}
      </form>
    </SectionCard>
  )
}
