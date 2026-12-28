import type { ReactNode } from 'react'
import type { DashboardApi } from './api'
import { AppStatsCard } from './AppStatsCard'
import { FlowCard } from './FlowCard'
import { FunnelCard } from './FunnelCard'
import { HeatmapCard } from './HeatmapCard'
import type { DashboardLabels } from './labels'
import { RankingCard } from './RankingCard'
import { ReturningCard } from './ReturningCard'
import type { DashboardOverview, DashboardRanking, DateSpan } from './types'
import { WaterfallCard, type WaterfallCardProps } from './WaterfallCard'

/** 카드 키(`layout.ts`) → 카드 몸통에 넘길 것. 새 카드는 여기에 키 하나를 더한다 */
export type CardContext = {
  api: DashboardApi
  span: DateSpan
  data: DashboardOverview
  groups: Map<string, DashboardRanking[]>
  returningRanking: DashboardRanking | null
  onViewAll: (ranking: DashboardRanking) => void
  zone: string
  includesToday: boolean
  now: number
  locale?: string
  labels: DashboardLabels
  renderLink?: WaterfallCardProps['renderLink']
}

const WIDE_CARDS = ['waterfall', 'flow', 'funnel', 'heatmap', 'app']

/** 넓은 카드(한 줄을 다 쓴다) */
export const isWideCard = (key: string) => WIDE_CARDS.includes(key)

export function cardName(key: string, labels: DashboardLabels): string {
  if (key === 'waterfall') return labels.waterfall.title
  if (key === 'flow') return labels.flow.title
  if (key === 'funnel') return labels.funnel.title
  if (key === 'heatmap') return labels.heatmap.title
  if (key === 'returning') return labels.returning.title
  if (key === 'app') return labels.app.title
  const group = key.replace('rankings.', '')
  return labels.groups[group] ?? group
}

export function cardBody(key: string, ctx: CardContext): ReactNode {
  const { api, span, data, groups, returningRanking, onViewAll, renderLink, ...common } = ctx
  if (key === 'waterfall')
    return (
      <WaterfallCard
        waterfall={data.waterfall!}
        locale={common.locale}
        labels={common.labels}
        renderLink={renderLink}
      />
    )
  if (key === 'flow')
    return <FlowCard flow={data.flow!} locale={common.locale} labels={common.labels} />
  if (key === 'funnel')
    return <FunnelCard funnel={data.funnel!} locale={common.locale} labels={common.labels} />
  if (key === 'heatmap')
    return (
      <HeatmapCard
        api={api}
        span={span}
        metrics={data.metrics.filter((m) => m.hourly)}
        {...common}
      />
    )
  if (key === 'returning') return <ReturningCard ranking={returningRanking!} {...common} />
  if (key === 'app')
    return <AppStatsCard rankings={groups.get('app') ?? []} onViewAll={onViewAll} {...common} />
  const group = key.replace('rankings.', '')
  return (
    <RankingCard
      group={group}
      rankings={groups.get(group) ?? []}
      onViewAll={onViewAll}
      {...common}
    />
  )
}
