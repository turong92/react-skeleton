import { ApiRequestError } from '@skeleton/api-client'
import {
  Alert,
  Button,
  Dialog,
  Field,
  fractionDigits,
  Input,
  minorToInput,
  parseAmountInput,
} from '@skeleton/ui'
import { useId, useState, type FormEvent } from 'react'
import type { DashboardLabels } from './labels'
import type { DashboardMetric, DashboardTargetInput } from './types'

export type TargetDialogProps = {
  /** 목표를 넣을 타일 - null 이면 닫혀 있다 */
  metric: DashboardMetric | null
  onClose: () => void
  /** `PUT targets/{key}` - 400 으로 실패하면 칸 오류, 다른 실패는 위에 안내 */
  onSave: (metricKey: string, input: DashboardTargetInput) => Promise<unknown>
  /** `DELETE targets/{key}` */
  onRemove: (metricKey: string) => Promise<unknown>
  labels?: Pick<DashboardLabels, 'target' | 'metrics'>
}

/**
 * 하루 목표 입력 - 돈은 통화의 큰 단위(원 · 달러)로 받아 최소 단위로 보낸다. 통화는 타일의 첫 통화(목표가 있으면 그 통화).
 * 있는 목표는 채워서 열고 「지우기」가 보인다.
 */
export function TargetDialog({ metric, onClose, onSave, onRemove, labels }: TargetDialogProps) {
  return (
    <Dialog
      open={metric !== null}
      onClose={onClose}
      title={
        metric && labels
          ? labels.target.dialogTitle(labels.metrics[metric.key] ?? metric.label)
          : ''
      }
      closeLabel={labels?.target.cancel}
    >
      {metric && labels && (
        <TargetForm
          key={metric.key}
          metric={metric}
          onClose={onClose}
          onSave={onSave}
          onRemove={onRemove}
          labels={labels}
        />
      )}
    </Dialog>
  )
}

function TargetForm({
  metric,
  onClose,
  onSave,
  onRemove,
  labels,
}: Omit<TargetDialogProps, 'metric' | 'labels'> & {
  metric: DashboardMetric
  labels: NonNullable<TargetDialogProps['labels']>
}) {
  const currency =
    metric.unit === 'MONEY'
      ? (metric.target?.value.currency ?? metric.value?.[0]?.currency ?? null)
      : null
  // 돈이 아니면 정수(0자리)
  const digits = currency ? fractionDigits(currency) : 0
  const [text, setText] = useState(() =>
    metric.target ? minorToInput(metric.target.perDay, digits) : '',
  )
  const [problem, setProblem] = useState<'invalid' | 'failed' | null>(null)
  const [busy, setBusy] = useState(false)
  const formId = useId()

  async function run(action: () => Promise<unknown>) {
    setBusy(true)
    setProblem(null)
    try {
      await action()
      onClose()
    } catch (error) {
      setProblem(
        error instanceof ApiRequestError && error.apiError.status === 400 ? 'invalid' : 'failed',
      )
    } finally {
      setBusy(false)
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    const parsed = parseAmountInput(text, digits)
    // 서버도 0 이하를 거절한다(TARGET_INVALID) - 보내기 전에 같은 칸 오류로
    if (parsed.kind !== 'ok' || parsed.minor <= 0) {
      setProblem('invalid')
      return
    }
    const perDay = parsed.minor
    void run(() => onSave(metric.key, currency ? { perDay, currency } : { perDay }))
  }

  return (
    <form id={formId} onSubmit={submit} noValidate>
      {problem === 'failed' && <Alert tone="danger">{labels.target.failed}</Alert>}
      <Field
        label={labels.target.perDay(currency)}
        hint={labels.target.hint}
        error={problem === 'invalid' ? labels.target.invalid : undefined}
      >
        {(control) => (
          <Input
            {...control}
            inputMode={digits > 0 ? 'decimal' : 'numeric'}
            autoComplete="off"
            value={text}
            onChange={(event) => setText(event.target.value)}
          />
        )}
      </Field>
      <div>
        {metric.target && (
          <Button
            type="button"
            variant="danger"
            disabled={busy}
            onClick={() => void run(() => onRemove(metric.key))}
          >
            {labels.target.remove}
          </Button>
        )}
        <Button type="button" variant="ghost" onClick={onClose}>
          {labels.target.cancel}
        </Button>
        <Button type="submit" loading={busy}>
          {labels.target.save}
        </Button>
      </div>
    </form>
  )
}
