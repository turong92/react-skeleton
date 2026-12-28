import { FlowDiagram } from './charts/FlowDiagram'
import type { DashboardLabels } from './labels'
import { StatusNotice } from './StatusNotice'
import type { DashboardFlow } from './types'
import styles from './FunnelCard.module.css'

export type FlowCardProps = {
  flow: DashboardFlow
  locale?: string
  labels: DashboardLabels
}

/**
 * 유입 흐름도 카드 - 가입한 사람이 어디서 와서(출처) 어디까지 갔는지(`FlowDiagram`). 머리에 누구만 세는지 한계 문구.
 * 너무 커서 못 셌거나(`TOO_LARGE`) 실패했으면(`ERROR`) 그림 자리에 안내만, 띠가 없으면 빈 안내.
 */
export function FlowCard({ flow, locale, labels }: FlowCardProps) {
  const notice =
    flow.status === 'TOO_LARGE'
      ? labels.flow.tooLarge
      : flow.status === 'ERROR'
        ? labels.status.error
        : flow.links.some((l) => l.value > 0)
          ? null
          : labels.flow.empty
  return (
    <article className={styles.card} aria-label={labels.flow.title}>
      <header className={styles.head}>
        <h3 className={styles.title}>{labels.flow.title}</h3>
        <span className={styles.hint}>{labels.flow.hint}</span>
      </header>
      {notice ? (
        <StatusNotice message={notice} />
      ) : (
        <FlowDiagram flow={flow} labels={labels} locale={locale} />
      )}
    </article>
  )
}
