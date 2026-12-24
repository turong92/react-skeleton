import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useMounted } from '@skeleton/ui/router'
import type { AccountApi } from '../account/accountApi'
import { mfaChallengeState } from '../mfa/challengeState'
import { reauthKindOf, reauthSubjectOf } from '../reauth/kind'
import { consumeReturnTo, safeReturnPath } from '../returnTo'
import { mergeLabels } from '../screens/labels'
import { resolveMethods } from '../screens/methods'
import { labelOfMethod } from '../screens/methodsList'
import { SocialCallbackScreen } from '../screens/SocialCallbackScreen'
import { SocialLinkProofScreen } from '../screens/SocialLinkProofScreen'
import { useResource } from '../screens/useResource'
import { scrubUrlParams } from '../scrubUrl'
import type { SocialLoginFlow } from '../social'
import type { ProviderAction, SocialLinkFlow } from '../socialLink'
import type { SocialProof } from '../types'
import { useAuth } from '../useAuth'
import { useSocialLoginCallback } from '../useSocialLoginCallback'
import type { PageContext } from './pageContext'

/** 콜백이 돌려준 그 시도의 PKCE verifier · nonce · 콜백의 state — verifier · nonce 는 제공자가 쓴 것만(없으면 undefined: 서버로 아무것도 더 보내지 않는다) */
function proofOf(callback: SocialProof): SocialProof | undefined {
  const proof: SocialProof = {
    ...(callback.codeVerifier ? { codeVerifier: callback.codeVerifier } : {}),
    ...(callback.nonce ? { nonce: callback.nonce } : {}),
    ...(callback.state ? { state: callback.state } : {}),
  }
  return Object.keys(proof).length > 0 ? proof : undefined
}

/** `proof`(콜백의 state 는 늘 있다 · PKCE verifier / nonce 는 제공자가 쓴 것만)를 다섯 번째 인자로 보낸다. 증거가 하나도 없는 값(타입상 가능)만 예전 호출 모양을 지킨다 */
function linkSocial(
  api: AccountApi,
  provider: string,
  code: string,
  redirectUri: string | undefined,
  reauth: Parameters<AccountApi['linkSocial']>[3],
  proof: SocialProof | undefined,
) {
  return proof
    ? api.linkSocial(provider, code, redirectUri, reauth, proof)
    : api.linkSocial(provider, code, redirectUri, reauth)
}

function SocialCallbackInner({ flow, ctx }: { flow: SocialLoginFlow; ctx: PageContext }) {
  const location = useLocation()
  const navigate = useNavigate()
  const auth = useAuth()
  const state = useSocialLoginCallback(flow, location.search)
  const navigated = useRef(false)
  // 쓰인(또는 거절된) 인가 코드는 주소창에 남기지 않는다
  useEffect(() => {
    scrubUrlParams(['code', 'state', 'error', 'error_description'])
  }, [])
  // 이동과 「가려던 곳」 읽기(읽으면 지워진다)는 렌더가 아니라 효과에서, 한 번만 — StrictMode 가 두 번 돌려도 가려던 곳이 사라지지 않는다
  useEffect(() => {
    if (state.status !== 'success' || navigated.current) return
    navigated.current = true
    navigate(consumeReturnTo(ctx.afterSignIn, undefined, ctx.keys.returnTo), { replace: true })
  }, [state.status, navigate, ctx.afterSignIn, ctx.keys.returnTo])
  if (state.status === 'success') return null
  return (
    <SocialCallbackScreen
      state={state}
      labels={ctx.labels}
      signInTo={ctx.paths.signIn}
      homeTo="/"
      linkTo={{ pathname: ctx.paths.account, hash: '#methods' }}
      provider={state.status === 'error' ? flow.providerOfFailure(state.error) : undefined}
      formatDate={ctx.formatDate}
      // 「가려던 곳」은 여기서 읽지 않는다(읽으면 지워진다) - 두 번째 단계가 끝난 뒤에 읽는다
      onMfaRequired={(mfa) =>
        navigate(ctx.paths.twoFactor, { replace: true, state: mfaChallengeState(mfa) })
      }
      onCancelDeletion={async (restoreToken) => {
        // 탈퇴 대기 계정의 소셜 로그인 — 취소하면 일반 로그인 성공과 같은 이동(가려던 곳을 읽고 지운다)
        await auth.cancelDeletion(restoreToken)
        navigated.current = true
        navigate(consumeReturnTo(ctx.afterSignIn, undefined, ctx.keys.returnTo), { replace: true })
      }}
    />
  )
}

