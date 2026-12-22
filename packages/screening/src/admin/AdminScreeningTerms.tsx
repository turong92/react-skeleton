import {
  Alert,
  Button,
  EmptyState,
  Field,
  FilterBar,
  Input,
  Select,
  Skeleton,
  Table,
} from '@skeleton/ui'
import { useState, type FormEvent } from 'react'
import { allowAll, SCREENING_PERMISSIONS, type CanFn } from '../permissions'
import type { ScreeningAdminApi } from '../screeningApi'
import type { ScreeningTerm, TermRef } from '../types'
import { isToolOff, mergeScreeningLabels, screeningErrorMessage } from './errors'
import { useScreeningMutation, useScreeningTerms } from './hooks'
import type { ScreeningLabels } from './labels'
import styles from './admin.module.css'

export type AdminScreeningTermsProps = {
  api: Pick<ScreeningAdminApi, 'basePath' | 'terms' | 'addTerm' | 'removeTerm'>
  /** 권한 질문 - 더하기 칸과 빼기 단추를 숨긴다(`screening.manage`, 서버가 다시 판정한다). 기본 모두 허용 */
  can?: CanFn
  labels?: Partial<ScreeningLabels>
}

/**
 * 금칙어 사전 - 종류로 거르고(읽어 온 사전 안에서) 낱말을 더하고 뺀다. 더하기가 400(길이 · 종류 이름 모양)이면 안내하고
 * 입력은 그대로 둔다. 백엔드 `screening.read` · `screening.manage`
 */
export function AdminScreeningTerms({
  api,
  can = allowAll,
  labels: given,
}: AdminScreeningTermsProps) {
  const labels = mergeScreeningLabels(given)
  const t = labels.terms
  const list = useScreeningTerms(api)
  const add = useScreeningMutation<TermRef>(api, (ref) => api.addTerm(ref))
  const remove = useScreeningMutation<TermRef>(api, (ref) => api.removeTerm(ref))
  const [kindFilter, setKindFilter] = useState('')
  const [kind, setKind] = useState('')
  const [term, setTerm] = useState('')
  const [tried, setTried] = useState(false)
  const [failure, setFailure] = useState<unknown>(null)
  const manage = can(SCREENING_PERMISSIONS.manage)
  const all = list.data ?? []
  const kinds = [...new Set(all.map((row) => row.kind))].sort()
  const rows = kindFilter ? all.filter((row) => row.kind === kindFilter) : all
  const busy = add.isPending || remove.isPending

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (!kind.trim() || !term.trim()) {
      setTried(true)
      return
    }
    setTried(false)
    setFailure(null)
    add.mutate(
      { kind: kind.trim(), term: term.trim() },
      {
        onSuccess: () => setTerm(''),
        onError: setFailure,
      },
    )
  }
  const drop = (row: ScreeningTerm) => {
    setFailure(null)
    remove.mutate({ kind: row.kind, term: row.term }, { onError: setFailure })
  }

  return (
    <div className={styles.page}>
      {manage && (
        <form className={styles.toolbar} onSubmit={submit}>
          <Field label={t.addKind} error={tried && !kind.trim() ? t.emptyInput : undefined}>
            {(control) => (
              <Input {...control} value={kind} onChange={(event) => setKind(event.target.value)} />
            )}
          </Field>
          <Field label={t.addTerm} error={tried && !term.trim() ? t.emptyInput : undefined}>
            {(control) => (
              <Input {...control} value={term} onChange={(event) => setTerm(event.target.value)} />
            )}
          </Field>
          <Button type="submit" loading={add.isPending} loadingLabel={labels.loading}>
            {t.add}
          </Button>
        </form>
      )}
      {failure !== null && <Alert tone="danger">{screeningErrorMessage(failure, labels)}</Alert>}
      {list.isPending ? (
        <Skeleton label={labels.loading} />
      ) : list.isError ? (
        <Alert
          tone="danger"
          action={
            isToolOff(list.error) ? undefined : (
              <Button variant="secondary" size="sm" onClick={() => void list.refetch()}>
                {labels.retry}
              </Button>
            )
          }
        >
          {isToolOff(list.error) ? labels.errors.notEnabled : labels.loadFailed}
        </Alert>
      ) : (
        <>
          <FilterBar label={t.caption}>
            <Field label={t.filter} labelHidden>
              {(control) => (
                <Select
                  {...control}
                  value={kindFilter}
                  onChange={(event) => setKindFilter(event.target.value)}
                >
                  <option value="">{t.allKinds}</option>
                  {kinds.map((k) => (
                    <option key={k} value={k}>
                      {k}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
          </FilterBar>
          <Table<ScreeningTerm>
            caption={t.caption}
            rows={rows}
            rowKey={(row) => `${row.kind}/${row.normalized}`}
            empty={<EmptyState title={t.empty} headingLevel={2} />}
            columns={[
              { key: 'kind', header: t.columns.kind, rowHeader: true, render: (row) => row.kind },
              { key: 'term', header: t.columns.term, render: (row) => row.term },
              {
                key: 'normalized',
                header: t.columns.normalized,
                render: (row) => row.normalized,
              },
              ...(manage
                ? [
                    {
                      key: 'actions',
                      header: t.columns.actions,
                      render: (row: ScreeningTerm) => (
                        <Button
                          variant="secondary"
                          size="sm"
                          disabled={busy}
                          aria-label={t.removeTitle(row.kind, row.term)}
                          onClick={() => drop(row)}
                        >
                          {t.remove}
                        </Button>
                      ),
                    },
                  ]
                : []),
            ]}
          />
        </>
      )}
    </div>
  )
}
