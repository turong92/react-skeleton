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
import type { DashboardMetric, DashboardTargetInput, DashboardTargetLine } from './types'

export type TargetDialogProps = {
  /** 목표를 넣을 타일 - null 이면 닫혀 있다 */
  metric: DashboardMetric | null
  /** 그 타일의 저장된 목표(`GET targets`) - 개요의 `target` 은 통화가 어긋나면 비어서, 있으면 이것으로 채운다 */
  saved?: DashboardTargetLine | null
  onClose: () => void
  /** `PUT targets/{key}` - 400 으로 실패하면 칸 오류, 다른 실패는 위에 안내 */
  onSave: (metricKey: string, input: DashboardTargetInput) => Promise<unknown>
  /** `DELETE targets/{key}` */
  onRemove: (metricKey: string) => Promise<unknown>
  labels: Pick<DashboardLabels, 'target' | 'metrics'>
}

const CURRENCY = /^[A-Z]{3}$/

/** 돈 타일의 통화 - 저장된 목표 → 개요의 목표 → 타일의 첫 통화. 모두 없으면(새 앱) null: 통화 칸을 받는다 */
function knownCurrency(metric: DashboardMetric, saved: DashboardTargetLine | null | undefined) {
  if (metric.unit !== 'MONEY') return null
  return saved?.currency ?? metric.target?.value.currency ?? metric.value?.[0]?.currency ?? null
}

function initialText(metric: DashboardMetric, saved: DashboardTargetLine | null | undefined) {
  const perDay = saved?.perDay ?? metric.target?.perDay
  if (perDay === undefined) return ''
  const currency = knownCurrency(metric, saved)
  return minorToInput(perDay, currency ? fractionDigits(currency) : 0)
}

/**
 * 하루 목표 입력 - 돈은 통화의 큰 단위(원 · 달러)로 받아 최소 단위로 보낸다. 통화를 아직 모르면 통화 칸도 받는다.
 * 있는 목표(저장된 줄 또는 개요의 `target`)는 채워서 열고 「지우기」가 보인다.
 */
export function TargetDialog({
  metric,
  saved,
  onClose,
  onSave,
  onRemove,
  labels,
}: TargetDialogProps) {
  const [text, setText] = useState('')
  const [currencyText, setCurrencyText] = useState('')
  const [problem, setProblem] = useState<'invalid' | 'currency' | 'failed' | null>(null)
  const [busy, setBusy] = useState(false)
  const formId = useId()
  // 열 때 · 저장된 줄이 늦게 도착할 때 칸을 다시 채운다 - 같은 타일에서 칸을 이미 건드렸으면 적던 값을 둔다
  const resetKey = metric
    ? `${metric.key}|${saved?.updatedAt ?? ''}|${metric.target?.perDay ?? ''}`
    : null
  const [seenKey, setSeenKey] = useState<string | null>(null)
  const [seenMetric, setSeenMetric] = useState<string | null>(null)
  const [touched, setTouched] = useState(false)
  if (resetKey !== seenKey) {
    setSeenKey(resetKey)
    setSeenMetric(metric?.key ?? null)
    if (metric && (metric.key !== seenMetric || !touched)) {
      setText(initialText(metric, saved))
      setCurrencyText('')
      setProblem(null)
      setTouched(false)
    }
  }

  const known = metric ? knownCurrency(metric, saved) : null
  const askCurrency = metric?.unit === 'MONEY' && known === null
  const currency = known ?? (askCurrency ? currencyText.trim().toUpperCase() : null)
  // 돈이 아니면(또는 통화를 아직 못 적었으면) 정수(0자리)
  const digits = currency && CURRENCY.test(currency) ? fractionDigits(currency) : 0
  const hasSaved = saved != null || metric?.target != null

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
    if (!metric) return
    if (askCurrency && !(currency && CURRENCY.test(currency))) {
      setProblem('currency')
      return
    }
    const parsed = parseAmountInput(text, digits)
    // 서버도 0 이하를 거절한다(TARGET_INVALID) - 보내기 전에 같은 칸 오류로
    if (parsed.kind !== 'ok' || parsed.minor <= 0) {
      setProblem('invalid')
      return
    }
    const perDay = parsed.minor
    const key = metric.key
    void run(() => onSave(key, currency ? { perDay, currency } : { perDay }))
  }

  return (
    <Dialog
      open={metric !== null}
      onClose={onClose}
      title={metric ? labels.target.dialogTitle(labels.metrics[metric.key] ?? metric.label) : ''}
      closeLabel={labels.target.cancel}
      footer={
        metric && (
          <>
            {hasSaved && (
              <Button
                variant="danger"
                disabled={busy}
                onClick={() => void run(() => onRemove(metric.key))}
              >
                {labels.target.remove}
              </Button>
            )}
            <Button variant="secondary" onClick={onClose} disabled={busy}>
              {labels.target.cancel}
            </Button>
            <Button type="submit" form={formId} variant="primary" loading={busy}>
              {labels.target.save}
            </Button>
          </>
        )
      }
    >
      {metric && (
        <form id={formId} onSubmit={submit} noValidate>
          {problem === 'failed' && <Alert tone="danger">{labels.target.failed}</Alert>}
          {askCurrency && (
            <Field
              label={labels.target.currency}
              error={problem === 'currency' ? labels.target.currencyInvalid : undefined}
            >
              {(control) => (
                <Input
                  {...control}
                  autoComplete="off"
                  maxLength={3}
                  value={currencyText}
                  onChange={(event) => {
                    setTouched(true)
                    setCurrencyText(event.target.value)
                  }}
                />
              )}
            </Field>
          )}
          <Field
            label={labels.target.perDay(known)}
            hint={labels.target.hint}
            error={problem === 'invalid' ? labels.target.invalid : undefined}
          >
            {(control) => (
              <Input
                {...control}
                inputMode={digits > 0 ? 'decimal' : 'numeric'}
                autoComplete="off"
                value={text}
                onChange={(event) => {
                  setTouched(true)
                  setText(event.target.value)
                }}
              />
            )}
          </Field>
        </form>
      )}
    </Dialog>
  )
}
