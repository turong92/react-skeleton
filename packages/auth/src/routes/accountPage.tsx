import { useEffect, useMemo, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Alert } from '@skeleton/ui'
import { useMounted } from '@skeleton/ui/router'
import type { AccountApi } from '../account/accountApi'
import { discardReauthOf, emailReauthOf } from '../emailReauth'
import { linkIntentOf, linkIntentState } from '../linkIntent'
import { AccountSettings, type AccountSettingsProps } from '../screens/AccountSettings'
import { authErrorMessage } from '../screens/errors'
import { mergeLabels } from '../screens/labels'
import { resolveMethods } from '../screens/methods'
import type { ProviderAction } from '../socialLink'
import { useAuth } from '../useAuth'
import { loginIdSettingsProps } from './loginIdWiring'
import type { PageContext, SettingsExtras } from './pageContext'

type AccountRouteState = {
  linked?: string
  linkProvider?: string
  /** 앱을 덮은 이메일 등록 화면이 넘긴 제공자 재동의(`emailReauthState`) — 열리자마자 그 제공자의 동의 화면으로 보낸다 */
  emailReauth?: unknown
  resume?: AccountSettingsProps['resume']
} | null

export function AccountPage({
  ctx,
  settings: given,
}: {
  ctx: PageContext
  settings: SettingsExtras
}) {
  const { after, ...settings } = given
  const auth = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const mounted = useMounted()
  const accountId = auth.principal?.accountId ?? null
  const state = location.state as AccountRouteState
  // 제공자 동의에서 돌아오며 실어 온 증거 — 한 번 쥐고 주소의 state 에서는 곧 지운다(새로고침 · 뒤로 가기에 인가 코드가 남지 않게)
  const [resume] = useState(() => state?.resume ?? null)
  const flow = ctx.socialLinkFlow
  const [startError, setStartError] = useState<string | null>(null)
  const beginRoundTrip = async (provider: string, action: ProviderAction) => {
    if (!flow || !accountId) return
    setStartError(null)
    try {
      const { url } = await flow.start(provider, { accountId, action })
      window.location.assign(url)
    } catch (error) {
      setStartError(authErrorMessage(error, mergeLabels(ctx.labels)).message)
    }
  }
  // 이메일 등록 화면에서 「{제공자}로 확인」을 눌러 왔다 — 한 번 더 누르게 하지 않고 바로 동의 화면으로(돌아오면 이메일 구역이 인증번호를 이어 보낸다)
  const [startReauth] = useState(() => emailReauthOf(state))
  const [startDiscard] = useState(() => discardReauthOf(state))
  const started = useRef(false)
  const beginRef = useRef(beginRoundTrip)
  useEffect(() => {
    beginRef.current = beginRoundTrip
  })
  useEffect(() => {
    if (!startReauth || started.current || !flow || !accountId) return
    started.current = true
    navigate(location.pathname, { replace: true, state: null }) // 뒤로 가기가 같은 왕복을 다시 시작하지 않게
    void beginRef.current(startReauth.provider, {
      kind: 'email-change',
      newEmail: startReauth.newEmail,
      ...(startReauth.returnTo ? { returnTo: startReauth.returnTo } : {}),
    })
  }, [startReauth, flow, accountId, navigate, location.pathname])
  // 「이 계정 지우고 …」 가 오래된 세션이라 제공자 재동의를 요구했다 - 바로 그 제공자의 동의 화면으로(돌아오면 설정이 버리기를 이어서 부른다)
  const startedDiscard = useRef(false)
  useEffect(() => {
    if (!startDiscard || startedDiscard.current || !flow || !accountId) return
    startedDiscard.current = true
    navigate(location.pathname, { replace: true, state: null })
    void beginRef.current(startDiscard.provider, { kind: 'discard' })
  }, [startDiscard, flow, accountId, navigate, location.pathname])
  // 삭제가 받아들여지면 바로 로그아웃 상태의 안내 화면으로 — 서버는 이미 모든 세션을 닫았다(이 화면에 남으면 로그인된 것처럼 보인다).
  // `api` 의 정체성이 바뀌면 설정 화면이 프로필을 다시 읽는다(죽은 토큰으로 401) — 그래서 `navigate` 는 ref 로 쥐고 `api` 는 안정적으로 둔다
  const navigateRef = useRef(navigate)
  useEffect(() => {
    navigateRef.current = navigate
  })
  const deletedPath = ctx.paths.accountDeleted
  const api = useMemo(
    () => ({
      ...ctx.accountApi,
      deleteAccount: async (
        credential: Parameters<AccountApi['deleteAccount']>[0],
        idempotencyKey?: string,
      ) => {
        const result = await ctx.accountApi.deleteAccount(credential, idempotencyKey) // 멱등 키를 버리지 않는다
        navigateRef.current(deletedPath, {
          replace: true,
          state: { purgeAfter: result.purgeAfter },
        })
        return result
      },
    }),
    [ctx.accountApi, deletedPath],
  )
  if (!mounted) return null
  return (
    <>
      {startError && <Alert tone="danger">{startError}</Alert>}
      <AccountSettings
        api={api}
        labels={ctx.labels}
        confirmPassword={ctx.confirmPassword}
        socialProviders={resolveMethods(ctx.methods).social}
        onLinkSocial={flow && ((provider) => beginRoundTrip(provider, { kind: 'link' }))}
        onProviderReauth={flow && beginRoundTrip}
        resume={resume}
        onResumeConsumed={() =>
          navigate(location.pathname, {
            replace: true,
            state: state?.linked ? { linked: state.linked } : null,
          })
        }
        onDeleted={() => void auth.logout()}
        onEmailRegistered={ctx.emailRequired && (() => ctx.emailRequired?.registered())}
        onTwoFactorChanged={
          ctx.mfaEnrollmentRequired && (() => ctx.mfaEnrollmentRequired?.enrolled())
        }
        {...loginIdSettingsProps(ctx)}
        onDiscarded={(provider) => {
          // 서버가 모든 세션을 닫았다 - 이 기기의 세션도 지우고, 로그인한 뒤 설정에서 그 제공자 연결을 이어 가게 한다.
          // 로그아웃이 **끝난 뒤에** 이동한다 - `/account` 는 `RequireAuth` 아래라 로그아웃이 끝나기 전에 이동하면 가드의 「돌아올 곳」 state 가 이 연결 의도를 덮는다
          void auth.logout().finally(() =>
            navigate(ctx.paths.signIn, {
              replace: true,
              state: linkIntentState(provider, { pathname: ctx.paths.account, hash: '#methods' }),
            }),
          )
        }}
        linkedProvider={state?.linked}
        linkIntent={linkIntentOf(state)}
        {...settings}
      />
      {after}
    </>
  )
}
