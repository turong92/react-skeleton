import { Alert, Badge, Button, Checkbox, Field, Input, SectionCard, SwitchRow } from '@skeleton/ui'
import { useState, type FormEvent } from 'react'
import { appControlAdminErrorMessage, type AppControlAdminLabels } from './adminLabels'
import type { AdminFlag, AppControlAdminApi, FlagInput } from './appControlAdminApi'
import { useAppControlAction } from './hooks'
import styles from './admin.module.css'

type Props = {
  api: Pick<AppControlAdminApi, 'basePath' | 'setFlag'>
  flags: AdminFlag[]
  writable: boolean
  labels: AppControlAdminLabels
  formatTime: (iso: string) => string
}

/** 스위치 목록(켜고 끄면 바로 저장) + 새 스위치 더하기. PUT 은 통째로 바꾸므로 끄고 켤 때 보임 여부 · 설명을 그대로 다시 보낸다 */
export function FlagsSection({ api, flags, writable, labels, formatTime }: Props) {
  const t = labels.flags
  const save = useAppControlAction(api, (v: { key: string; input: FlagInput }) =>
    api.setFlag(v.key, v.input),
  )
  const [key, setKey] = useState('')
  const [description, setDescription] = useState('')
  const [clientVisible, setClientVisible] = useState(false)

  const add = (event: FormEvent) => {
    event.preventDefault()
    const trimmed = key.trim()
    if (!trimmed) return
    save.mutate(
      {
        key: trimmed,
        input: { enabled: false, clientVisible, description: description.trim() || null },
      },
      {
        onSuccess: () => {
          setKey('')
          setDescription('')
          setClientVisible(false)
        },
      },
    )
  }

  return (
    <SectionCard id="app-control-flags" title={t.title}>
      <div className={styles.form}>
        {save.isError && (
          <Alert tone="danger">{appControlAdminErrorMessage(save.error, labels)}</Alert>
        )}
        {flags.length === 0 ? (
          <p className={styles.note}>{t.empty}</p>
        ) : (
          <ul className={styles.list}>
            {flags.map((flag) => (
              <li key={flag.key}>
                <SwitchRow
                  title={flag.key}
                  description={
                    <>
                      {flag.description && <span>{flag.description} </span>}
                      <Badge tone={flag.clientVisible ? 'info' : 'neutral'}>
                        {flag.clientVisible ? t.clientVisible : t.serverOnly}
                      </Badge>{' '}
                      <span className={styles.note}>
                        {t.updatedBy(flag.updatedBy, formatTime(flag.updatedAt))}
                      </span>
                    </>
                  }
                  checked={flag.enabled}
                  disabled={!writable}
                  busy={save.isPending && save.variables?.key === flag.key}
                  onChange={(enabled) =>
                    save.mutate({
                      key: flag.key,
                      input: {
                        enabled,
                        clientVisible: flag.clientVisible,
                        description: flag.description,
                      },
                    })
                  }
                />
              </li>
            ))}
          </ul>
        )}
        {writable && (
          <form className={styles.form} aria-label={t.add} onSubmit={add}>
            <div className={styles.fields}>
              <Field label={t.keyLabel}>
                {(control) => (
                  <Input
                    {...control}
                    value={key}
                    autoCapitalize="none"
                    spellCheck={false}
                    onChange={(e) => setKey(e.target.value)}
                  />
                )}
              </Field>
              <Field label={t.descriptionLabel}>
                {(control) => (
                  <Input
                    {...control}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                  />
                )}
              </Field>
            </div>
            <Checkbox
              label={t.clientVisibleLabel}
              checked={clientVisible}
              onChange={(e) => setClientVisible(e.target.checked)}
            />
            <div>
              <Button
                type="submit"
                variant="secondary"
                disabled={!key.trim()}
                loading={save.isPending && save.variables?.key === key.trim()}
                loadingLabel={labels.loading}
              >
                {t.addAction}
              </Button>
            </div>
          </form>
        )}
      </div>
    </SectionCard>
  )
}
