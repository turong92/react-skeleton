import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { Alert, Button } from '@skeleton/ui'
import { useMounted } from '@skeleton/ui/router'
import { AuthLayout } from '../screens/AuthLayout'
import type { AccountApi } from '../account/accountApi'
import { linkIntentOf } from '../linkIntent'
import { postSignInTarget, rememberReturnTo, consumeReturnTo } from '../returnTo'
import { ForgotLoginIdScreen } from '../screens/ForgotLoginIdScreen'
import { ForgotPasswordScreen } from '../screens/ForgotPasswordScreen'
import { MagicLinkLanding } from '../screens/MagicLinkLanding'
import { ResetPasswordScreen } from '../screens/ResetPasswordScreen'
import { SignInScreen } from '../screens/SignInScreen'
import { SignUpScreen, type SignUpScreenProps } from '../screens/SignUpScreen'
import { LegacyLinkNotice } from '../screens/LegacyLinkNotice'
import { accountDeletedDestination } from './accountDeleted'
import { AccountDeletedScreen } from '../screens/AccountDeletedScreen'
import { readLinkToken } from '../screens/linkToken'
import { mergeLabels } from '../screens/labels'
import { useResource } from '../screens/useResource'
import { useAuth } from '../useAuth'
import styles from '../screens/auth.module.css'
import { DiscoveryLoading } from '../screens/DiscoveryLoading'
import { scrubUrlParams } from '../scrubUrl'
import { mfaChallengeOf, mfaChallengeState } from '../mfa/challengeState'
import { TwoFactorChallengeScreen } from '../mfa/TwoFactorChallengeScreen'
import type { PageContext, SettingsExtras } from './pageContext'

function usePolicy(accountApi: AccountApi) {
  return useResource(
    useCallback(() => accountApi.passwordPolicy().catch(() => undefined), [accountApi]),
  ).data
}

function useTarget(afterSignIn: string) {
  const location = useLocation()
  return postSignInTarget(location.state, afterSignIn)
}

export function SignInPage({
  ctx,
  notice,
  deviceHint,
}: {
  ctx: PageContext
  notice?: string
  deviceHint?: undefined
}) {
  void deviceHint
  const auth = useAuth()
  const navigate = useNavigate()
  const target = useTarget(ctx.afterSignIn)
  const location = useLocation()
  // 「같은 이메일 계정이 있다」 안내에서 온 사람의 연결 의도 — 로그인에 성공하면 목적지(설정의 로그인 수단)까지 router state 로만 따라간다
  const carried = linkIntentOf(location.state)
  const arrival = carried ? { linkProvider: carried.provider } : undefined
  if (auth.status === 'authenticated')
    return <Navigate to={target} replace {...(arrival ? { state: arrival } : {})} />
  if (ctx.discovered?.status === 'loading') return <DiscoveryLoading labels={ctx.labels} />
  const failed = ctx.discovered?.status === 'failed'
  const labels = mergeLabels(ctx.labels)
  return (
    <SignInScreen
      labels={ctx.labels}
      methods={ctx.methods}
      notice={failed ? labels.methodsFailed : notice}
      noticeAction={
        failed ? (
          <Button variant="secondary" size="sm" onClick={ctx.discovered?.retry}>
            {labels.methodsRetry}
          </Button>
        ) : undefined
      }
      signUpTo={ctx.paths.signUp}
      forgotPasswordTo={ctx.paths.forgotPassword}
      {...(ctx.loginId ? { loginId: true, forgotLoginIdTo: ctx.paths.forgotLoginId } : {})}
      onPasswordSignIn={async (credentials) => {
        await auth.login(credentials)
        navigate(target, { replace: true, ...(arrival ? { state: arrival } : {}) })
      }}
      onMagicLinkRequest={(email) => ctx.authApi.magicLinkRequest(email)}
      formatDate={ctx.formatDate}
      onMfaRequired={(mfa) =>
        navigate(ctx.paths.twoFactor, { state: mfaChallengeState(mfa, target, arrival) })
      }
      onCancelDeletion={async (restoreToken) => {
        // 일반 로그인과 같은 처리 — 세션을 저장하고 가려던 곳으로(약관 재동의 등은 그 뒤 첫 호출의 가드가 이어 받는다)
        await auth.cancelDeletion(restoreToken)
        navigate(target, { replace: true, ...(arrival ? { state: arrival } : {}) })
      }}
      onSocialSignIn={async (provider) => {
        if (!ctx.socialFlow) return
        // 시작하지 못하면(WebCrypto 없음) 던진다 — 화면이 문구로 바꾸고, 「가려던 곳」은 아직 기억하지 않는다
        const { url } = await ctx.socialFlow.start(provider)
        rememberReturnTo(target, undefined, ctx.keys.returnTo)
        window.location.assign(url)
      }}
    />
  )
}

