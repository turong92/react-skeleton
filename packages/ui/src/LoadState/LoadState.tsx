import { Alert } from '../Alert/Alert'
import { Button } from '../Button/Button'
import { Skeleton } from '../Skeleton/Skeleton'

export type LoadStateLabels = {
  /** 불러오는 동안의 낭독 이름 */
  loading: string
  failed: string
  retry: string
  /** 서버에서 이 기능이 꺼져 있을 때(`off`) */
  off: string
}

export type LoadStateProps = {
  /** 불러오는 중 — 아니면 실패로 보고 오류 띠를 그린다 */
  loading: boolean
  /** 서버에서 기능이 꺼져 있다 — 다시 시도해도 같으므로 단추를 그리지 않는다 */
  off?: boolean
  onRetry: () => void
  labels: LoadStateLabels
}

/** 목록이 아직 없을 때의 자리 — 불러오는 중 · 실패(다시 시도) · 꺼짐. 데이터가 있으면 그리지 않는다 */
export function LoadState({ loading, off = false, onRetry, labels }: LoadStateProps) {
  if (loading) return <Skeleton label={labels.loading} />
  return (
    <Alert
      tone="danger"
      action={
        off ? undefined : (
          <Button variant="secondary" size="sm" onClick={onRetry}>
            {labels.retry}
          </Button>
        )
      }
    >
      {off ? labels.off : labels.failed}
    </Alert>
  )
}
