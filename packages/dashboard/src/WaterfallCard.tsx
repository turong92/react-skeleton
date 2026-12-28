import { Tabs } from '@skeleton/ui'
import type { ReactNode } from 'react'
import { WaterfallBars } from './charts/WaterfallBars'
import type { DashboardLabels } from './labels'
import { statusMessage } from './statusMessage'
import { StatusNotice } from './StatusNotice'
import type { DashboardWaterfall } from './types'
import styles from './FunnelCard.module.css'

export type WaterfallCardProps = {
  waterfall: DashboardWaterfall
  locale?: string
  labels: DashboardLabels
  /** 「결제 내역」 링크 - 앱 라우터 링크로 바꿀 때(기본은 `<a href>`) */
  renderLink?: (href: string, children: ReactNode, className: string) => ReactNode
}

/**
 * 매출 계단 카드 - 할인 전 금액에서 정산받을 돈까지 계단(`WaterfallBars`). 통화가 둘 이상이면 더하지 않고 탭으로 나눈다.
 * 계산을 못 했으면 막대 자리에 안내만.
 */
export function WaterfallCard({
  waterfall,
  locale,
  labels,
  renderLink = (href, children, className) => (
    <a href={href} className={className}>
      {children}
    </a>
  ),
}: WaterfallCardProps) {
  const notice = statusMessage(waterfall.status, 'db', labels)
  const bars = (bridge: DashboardWaterfall['currencies'][number]) => (
    <WaterfallBars bridge={bridge} labels={labels} locale={locale} />
  )
  return (
    <article className={styles.card} aria-label={labels.waterfall.title}>
      <header className={styles.head}>
        <h3 className={styles.title}>{labels.waterfall.title}</h3>
        <span className={styles.hint}>{labels.waterfall.hint}</span>
        {waterfall.link && renderLink(waterfall.link, labels.waterfall.details, styles.hint)}
      </header>
      {notice ? (
        <StatusNotice message={notice} />
      ) : waterfall.currencies.length === 0 ? (
        <StatusNotice message={labels.waterfall.empty} />
      ) : waterfall.currencies.length === 1 ? (
        bars(waterfall.currencies[0])
      ) : (
        <Tabs
          aria-label={labels.waterfall.tabs}
          items={waterfall.currencies.map((bridge) => ({
            id: bridge.currency,
            label: bridge.currency,
            content: bars(bridge),
          }))}
        />
      )}
    </article>
  )
}
