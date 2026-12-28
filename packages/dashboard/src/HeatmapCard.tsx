import { Select } from '@skeleton/ui'
import { useState } from 'react'
import type { DashboardApi } from './api'
import { HeatGrid } from './charts/HeatGrid'
import { seenWeekdays } from './charts/heat'
import { useHeatmap } from './hooks'
import type { DashboardLabels } from './labels'
import { Provenance } from './Provenance'
import { statusMessage } from './statusMessage'
import { StatusNotice } from './StatusNotice'
import type { DashboardMetric, DateSpan } from './types'
import styles from './HeatmapCard.module.css'

export type HeatmapCardProps = {
  api: DashboardApi
  span: DateSpan
  /** 고를 수 있는 타일 - 개요의 `hourly` 타일(타일 순서대로, 처음 것이 기본) */
  metrics: DashboardMetric[]
  zone: string
  includesToday: boolean
  now?: number
  locale?: string
  labels: DashboardLabels
}

/** 요일 × 시간 히트맵 카드 - 시간별 지표 하나를 골라 `GET heatmap/{key}` 의 판을 칠한다. `OK` 가 아니면 판 대신 안내 */
export function HeatmapCard({
  api,
  span,
  metrics,
  zone,
  includesToday,
  now,
  locale,
  labels,
}: HeatmapCardProps) {
  const [picked, setPicked] = useState<string | null>(null)
  const metric = metrics.find((m) => m.key === picked) ?? metrics[0]
  const query = useHeatmap(api, metric.key, span)
  const data = query.data
  const name = (m: DashboardMetric) => labels.metrics[m.key] ?? m.label
  const message = query.isError
    ? labels.status.error
    : data
      ? statusMessage(data.status, metric.source, labels)
      : null
  return (
    <article className={styles.card} aria-label={labels.heatmap.title}>
      <div className={styles.head}>
        <h3 className={styles.title}>{labels.heatmap.title}</h3>
        <Select
          className={styles.metric}
          aria-label={labels.heatmap.metric}
          value={metric.key}
          onChange={(event) => setPicked(event.target.value)}
        >
          {metrics.map((m) => (
            <option key={m.key} value={m.key}>
              {name(m)}
            </option>
          ))}
        </Select>
        <p className={styles.printOnly}>{name(metric)}</p>
      </div>
      {message ? (
        <StatusNotice message={message} />
      ) : (
        // 받는 동안에도 틀(빈 칸)부터 그린다 - 툴팁 · 표는 판이 온 뒤에
        <div aria-busy={!data}>
          <HeatGrid
            totals={data?.totals}
            hours={data?.hours}
            caption={labels.heatmap.caption(name(metric))}
            locale={locale}
            labels={labels}
          />
          {data && seenWeekdays(data.hours) < 7 && (
            <p className={styles.hint}>{labels.heatmap.shortRange}</p>
          )}
        </div>
      )}
      {data && (
        <Provenance
          source={metric.source}
          status={data.status}
          freshness={data.freshness}
          includesToday={includesToday}
          now={now}
          zone={zone}
          locale={locale}
          labels={labels}
        />
      )}
    </article>
  )
}
