import { Alert, Button, EmptyState, Field, FilterBar, Select, Skeleton, Table } from '@skeleton/ui'
import { useState } from 'react'
import type { ScreeningAdminApi } from '../screeningApi'
import type { ScreeningStat } from '../types'
import { isToolOff, mergeScreeningLabels } from './errors'
import { SCREENING_STAT_DAYS, useScreeningStats } from './hooks'
import type { ScreeningLabels } from './labels'
import styles from './admin.module.css'

export type AdminScreeningStatsProps = {
  api: Pick<ScreeningAdminApi, 'basePath' | 'stats'>
  labels?: Partial<ScreeningLabels>
}

/** 검수 통계 - 날 · 종류 · 낱말마다 걸린 수의 표, 기간(7 · 30 · 90일)을 고른다. 백엔드 `screening.read` */
export function AdminScreeningStats({ api, labels: given }: AdminScreeningStatsProps) {
  const labels = mergeScreeningLabels(given)
  const t = labels.stats
  const [days, setDays] = useState<number>(SCREENING_STAT_DAYS[0])
  const list = useScreeningStats(api, days)

  return (
    <div className={styles.page}>
      <FilterBar label={t.caption}>
        <Field label={t.period} labelHidden>
          {(control) => (
            <Select
              {...control}
              value={days}
              onChange={(event) => setDays(Number(event.target.value))}
            >
              {SCREENING_STAT_DAYS.map((d) => (
                <option key={d} value={d}>
                  {t.periodOption(d)}
                </option>
              ))}
            </Select>
          )}
        </Field>
      </FilterBar>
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
        <Table<ScreeningStat>
          caption={t.caption}
          rows={list.data}
          rowKey={(row) => `${row.day}/${row.kind}/${row.term}`}
          empty={<EmptyState title={t.empty} headingLevel={2} />}
          columns={[
            { key: 'day', header: t.columns.day, rowHeader: true, render: (row) => row.day },
            { key: 'kind', header: t.columns.kind, render: (row) => row.kind },
            { key: 'term', header: t.columns.term, render: (row) => row.term },
            { key: 'count', header: t.columns.count, align: 'end', render: (row) => row.count },
          ]}
        />
      )}
    </div>
  )
}