export function SignUpPage({
  ctx,
  signUp,
}: {
  ctx: PageContext
  signUp: Partial<SignUpScreenProps>
}) {
  const policy = usePolicy(ctx.accountApi)
  const auth = useAuth()
  const navigate = useNavigate()
  if (auth.status === 'authenticated') return <Navigate to={ctx.afterSignIn} replace />
  if (ctx.discovered?.status === 'loading')
    return <DiscoveryLoading title={mergeLabels(ctx.labels).signUpTitle} labels={ctx.labels} />
  if (ctx.discovered?.status === 'ready' && !ctx.discovered.signUp) {
    const labels = mergeLabels(ctx.labels)
    return (
      <AuthLayout title={labels.signUpClosedTitle}>
        <div className={styles.stack}>
          <Alert tone="warning">{labels.errorSignUpClosed}</Alert>
          <Link className={styles.link} to={ctx.paths.signIn}>
            {labels.signInTitle}
          </Link>
        </div>
      </AuthLayout>
    )
  }
  return (
    <SignUpScreen
      confirmPassword={ctx.confirmPassword}
      {...signUp}
      {...(ctx.loginId ? { loginId: { rules: ctx.loginId, api: ctx.accountApi } } : {})}
      policy={policy}
      labels={ctx.labels}
      methods={ctx.methods}
      signInTo={ctx.paths.signIn}
      initialPending={ctx.signUpPending?.read() ?? undefined}
      onPendingChange={(next) =>
        next ? ctx.signUpPending?.save(next) : ctx.signUpPending?.clear()
      }
      onVerifyCode={async (signUpId, code, options) => {
        // 인증이 끝나면 가입도 끝나고 바로 로그인한다(토큰 응답) — 이어서 원래 가려던 곳으로
        auth.signIn(await ctx.accountApi.verifySignUpCode(signUpId, code, options))
        navigate(ctx.afterSignIn, { replace: true })
      }}
      onResendCode={(signUpId) => ctx.accountApi.resendSignUpCode(signUpId)}
      onSignUp={async ({ consents, ...request }) =>
        // 체크한 약관 · 방침은 가입 시도에 묶여 간다(백엔드 legal 모듈 — 없으면 서버가 무시한다). 하나도 없으면 필드를 싣지 않는다
        ctx.accountApi.signUp({
          ...request,
          ...(consents.length > 0
            ? {
                consents: consents.map((c) => ({
                  type: c.id,
                  version: c.version,
                  ...(c.locale ? { locale: c.locale } : {}),
                })),
              }
            : {}),
        })
      }
      onCreated={() => navigate(ctx.paths.signIn, { replace: true })}
      onSocialSignIn={async (provider) => {
        if (!ctx.socialFlow) return
        window.location.assign((await ctx.socialFlow.start(provider)).url)
      }}
    />
  )
}

export function ForgotPage({ ctx }: { ctx: PageContext }) {
  return (
    <ForgotPasswordScreen
      labels={ctx.labels}
      signInTo={ctx.paths.signIn}
      onSubmit={(email) => ctx.accountApi.forgotPassword(email)}
    />
  )
}

/** 아이디 찾기 — 발견의 `loginId` 키가 있을 때만 산다. 답이 오기 전엔 로딩, 키가 없으면(꺼진 · 옛 서버) 로그인으로 보낸다 */
export function ForgotLoginIdPage({ ctx }: { ctx: PageContext }) {
  if (ctx.discovered?.status === 'loading')
    return (
      <DiscoveryLoading title={mergeLabels(ctx.labels).forgotLoginIdTitle} labels={ctx.labels} />
    )
  if (!ctx.loginId) return <Navigate to={ctx.paths.signIn} replace />
  return (
    <ForgotLoginIdScreen
      labels={ctx.labels}
      signInTo={ctx.paths.signIn}
      onSubmit={(email) => ctx.accountApi.forgotLoginId(email)}
    />
  )
}

function TokenPage({ children }: { children: (token: string | null) => ReactNode }) {
  const mounted = useMounted()
  const location = useLocation()
  // 읽은 토큰은 화면의 메모리에 있다 — 주소창 · 히스토리에서는 지운다(되돌릴 수 없는 일회용 값이 어깨너머로 · 뒤로 가기로 새지 않게)
  useEffect(() => {
    if (mounted) scrubUrlParams(['token'])
  }, [mounted])
  if (!mounted) return null
  return children(readLinkToken(location))
}

export function ResetPage({ ctx }: { ctx: PageContext }) {
  const policy = usePolicy(ctx.accountApi)
  return (
    <TokenPage>
      {(token) => (
        <ResetPasswordScreen
          token={token}
          policy={policy}
          labels={ctx.labels}
          signInTo={ctx.paths.signIn}
          forgotTo={ctx.paths.forgotPassword}
          confirmPassword={ctx.confirmPassword}
          onReset={(t, newPassword) => ctx.accountApi.resetPassword(t, newPassword)}
        />
      )}
    </TokenPage>
  )
}

