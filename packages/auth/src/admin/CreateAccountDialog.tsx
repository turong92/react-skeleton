import { ApiRequestError } from '@skeleton/api-client'
import { Alert, Button, Dialog, Field, Input } from '@skeleton/ui'
import { useId, useState, type FormEvent } from 'react'
import { PasswordField } from '../screens/PasswordField'
import { authErrorMessage } from '../screens/errors'
import type { AuthLabels } from '../screens/labels'
import styles from '../screens/auth.module.css'
import type { CreateAdminAccountInput } from './adminApi'

/** 409(중복·차단) · 400(이메일 모양·비밀번호 정책) · 403(권한)은 이 화면의 말로, 나머지는 공통 문구로 */
function createErrorMessage(error: unknown, labels: AuthLabels): string {
  if (error instanceof ApiRequestError) {
    const { status } = error.apiError
    if (status === 409) return labels.adminCreateTaken
    if (status === 403) return labels.adminCreateForbidden
    if (status === 400) return labels.adminCreateInvalid
  }
  return authErrorMessage(error, labels).message
}

/** 운영자가 비밀번호 계정을 만든다. 서버가 거절하면 창을 닫지 않고 이유를 창 안에서 말한다 */
export function CreateAccountDialog({
  labels,
  onCreate,
  onClose,
}: {
  labels: AuthLabels
  onCreate: (input: CreateAdminAccountInput) => Promise<unknown>
  onClose: () => void
}) {
  const formId = useId()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const ready = email.trim() !== '' && password !== ''

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (!ready || busy) return
    setBusy(true)
    setError(null)
    try {
      await onCreate({ email: email.trim(), password })
    } catch (caught) {
      setError(createErrorMessage(caught, labels))
      setBusy(false)
    }
  }

  return (
    <Dialog
      open
      onClose={onClose}
      title={labels.adminCreateOpen}
      closeLabel={labels.dialogClose}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={busy}>
            {labels.cancel}
          </Button>
          <Button
            type="submit"
            form={formId}
            disabled={!ready}
            loading={busy}
            loadingLabel={labels.submitting}
          >
            {labels.adminCreateSubmit}
          </Button>
        </>
      }
    >
      <form id={formId} className={styles.stack} onSubmit={submit} noValidate>
        {error && <Alert tone="danger">{error}</Alert>}
        <Field label={labels.email} required>
          {(control) => (
            <Input
              {...control}
              type="email"
              autoComplete="off"
              value={email}
              maxLength={320}
              onChange={(event) => setEmail(event.target.value)}
            />
          )}
        </Field>
        <PasswordField
          label={labels.password}
          value={password}
          onChange={setPassword}
          labels={labels}
          autoComplete="new-password"
        />
      </form>
    </Dialog>
  )
}