/** 소셜 흐름이 없는 콜백 — 방법을 아직 묻는 중이면 기다리고, 묻기에 실패했거나 그 제공자가 없으면 오류 화면(다시 시도 포함). 쓰이지 않은 코드는 주소에서 지운다 */
function SocialCallbackUnavailable({ ctx, signInTo }: { ctx: PageContext; signInTo: string }) {
  useEffect(() => {
    scrubUrlParams(['code', 'state', 'error', 'error_description'])
  }, [])
  const failed = ctx.discovered?.status === 'failed'
  return (
    <SocialCallbackScreen
      state={{ status: 'error', error: new Error('social login is not available') }}
      labels={ctx.labels}
      signInTo={signInTo}
      onRetry={failed ? ctx.discovered?.retry : undefined}
    />
  )
}

export function SocialCallbackPage({ ctx }: { ctx: PageContext }) {
  const mounted = useMounted()
  const auth = useAuth()
  const location = useLocation()
  if (!mounted) return null
  // 로그인이 끝난 뒤 뒤로 가기 · 즐겨찾기로 쿼리 없는 콜백 주소에 왔다 — 오류 화면 대신 가던 길로
  if (auth.status === 'authenticated' && !location.search)
    return <Navigate to={ctx.afterSignIn} replace />
  if (ctx.socialFlow) return <SocialCallbackInner flow={ctx.socialFlow} ctx={ctx} />
  if (ctx.discovered?.status === 'loading')
    return (
      <SocialCallbackScreen
        state={{ status: 'pending' }}
        labels={ctx.labels}
        signInTo={ctx.paths.signIn}
      />
    )
  return <SocialCallbackUnavailable ctx={ctx} signInTo={ctx.paths.signIn} />
}