export function LegacyLinkPage({ ctx }: { ctx: PageContext }) {
  return <LegacyLinkNotice labels={ctx.labels} signInTo={ctx.paths.signIn} />
}

export function MagicLinkPage({ ctx }: { ctx: PageContext }) {
  const auth = useAuth()
  const navigate = useNavigate()
  return (
    <TokenPage>
      {(token) => (
        <MagicLinkLanding
          token={token}
          labels={ctx.labels}
          once={ctx.once}
          requestTo={ctx.paths.signIn}
          onRedeem={(t) => auth.magicLinkLogin(t)}
          onDone={() => navigate(ctx.afterSignIn, { replace: true })}
          formatDate={ctx.formatDate}
          onMfaRequired={(mfa) =>
            navigate(ctx.paths.twoFactor, {
              replace: true, // 일회용 링크 주소로 되돌아오지 않게
              state: mfaChallengeState(mfa, ctx.afterSignIn),
            })
          }
          onCancelDeletion={async (restoreToken) => {
            await auth.cancelDeletion(restoreToken)
            navigate(ctx.afterSignIn, { replace: true })
          }}
        />
      )}
    </TokenPage>
  )
}

/** `/login/two-factor` - 1단계가 맞은 사람이 코드를 낸다. `mfaToken` 은 넘겨받은 라우터 state 에서 한 번 읽고 곧 주소의 state 에서 지운다(새로고침하면 처음부터 로그인) */
export function TwoFactorPage({ ctx }: { ctx: PageContext }) {
  const auth = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [challenge] = useState(() => mfaChallengeOf(location.state))
  const scrubbed = useRef(false)
  useEffect(() => {
    if (scrubbed.current || !challenge) return // 없으면 아래 `Navigate` 가 로그인으로 보낸다 - 이 이동이 그것을 덮지 않게
    scrubbed.current = true
    navigate(location.pathname, { replace: true, state: null })
  }, [navigate, location.pathname, challenge])
  if (auth.status === 'authenticated') return <Navigate to={ctx.afterSignIn} replace />
  if (!challenge) return <Navigate to={ctx.paths.signIn} replace />
  // 소셜 길은 「가려던 곳」을 따로 적어 둔다(읽으면 지워진다) - 로그인이 끝난 지금 읽는다
  const goOn = () => {
    const target =
      challenge.target ?? consumeReturnTo(ctx.afterSignIn, undefined, ctx.keys.returnTo)
    navigate(target, {
      replace: true,
      ...(challenge.arrival ? { state: challenge.arrival } : {}),
    })
  }
  return (
    <TwoFactorChallengeScreen
      mfa={challenge.mfa}
      labels={ctx.labels}
      formatDate={ctx.formatDate}
      onRestart={() => navigate(ctx.paths.signIn, { replace: true })}
      onVerify={async (input) => {
        await auth.mfaLogin({ mfaToken: challenge.mfa.mfaToken, ...input })
        goOn()
      }}
      onCancelDeletion={async (restoreToken) => {
        // 탈퇴 대기 계정 - 코드를 맞춘 뒤 서버가 취소 토큰을 줬다. 취소는 일반 로그인 성공과 같은 처리(2단계는 다시 묻지 않는다)
        await auth.cancelDeletion(restoreToken)
        goOn()
      }}
    />
  )
}

/** 삭제를 마친 직후 — 서버는 세션을 이미 닫았다. 이 기기의 로컬 세션도 여기서 지운다(머리글이 로그아웃 상태가 되게). 보호되지 않은 화면이다 */
export function AccountDeletedPage({
  ctx,
  settings,
}: {
  ctx: PageContext
  settings: SettingsExtras
}) {
  const auth = useAuth()
  const location = useLocation()
  const { logout } = auth
  const destination = accountDeletedDestination(location.state, auth.status === 'authenticated')
  const purgeAfter = (location.state as { purgeAfter?: string } | null)?.purgeAfter
  useEffect(() => {
    // 탈퇴 흐름이 넘긴 때만 이 기기의 세션을 지운다 — 열린 주소라 다른 길로 열린 것은 아무것도 건드리지 않는다
    if (destination === 'landing') void logout()
  }, [destination, logout])
  if (destination === 'home') return <Navigate to={ctx.afterSignIn} replace />
  if (destination === 'signIn') return <Navigate to={ctx.paths.signIn} replace />
  return (
    <AccountDeletedScreen
      purgeAfter={purgeAfter}
      selfRestore={settings.selfRestore}
      signInTo={ctx.paths.signIn}
      formatDate={ctx.formatDate ?? settings.formatDate}
      labels={ctx.labels}
    />
  )
}
