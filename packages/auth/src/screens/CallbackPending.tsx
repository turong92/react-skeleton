import { Spinner } from '@skeleton/ui'
import { AuthLayout } from './AuthLayout'
import styles from './auth.module.css'
import { mergeLabels, type AuthLabels } from './labels'

/** 콜백을 처리하는 동안 — 콜백 화면의 파일을 받는 동안에도 같은 그림이라 이어져 보인다 */
export function CallbackPending({ labels: given }: { labels?: Partial<AuthLabels> }) {
  const labels = mergeLabels(given)
  return (
    <AuthLayout title={labels.signInTitle}>
      <div className={styles.row} aria-live="polite">
        <Spinner label={labels.callbackChecking} />
        <span>{labels.callbackChecking}</span>
      </div>
    </AuthLayout>
  )
}