function SocialLinkCallbackInner({ flow, ctx }: { flow: SocialLinkFlow; ctx: PageContext }) {
  const location = useLocation()
  const auth = useAuth()
  const accountId = auth.principal?.accountId ?? null
  useEffect(() => {
    scrubUrlParams(['code', 'state', 'error', 'error_description'])
  }, [])
  const search = location.search
  const read = useResource(useCallback(() => flow.read(search), [flow, search]))
  const me = useResource(useCallback(() => ctx.accountApi.me(), [ctx.accountApi]))
  const [done, setDone] = useState(false)
  const [failure, setFailure] = useState<unknown>(null)
  const started = useRef(false)
  const handed = useRef(false)
  const callback = read.data
  const account = me.data
  const action = useMemo<ProviderAction | null>(
    () => (callback ? (callback.context?.action ?? { kind: 'link' }) : null),
    [callback],
  )
  // state 는 시작한 계정에 묶여 있다 — 같은 탭에서 계정이 바뀌었으면(다른 사람이 시작한 왕복) 이어 가지 않는다
  const foreign = !!callback?.context && callback.context.accountId !== accountId
  const reauthProviders = resolveMethods(ctx.methods).social.map((p) => p.provider)

  // 연결할 제공자의 코드를 쥐고 이미 연결된 제공자로 다시 인증하고 돌아왔다 — 두 코드로 한 번에 연결한다(한 번만: StrictMode 의 두 번째 효과가 코드를 또 쓰지 않게)
  const once = ctx.once
  useEffect(() => {
    if (!callback || foreign || action?.kind !== 'link-reauth' || started.current) return
    started.current = true
    const { target } = action
    // 두 인가 코드는 한 번씩만 쓸 수 있다 — 화면이 다시 마운트돼 `started` 가 새것이어도 같은 코드 쌍은 한 번만 보낸다
    void once(`link-reauth:${target.authorizationCode}:${callback.authorizationCode}`, () =>
      linkSocial(
        ctx.accountApi,
        target.provider,
        target.authorizationCode,
        target.redirectUri,
        {
          socialReauth: {
            provider: callback.provider,
            authorizationCode: callback.authorizationCode,
            redirectUri: callback.redirectUri,
            ...proofOf(callback),
          },
        },
        proofOf(target),
      ),
    ).then(() => setDone(true), setFailure)
  }, [callback, foreign, action, ctx.accountApi, once])

  // 이메일 등록 막이 덮고 있던 자리에서 온 재확인 - 설정이 아니라 그 자리로 돌아가 막을 다시 연다(적던 주소 · 새 인가 코드를 막에 넘긴다)
  const gateReturn =
    callback && !foreign && action?.kind === 'email-change' && ctx.emailRequired
      ? safeReturnPath(action.returnTo, '')
      : ''
  const [handedBack, setHandedBack] = useState(false)
  const emailGate = ctx.emailRequired
  useEffect(() => {
    if (!gateReturn || !callback || action?.kind !== 'email-change' || !emailGate || handed.current)
      return
    handed.current = true
    emailGate.offerResume({
      newEmail: action.newEmail,
      socialReauth: {
        provider: callback.provider,
        authorizationCode: callback.authorizationCode,
        ...(callback.redirectUri ? { redirectUri: callback.redirectUri } : {}),
        ...proofOf(callback),
      },
    })
    setHandedBack(true)
  }, [gateReturn, callback, action, emailGate])
  if (gateReturn && handedBack) return <Navigate to={gateReturn} replace />

  if (done)
    return (
      <Navigate
        to={ctx.paths.account}
        replace
        state={{
          linked: action?.kind === 'link-reauth' ? action.target.provider : callback?.provider,
        }}
      />
    )
  const error = read.error ?? me.error ?? failure
  if (error)
    return (
      <SocialCallbackScreen
        state={{ status: 'error', error }}
        labels={ctx.labels}
        signInTo={ctx.paths.account}
        provider={action?.kind === 'link-reauth' ? action.target.provider : callback?.provider}
      />
    )
  if (callback && foreign)
    return (
      <SocialCallbackScreen
        state={{ status: 'error', error: new Error('this round trip belongs to another account') }}
        labels={ctx.labels}
        signInTo={ctx.paths.account}
      />
    )
  // 이메일 변경 · 연결 해제 · 삭제의 다시 인증 — 새 인가 코드를 가지고 설정 화면으로 돌아가 하려던 작업을 이어서 한다
  if (
    callback &&
    !gateReturn &&
    action &&
    [
      'email-change',
      'unlink',
      'delete',
      'discard',
      'contact-email',
      'mfa-enable',
      'mfa-change',
      'mfa-regenerate',
      'mfa-disable',
      'api-key-create',
    ].includes(action.kind)
  )
    return (
      <Navigate
        to={ctx.paths.account}
        replace
        state={{
          resume: {
            action,
            socialReauth: {
              provider: callback.provider,
              authorizationCode: callback.authorizationCode,
              ...(callback.redirectUri ? { redirectUri: callback.redirectUri } : {}),
              ...proofOf(callback),
            },
          },
        }}
      />
    )
  // 제공자를 연결한다 — 계정에 맞는 증거(비밀번호 · 메일 인증번호 · 다른 제공자의 동의)를 받는다. 코드는 이 화면이 쥐고 있어 틀려도 다시 시도할 수 있다
  if (callback && account && action?.kind === 'link') {
    const subject = reauthSubjectOf(account)
    return (
      <SocialLinkProofScreen
        provider={labelOfMethod(callback.provider, mergeLabels(ctx.labels))}
        kind={reauthKindOf(subject)}
        email={subject.email}
        reauthProviders={subject.providers.filter((p) => reauthProviders.includes(p))}
        labels={ctx.labels}
        backTo={ctx.paths.account}
        requestCode={() => ctx.accountApi.requestReauthConfirmation()}
        onSubmit={async (credential) => {
          await linkSocial(
            ctx.accountApi,
            callback.provider,
            callback.authorizationCode,
            callback.redirectUri,
            credential,
            proofOf(callback),
          )
          setDone(true)
        }}
        onProvider={async (reauthProvider) => {
          if (!accountId) return
          // 연결하려던 제공자의 코드(와 그 시도의 verifier · nonce)는 state 에 묶어 두고 이미 연결된 제공자의 동의를 거친다
          const { url } = await flow.start(reauthProvider, {
            accountId,
            action: {
              kind: 'link-reauth',
              target: {
                provider: callback.provider,
                authorizationCode: callback.authorizationCode,
                ...(callback.redirectUri ? { redirectUri: callback.redirectUri } : {}),
                ...proofOf(callback),
              },
            },
          })
          window.location.assign(url)
        }}
      />
    )
  }
  return (
    <SocialCallbackScreen
      state={{ status: 'pending' }}
      labels={ctx.labels}
      signInTo={ctx.paths.account}
    />
  )
}

export function SocialLinkCallbackPage({ ctx }: { ctx: PageContext }) {
  const mounted = useMounted()
  if (!mounted) return null
  if (ctx.socialLinkFlow) return <SocialLinkCallbackInner flow={ctx.socialLinkFlow} ctx={ctx} />
  if (ctx.discovered?.status === 'loading')
    return (
      <SocialCallbackScreen
        state={{ status: 'pending' }}
        labels={ctx.labels}
        signInTo={ctx.paths.account}
      />
    )
  return <SocialCallbackUnavailable ctx={ctx} signInTo={ctx.paths.account} />
}
