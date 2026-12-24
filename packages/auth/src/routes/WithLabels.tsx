import type { ReactNode } from 'react'
import type { AccountApi } from '../account/accountApi'
import type { AuthApi } from '../authApi'
import { CodeClockProvider } from '../codeClock'
import type { AuthLabels } from '../screens/labels'
import { useDiscoveredContext } from './discovery'
import type { PageContext } from './pageContext'

/** 렌더 때 `useLabels` · `useApis` 훅으로 문구 · API 를 골라 페이지에 넘긴다(언어를 바꾸면 그 자리에서 다시 그린다). 발견을 켠 라우트는 백엔드가 말해 준 로그인 방법을 채운다 */
export function WithLabels({
  ctx,
  useLabels,
  useApis,
  render,
}: {
  ctx: PageContext
  useLabels?: () => Partial<AuthLabels> | undefined
  useApis?: () => { authApi: AuthApi; accountApi: AccountApi }
  render: (ctx: PageContext) => ReactNode
}) {
  const labels = useLabels?.() ?? ctx.labels
  const apis = useApis?.()
  const discovered = useDiscoveredContext({
    discovery: ctx.discovery,
    authApi: apis?.authApi ?? ctx.authApi,
    accountApi: apis?.accountApi ?? ctx.accountApi,
    paths: ctx.paths,
    notes: ctx.notes,
    statePrefixes: { social: ctx.keys.social, socialLink: ctx.keys.socialLink },
  })
  const page = render({ ...ctx, ...apis, ...discovered, labels })
  return ctx.now ? <CodeClockProvider now={ctx.now}>{page}</CodeClockProvider> : page
}
