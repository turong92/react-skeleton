import { ApiRequestError } from '@skeleton/api-client'
import {
  Alert,
  Button,
  Dialog,
  Field,
  FormProblems,
  Input,
  useSubmitAttempt,
  type FormProblem,
} from '@skeleton/ui'
import { useId, useState, type FormEvent } from 'react'
import { violationsOf } from '../account/passwordRules'
import type { AdminAccount, PasswordViolation } from '../account/types'
import { PasswordField } from '../screens/PasswordField'
import { authErrorMessage } from '../screens/errors'
import type { AuthLabels } from '../screens/labels'
import styles from '../screens/auth.module.css'
import type { CreateAdminAccountInput } from './adminApi'

/** 409(중복·차단) · 403(권한)은 이 화면의 말로, 400 은 규칙 목록 또는 일반 안내, 나머지는 공통 문구로 */
function createErrorMessage(error: unknown, labels: AuthLabels): string {
  if (error instanceof ApiRequestError) {
    const { status } = error.apiError
    if (status === 409) return labels.adminCreateTaken
    if (status === 403) return labels.adminCreateForbidden
    if (status === 400) return labels.adminCreateInvalid
  }
  return authErrorMessage(error, labels).message
}

/**
 * 운영자가 비밀번호 계정을 만든다. 서버가 거절하면 창을 닫지 않고 이유를 창 안에서 말한다.
 * 만들기에 성공하면 곧바로 `onListChanged` 를 부르고 비밀번호를 비운다. 뒷일(`afterCreate`)이 실패하면 계정은 이미 있다고 따로 알리고,
 * 다시 누르면 뒷일만 다시 한다(계정을 또 만들지 않는다)
 */
export function CreateAccountDialog({
  labels,
  create,
  afterCreate,
  onListChanged,
  onClose,
}: {
  labels: AuthLabels
  create: (input: CreateAdminAccountInput) => Promise<AdminAccount>
  afterCreate?: (account: AdminAccount) => void | Promise<void>
  onListChanged: () => void
  onClose: () => void
}) {
  const formId = useId()
  const ids = { email: `${formId}-email`, password: `${formId}-password` }
  const attempt = useSubmitAttempt()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [created, setCreated] = useState<AdminAccount | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [violations, setViolations] = useState<PasswordViolation[]>([])

  const emailProblem = !email.trim()
    ? labels.problemEmailMissing
    : !/^[^\s@]+@[^\s@]+$/.test(email.trim())
      ? labels.problemEmailInvalid
      : undefined
  const passwordProblem = password === '' ? labels.problemPasswordMissing : undefined
  const problems: FormProblem[] = [
    ...(emailProblem ? [{ key: 'email', message: emailProblem, target: ids.email }] : []),
    ...(passwordProblem
      ? [{ key: 'password', message: passwordProblem, target: ids.password }]
      : []),
    ...violations.map((code) => ({
      key: `violation-${code}`,
      message: labels.passwordRule[code],
      target: ids.password,
    })),
  ]

  async function runAfterCreate(account: AdminAccount) {
    try {
      await afterCreate?.(account)
      onClose()
    } catch {
      setError(labels.adminCreateFollowUpFailed)
      setBusy(false)
    }
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (busy) return
    setError(null)
    if (created) {
      setBusy(true)
      return runAfterCreate(created)
    }
    if (emailProblem || passwordProblem)
      return attempt.fail(emailProblem ? ids.email : ids.password)
    setBusy(true)
    setViolations([])
    let made: AdminAccount
    try {
      made = await create({ email: email.trim(), password })
    } catch (caught) {
      const found = violationsOf(caught)
      if (found.length > 0) {
        setViolations(found)
        attempt.fail(ids.password)
      } else setError(createErrorMessage(caught, labels))
      setBusy(false)
      return
    }
    setCreated(made)
    setPassword('')
    onListChanged()
    await runAfterCreate(made)
  }

  return (
    <Dialog
      open
      onClose={onClose}
      dismissible={!busy}
      title={labels.adminCreateOpen}
      closeLabel={labels.dialogClose}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={busy}>
            {labels.cancel}
          </Button>
          <Button type="submit" form={formId} loading={busy} loadingLabel={labels.submitting}>
            {created ? labels.adminCreateRetry : labels.adminCreateSubmit}
          </Button>
        </>
      }
    >
      <form id={formId} className={styles.stack} onSubmit={submit} noValidate>
        {error && <Alert tone="danger">{error}</Alert>}
        {!created && (
          <>
            <Field
              id={ids.email}
              label={labels.email}
              required
              error={attempt.attempted ? emailProblem : undefined}
            >
              {(control) => (
                <Input
                  {...control}
                  type="email"
                  autoComplete="off"
                  value={email}
                  maxLength={254}
                  onChange={(event) => setEmail(event.target.value)}
                />
              )}
            </Field>
            <PasswordField
              id={ids.password}
              label={labels.password}
              value={password}
              onChange={(next) => {
                setPassword(next)
                setViolations([])
              }}
              labels={labels}
              autoComplete="new-password"
              error={
                attempt.attempted
                  ? (passwordProblem ??
                    (violations.length > 0 ? labels.adminCreateInvalid : undefined))
                  : undefined
              }
            />
            <FormProblems
              title={labels.formProblemsTitle}
              problems={attempt.attempted ? problems : []}
            />
          </>
        )}
      </form>
    </Dialog>
  )
}
