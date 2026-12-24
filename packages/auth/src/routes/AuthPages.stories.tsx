import type { Meta, StoryObj } from '@storybook/react-vite'
import { createOnceRunner } from '../screens/runOnce'
import { StrictMode, useMemo, type ReactNode } from 'react'
import {
  createMemoryRouter,
  MemoryRouter,
  Outlet,
  Route,
  RouterProvider,
  Routes,
  useLocation,
  useRoutes,
} from 'react-router-dom'
import { expect, fn } from 'storybook/test'
import { AuthProvider } from '../AuthProvider'
import { useAuth } from '../useAuth'
import { createAuthSession } from '../session'
import { createSocialLinkFlow, type SocialLinkContext } from '../socialLink'
import { createTokenStore } from '../tokenStore'
import { consumeReturnTo, rememberReturnTo } from '../returnTo'
import { createSocialLoginFlow } from '../social'
import { authStorageKeys } from '../storageKeys'
import { createFakeAccountApi } from '../stories/fakeAccountApi'
import { createAuthRoutes, DEFAULT_AUTH_PATHS } from './createAuthRoutes'
import { createFakeAuthApi, FAKE_ACCESS_TOKEN, type FakeAuthOptions } from '../stories/fakeAuthApi'
import { FAKE_RECOVERY_CODE, FAKE_TOTP_CODE } from '../stories/fakeMfaApi'
import { PkceUnavailableError } from '../pkce'
import { AccountPage } from './accountPage'
import { SocialCallbackPage, SocialLinkCallbackPage } from './callbackPages'
import { createChunk } from './chunk'
import { ChunkPage } from './ChunkPage'
import type { PageContext } from './pageContext'
import { MagicLinkPage, ResetPage, SignInPage, TwoFactorPage } from './signInPages'

/**
 * 라우트 페이지의 동작(렌더 밖의 일) — 소셜 콜백이 방법을 못 받았을 때의 오류 · 다시 시도, StrictMode 에서도 「가려던 곳」이 남는 이동,
 * 읽은 일회용 토큰 · 인가 코드가 주소창에서 지워지는 것. 실제 브라우저에서 돈다(effect · history).
 */
const meta = { title: 'Packages/Auth/Route pages' } satisfies Meta
export default meta
type Story = StoryObj<typeof meta>

const keys = authStorageKeys('stories')
const memoryStorage = () => {
  const data = new Map<string, string>()
  return {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    removeItem: (k: string) => void data.delete(k),
  }
}
const context = (overrides: Partial<PageContext> = {}): PageContext => ({
  authApi: createFakeAuthApi(),
  accountApi: createFakeAccountApi(),
  paths: DEFAULT_AUTH_PATHS,
  afterSignIn: '/',
  keys,
  notes: { warned: false },
  once: createOnceRunner(),
  ...overrides,
})
function Here() {
  const location = useLocation()
  return <p data-testid="here">{location.pathname}</p>
}

export const SocialCallbackWithoutProviderShowsErrorAndRetry: Story = {
  render: () => {
    const retry = fn()
    return (
      <AuthProvider session={anonymous()}>
        <MemoryRouter initialEntries={['/auth/callback?code=unused&state=s']}>
          <SocialCallbackPage
            ctx={context({ discovered: { status: 'failed', signUp: true, retry } })}
          />
        </MemoryRouter>
      </AuthProvider>
    )
  },
  play: async ({ canvas, userEvent }) => {
    // 백지가 아니다: 오류 + 다시 시도
    await expect(
      await canvas.findByRole('heading', { name: 'Sign-in did not finish' }),
    ).toBeVisible()
    await userEvent.click(canvas.getByRole('button', { name: 'Try again' }))
    await expect(canvas.getByRole('link', { name: /sign in/i })).toBeVisible()
  },
}

export const SocialCallbackProviderMissingShowsError: Story = {
  render: () => (
    <AuthProvider session={anonymous()}>
      <MemoryRouter initialEntries={['/auth/callback?code=unused&state=s']}>
        <SocialCallbackPage
          ctx={context({ discovered: { status: 'ready', signUp: true, retry: fn() } })}
        />
      </MemoryRouter>
    </AuthProvider>
  ),
  play: async ({ canvas }) => {
    await expect(
      await canvas.findByRole('heading', { name: 'Sign-in did not finish' }),
    ).toBeVisible()
    await expect(canvas.queryByRole('button', { name: 'Try again' })).toBeNull() // 방법을 받았는데 그 제공자가 없다 — 다시 물어도 같다
  },
}

export const SocialCallbackKeepsTheWantedPage: Story = {
  beforeEach: () => {
    sessionStorage.clear()
    rememberReturnTo('/notes', undefined, keys.returnTo)
  },
  render: () => {
    const storage = memoryStorage()
    const flow = createSocialLoginFlow({
      providers: { google: { clientId: 'c', redirectUri: 'https://app.test/auth/callback' } },
      session: {
        socialLogin: async (...args) => {
          ;(window as unknown as { __login: unknown[] }).__login = args
          return {
            accessToken: 't',
            tokenType: 'Bearer',
            expiresAt: '2099-01-01T00:00:00Z',
            principal: { accountId: 'a', roles: [] },
          }
        },
      },
      storage,
      createState: () => 'st',
    })
    // 시작은 비동기(WebCrypto)라 스토리는 시작해 둔 state 를 저장소에 직접 놓는다 — 구조는 `createSocialLoginFlow` 가 쓰는 그대로
    storage.setItem(
      'skeleton.social.st',
      JSON.stringify({
        provider: 'google',
        redirectUri: 'https://app.test/auth/callback',
        purpose: 'login',
        action: 'login',
      }),
    )
    return (
      <StrictMode>
        <AuthProvider session={anonymous()}>
          <MemoryRouter initialEntries={['/auth/callback?code=c&state=st']}>
            <Routes>
              <Route
                path="/auth/callback"
                element={<SocialCallbackPage ctx={context({ socialFlow: flow })} />}
              />
              <Route path="*" element={<Here />} />
            </Routes>
          </MemoryRouter>
        </AuthProvider>
      </StrictMode>
    )
  },
  play: async ({ canvas }) => {
    // 이동은 effect 한 번 · 「가려던 곳」은 한 번 읽히고 거기로 간다(렌더에서 읽고 이동하던 옛 방식은 이 스토리가 실패한다)
    await expect(await canvas.findByTestId('here')).toHaveTextContent('/notes')
    // 콜백 주소로 돌아온 state 가 코드와 함께 서버로 간다(제공자가 쓰든 안 쓰든 — 서버가 필요한 제공자에만 쓴다)
    await expect((window as unknown as { __login: unknown[] }).__login).toEqual([
      'google',
      'c',
      'https://app.test/auth/callback',
      { state: 'st' },
    ])
    await expect(consumeReturnTo('/fallback', undefined, keys.returnTo)).toBe('/fallback') // 한 번 읽으면 지워진다
  },
}

/*
 * 발견(`GET /auth/methods`)으로 켜진 라우트 — 소셜 흐름은 발견이 끝난 뒤 라우트가 만든다. 앱의 레이아웃은 로그인하면 본문을 다른 껍데기(닉네임 게이트 등)로 감싸
 * 라우트 페이지가 **새로 마운트**된다. 새로 마운트된 페이지가 흐름을 새로 만들면 새 흐름은 이미 쓰인 state 를 몰라 성공한 로그인이
 * 「이 탭에서 시작한 로그인이 아니다」 오류로 뒤집힌다(메일 링크 로그인이 겪어 `createOnceRunner` 로 막았던 것과 같은 모양).
 */
function SignedInShell({ children }: { children: ReactNode }) {
  const auth = useAuth()
  return auth.status === 'authenticated' ? <section>{children}</section> : children
}
function DiscoveredRoutes({
  start = '/auth/callback?code=c&state=st',
  options,
  onMagicLinkRedeem,
}: {
  start?: string
  options?: FakeAuthOptions
  onMagicLinkRedeem?: () => void
}) {
  const setup = useMemo(() => {
    const fake = createFakeAuthApi(options)
    const api = {
      ...fake,
      magicLinkRedeem: async (token: string) => {
        onMagicLinkRedeem?.()
        return fake.magicLinkRedeem(token)
      },
      methods: async () => ({
        methods: ['password'],
        signUp: { password: true, emailVerification: true, social: true },
        social: [
          { provider: 'google', clientId: 'c', redirectUri: `${location.origin}/auth/callback` },
        ],
        captchaRequired: false,
        refreshDelivery: 'body' as const,
      }),
    }
    const session = createAuthSession({ api, store: createTokenStore() })
    const routes = [
      ...createAuthRoutes({
        session,
        namespace: 'stories',
        authApi: api,
        accountApi: createFakeAccountApi(),
        discovery: { social: { session, storage: window.sessionStorage } },
      }),
      { path: '*', element: <Here /> },
    ]
    return { session, routes }
  }, [])
  return (
    <AuthProvider session={setup.session}>
      <MemoryRouter initialEntries={[start]}>
        <SignedInShell>
          <Routed routes={setup.routes} />
        </SignedInShell>
      </MemoryRouter>
    </AuthProvider>
  )
}
function Routed({ routes }: { routes: Parameters<typeof useRoutes>[0] }) {
  return useRoutes(routes)
}

/** 구글 로그인을 시작해 둔 탭 — 시작은 비동기(WebCrypto)라 스토리는 시작해 둔 state 를 저장소에 직접 놓는다 */
function startedGoogleLogin() {
  sessionStorage.clear()
  sessionStorage.setItem(
    `${keys.social}st`,
    JSON.stringify({
      provider: 'google',
      redirectUri: `${location.origin}/auth/callback`,
      purpose: 'login',
      action: 'login',
    }),
  )
}

export const SocialLoginSurvivesTheCallbackPageRemountingAfterSuccess: Story = {
  beforeEach: startedGoogleLogin,
  render: () => (
    <StrictMode>
      <DiscoveredRoutes />
    </StrictMode>
  ),
  play: async ({ canvas }) => {
    // 로그인은 성공했다 — 오류 화면이 아니라 가려던 곳(기본 `/`)으로 간다
    await expect(await canvas.findByTestId('here')).toHaveTextContent('/')
    await expect(canvas.queryByRole('heading', { name: 'Sign-in did not finish' })).toBeNull()
  },
}

/* 콜백 화면은 열 때 받는다 — 데이터 라우터(스타터)가 첫 방문에 로딩을 그렸다가 화면으로 바꿔도 인가 코드는 서버로 한 번만 간다 */
const codeSent = fn()
export const SocialCallbackFetchedOnOpenSendsTheCodeOnce: Story = {
  beforeEach: () => {
    codeSent.mockClear()
    startedGoogleLogin()
  },
  render: () => <DataRouterCallback />,
  play: async ({ canvas }) => {
    await expect(await canvas.findByTestId('here')).toHaveTextContent('/')
    await expect(canvas.queryByRole('heading', { name: 'Sign-in did not finish' })).toBeNull()
    await expect(codeSent).toHaveBeenCalledTimes(1)
  },
}
function DataRouterCallback() {
  const setup = useMemo(() => {
    const fake = createFakeAuthApi()
    const api = {
      ...fake,
      socialLogin: async (...args: Parameters<typeof fake.socialLogin>) => {
        codeSent()
        return fake.socialLogin(...args)
      },
    }
    const session = createAuthSession({ api, store: createTokenStore() })
    const socialFlow = createSocialLoginFlow({
      providers: { google: { clientId: 'c', redirectUri: `${location.origin}/auth/callback` } },
      session,
      storage: window.sessionStorage,
      storagePrefix: keys.social,
    })
    const router = createMemoryRouter(
      [
        {
          element: (
            <SignedInShell>
              <Outlet />
            </SignedInShell>
          ),
          children: [
            ...createAuthRoutes({
              session,
              namespace: 'stories',
              authApi: api,
              accountApi: createFakeAccountApi(),
              socialFlow,
            }),
            { path: '*', element: <Here /> },
          ],
        },
      ],
      { initialEntries: ['/auth/callback?code=c&state=st'] },
    )
    return { session, router }
  }, [])
  return (
    <StrictMode>
      <AuthProvider session={setup.session}>
        <RouterProvider router={setup.router} />
      </AuthProvider>
    </StrictMode>
  )
}

/* 화면 파일을 못 받았다(망 끊김 · 새로고침해도 없는 파일) — 백지나 끝없는 로딩이 아니라 다시 시도 */
export const PageFileThatCannotBeFetchedOffersARetry: Story = {
  render: () => (
    <ChunkPage
      chunk={createChunk<object>(() => Promise.reject(new TypeError('Failed to fetch')))}
      loading={<p>loading</p>}
    >
      {() => <p>page</p>}
    </ChunkPage>
  ),
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole('button', { name: 'Try again' })).toBeVisible()
    await expect(canvas.getByText('Something went wrong. Try again.')).toBeVisible()
    await expect(canvas.queryByText('loading')).toBeNull()
  },
}

/* 같은 껍데기 바꿈(로그인 → 본문이 다른 껍데기로 감싸짐)에서 탈퇴 대기 계정의 소셜 로그인 취소도 가려던 곳으로 간다 */
export const SocialCancelDeletionSurvivesTheCallbackPageRemounting: Story = {
  beforeEach: startedGoogleLogin,
  render: () => (
    <StrictMode>
      <DiscoveredRoutes options={{ pendingDeletion: 'with-token' }} />
    </StrictMode>
  ),
  play: async ({ canvas, userEvent }) => {
    await expect(await canvas.findByRole('heading', { name: 'Cancel the deletion?' })).toBeVisible()
    await userEvent.click(
      canvas.getByRole('button', { name: 'Cancel the deletion and keep using it' }),
    )
    await expect(await canvas.findByTestId('here')).toHaveTextContent('/')
    await expect(canvas.queryByRole('heading', { name: 'Sign-in did not finish' })).toBeNull()
  },
}

/* 메일 링크 로그인도 같은 껍데기 바꿈에서 한 번만 보내고, 성공한 채 끝난다 */
const magicLinkRedeemed = fn()
export const MagicLinkLoginSurvivesTheLandingRemountingAfterSuccess: Story = {
  beforeEach: () => {
    sessionStorage.clear()
    magicLinkRedeemed.mockClear()
  },
  render: () => (
    <StrictMode>
      <DiscoveredRoutes
        start="/magic-link?token=tok-remount"
        onMagicLinkRedeem={magicLinkRedeemed}
      />
    </StrictMode>
  ),
  play: async ({ canvas }) => {
    await expect(await canvas.findByTestId('here')).toHaveTextContent('/')
    await expect(magicLinkRedeemed).toHaveBeenCalledTimes(1)
    await expect(canvas.queryByRole('heading', { name: /link/i })).toBeNull()
  },
}

export const ResetPageScrubsTheTokenFromTheAddressBar: Story = {
  beforeEach: () => {
    const url = new URL(location.href)
    url.searchParams.set('token', 'secret-token')
    history.replaceState(history.state, '', url)
  },
  render: () => (
    <MemoryRouter initialEntries={['/reset-password?token=secret-token']}>
      <ResetPage ctx={context()} />
    </MemoryRouter>
  ),
  play: async ({ canvas }) => {
    // 화면은 토큰을 메모리에 쥐고 폼을 그린다
    await expect(await canvas.findByLabelText(/^New password/)).toBeVisible()
    // 주소창 · 히스토리에서는 지워졌다
    await expect(new URL(location.href).searchParams.has('token')).toBe(false)
    await expect(location.href).not.toContain('secret-token')
  },
}

/* ── 연결 콜백: 제공자 동의 왕복의 state 는 하려던 작업과 계정에 묶여 있다 ─────────────────────────────── */

function loggedIn() {
  const store = createTokenStore()
  store.set(FAKE_ACCESS_TOKEN)
  return createAuthSession({ api: createFakeAuthApi(), store })
}

/** 로그인하지 않은 세션 — 콜백 페이지는 `useAuth()` 를 읽는다(앱에서는 늘 `AuthProvider` 안) */
const anonymous = () => createAuthSession({ api: createFakeAuthApi(), store: createTokenStore() })

function ShowLocationState() {
  const location = useLocation()
  return <pre data-testid="state">{JSON.stringify(location.state)}</pre>
}

function linkCallback(
  contextOf: SocialLinkContext,
  accountApi = createFakeAccountApi(),
  search = '?code=fresh&state=st',
  proof: { codeVerifier?: string; nonce?: string } = {},
) {
  const storage = memoryStorage()
  const flow = createSocialLinkFlow({
    providers: { naver: { clientId: 'c', redirectUri: 'https://app.test/account/link-callback' } },
    accountApi,
    storage,
    createState: () => 'st',
  })
  storage.setItem(
    'skeleton.social-link.st',
    JSON.stringify({
      provider: 'naver',
      redirectUri: 'https://app.test/account/link-callback',
      purpose: 'link',
      action: contextOf.action.kind === 'link' ? 'link' : 'reauth',
      ...proof,
      context: contextOf,
    }),
  )
  return (
    <StrictMode>
      <AuthProvider session={loggedIn()}>
        <MemoryRouter initialEntries={['/account/link-callback' + search]}>
          <Routes>
            <Route
              path="/account/link-callback"
              element={
                <SocialLinkCallbackPage ctx={context({ socialLinkFlow: flow, accountApi })} />
              }
            />
            <Route path="/account" element={<ShowLocationState />} />
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    </StrictMode>
  )
}

export const LinkCallbackCarriesTheProofBackToTheSettings: Story = {
  render: () =>
    linkCallback({
      accountId: 'acct-demo',
      action: { kind: 'email-change', newEmail: 'next@example.com' },
    }),
  play: async ({ canvas }) => {
    const state = JSON.parse((await canvas.findByTestId('state')).textContent ?? 'null')
    await expect(state.resume.action).toEqual({
      kind: 'email-change',
      newEmail: 'next@example.com',
    })
    await expect(state.resume.socialReauth).toMatchObject({
      provider: 'naver',
      authorizationCode: 'fresh',
      state: 'st', // 콜백 주소로 돌아온 state — 서버가 Naver 토큰 요청에 쓴다
    })
  },
}

export const LinkCallbackOfAnotherAccountIsRefused: Story = {
  render: () => linkCallback({ accountId: 'someone-else', action: { kind: 'delete' } }),
  play: async ({ canvas }) => {
    await expect(
      await canvas.findByRole('heading', { name: 'Sign-in did not finish' }),
    ).toBeVisible()
    await expect(canvas.queryByTestId('state')).toBeNull() // 설정 화면으로 이어 가지 않는다
  },
}

export const LinkAfterReconsentLinksOnceEvenUnderStrictMode: Story = {
  render: () => {
    const accountApi = createFakeAccountApi({ noAddress: true })
    ;(window as unknown as { __link: ReturnType<typeof fn> }).__link = fn()
    const linkSocial = accountApi.linkSocial
    accountApi.linkSocial = (...args) => {
      ;(window as unknown as { __link: ReturnType<typeof fn> }).__link(...args)
      return linkSocial(...args)
    }
    return linkCallback(
      {
        accountId: 'acct-demo',
        action: {
          kind: 'link-reauth',
          target: { provider: 'google', authorizationCode: 'target-code' },
        },
      },
      accountApi,
      '?code=fresh-code&state=st',
    )
  },
  play: async ({ canvas }) => {
    await expect(await canvas.findByTestId('state')).toBeVisible() // 연결이 끝나 설정으로 돌아왔다
    const link = (window as unknown as { __link: ReturnType<typeof fn> }).__link
    await expect(link).toHaveBeenCalledTimes(1) // 인가 코드는 한 번만 쓴다
    await expect(link).toHaveBeenCalledWith(
      'google',
      'target-code',
      undefined,
      expect.objectContaining({
        socialReauth: expect.objectContaining({ provider: 'naver', state: 'st' }),
      }),
    )
  },
}

const VERIFIER = 'v'.repeat(43)

export const LinkCallbackCarriesTheVerifierToTheSettings: Story = {
  render: () =>
    linkCallback(
      { accountId: 'acct-demo', action: { kind: 'delete' } },
      createFakeAccountApi(),
      '?code=fresh&state=st',
      { codeVerifier: VERIFIER, nonce: 'nonce-0123456789' },
    ),
  play: async ({ canvas }) => {
    const state = JSON.parse((await canvas.findByTestId('state')).textContent ?? 'null')
    // 삭제의 다시 인증은 그 동의 시도의 verifier · nonce 와 함께 설정 화면으로 돌아간다 — 서버가 PKCE 필수 제공자의 `socialReauth` 에서 요구한다
    await expect(state.resume.socialReauth).toMatchObject({
      authorizationCode: 'fresh',
      codeVerifier: VERIFIER,
      nonce: 'nonce-0123456789',
    })
  },
}

export const LinkAfterReconsentSendsBothAttemptsTheirOwnVerifier: Story = {
  render: () => {
    const accountApi = createFakeAccountApi({ noAddress: true })
    ;(window as unknown as { __link: ReturnType<typeof fn> }).__link = fn()
    const linkSocial = accountApi.linkSocial
    accountApi.linkSocial = (...args) => {
      ;(window as unknown as { __link: ReturnType<typeof fn> }).__link(...args)
      return linkSocial(...args)
    }
    return linkCallback(
      {
        accountId: 'acct-demo',
        action: {
          kind: 'link-reauth',
          target: {
            provider: 'x',
            authorizationCode: 'x-code',
            codeVerifier: 'x'.repeat(43),
          },
        },
      },
      accountApi,
      '?code=fresh-code&state=st',
      { codeVerifier: VERIFIER },
    )
  },
  play: async ({ canvas }) => {
    await expect(await canvas.findByTestId('state')).toBeVisible()
    const link = (window as unknown as { __link: ReturnType<typeof fn> }).__link
    await expect(link).toHaveBeenCalledTimes(1)
    // 연결할 제공자의 verifier 는 최상위에, 다시 인증한 제공자의 verifier 는 socialReauth 안에 — 서로 바뀌면 서버가 PKCE 실패로 거절한다
    await expect(link).toHaveBeenCalledWith(
      'x',
      'x-code',
      undefined,
      expect.objectContaining({
        socialReauth: expect.objectContaining({ codeVerifier: VERIFIER }),
      }),
      { codeVerifier: 'x'.repeat(43) },
    )
  },
}

export const SocialCallbackAfterSignInGoesStraightOn: Story = {
  render: () => (
    <AuthProvider session={loggedIn()}>
      <MemoryRouter initialEntries={['/auth/callback']}>
        <Routes>
          <Route
            path="/auth/callback"
            element={
              <SocialCallbackPage
                ctx={context({ discovered: { status: 'ready', signUp: true, retry: fn() } })}
              />
            }
          />
          <Route path="*" element={<Here />} />
        </Routes>
      </MemoryRouter>
    </AuthProvider>
  ),
  play: async ({ canvas }) => {
    // 로그인이 끝난 뒤 뒤로 가기로 쿼리 없는 콜백에 왔다 — 「로그인을 마치지 못했어요」 대신 가던 길로
    await expect(await canvas.findByTestId('here')).toHaveTextContent('/')
    await expect(canvas.queryByRole('heading', { name: 'Sign-in did not finish' })).toBeNull()
  },
}

export const SocialSignInThatCannotStartShowsWhy: Story = {
  render: () => (
    <AuthProvider
      session={createAuthSession({ api: createFakeAuthApi(), store: createTokenStore() })}
    >
      <MemoryRouter>
        <SignInPage
          ctx={context({
            methods: { password: true, social: [{ provider: 'line' }] },
            socialFlow: {
              providerOfFailure: () => undefined,
              start: async () => {
                throw new PkceUnavailableError()
              },
              complete: async () => {
                throw new Error('unused')
              },
            },
          })}
        />
      </MemoryRouter>
    </AuthProvider>
  ),
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(await canvas.findByRole('button', { name: 'Continue with LINE' }))
    await expect(await canvas.findByText(/cannot start a secure sign-in/)).toBeVisible()
    await expect(canvas.getByRole('button', { name: 'Continue with LINE' })).toBeEnabled() // 다시 눌러 볼 수 있다
  },
}

function StoredToken({ store }: { store: ReturnType<typeof createTokenStore> }) {
  return <p data-testid="token">{store.get() ?? 'none'}</p>
}

/* 탈퇴 대기 계정의 로그인(403 AUTH.ACCOUNT_DELETION_PENDING) — 세 길 모두 같은 질문, 취소하면 일반 로그인 성공과 같은 처리(토큰 저장 · 이동) */
function pendingSession(options: FakeAuthOptions = { pendingDeletion: 'with-token' }) {
  const api = createFakeAuthApi(options)
  const store = createTokenStore()
  return { api, store, session: createAuthSession({ api, store }) }
}

export const PasswordSignInOfAPendingDeletionCancelsAndEntersTheApp: Story = {
  render: () => {
    const { api, store, session } = pendingSession()
    return (
      <AuthProvider session={session}>
        <MemoryRouter initialEntries={['/login']}>
          <Routes>
            <Route path="/login" element={<SignInPage ctx={context({ authApi: api })} />} />
            <Route
              path="*"
              element={
                <>
                  <Here />
                  <StoredToken store={store} />
                </>
              }
            />
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    )
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(await canvas.findByLabelText(/Email/), 'demo@example.com')
    await userEvent.type(canvas.getByLabelText(/^Password/), 'demo{Enter}')
    // 세션은 열리지 않았다 — 질문이 먼저
    await expect(await canvas.findByRole('heading', { name: 'Cancel the deletion?' })).toBeVisible()
    await userEvent.click(
      canvas.getByRole('button', { name: 'Cancel the deletion and keep using it' }),
    )
    await expect(await canvas.findByTestId('here')).toHaveTextContent('/')
    await expect(canvas.getByTestId('token')).toHaveTextContent(FAKE_ACCESS_TOKEN)
  },
}

export const MagicLinkOfAPendingDeletionCancelsAndEntersTheApp: Story = {
  render: () => {
    const { api, store, session } = pendingSession()
    return (
      <AuthProvider session={session}>
        <MemoryRouter initialEntries={['/magic-link?token=tok']}>
          <Routes>
            <Route path="/magic-link" element={<MagicLinkPage ctx={context({ authApi: api })} />} />
            <Route
              path="*"
              element={
                <>
                  <Here />
                  <StoredToken store={store} />
                </>
              }
            />
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    )
  },
  play: async ({ canvas, userEvent }) => {
    await expect(await canvas.findByRole('heading', { name: 'Cancel the deletion?' })).toBeVisible()
    await userEvent.click(
      canvas.getByRole('button', { name: 'Cancel the deletion and keep using it' }),
    )
    await expect(await canvas.findByTestId('here')).toHaveTextContent('/')
    await expect(canvas.getByTestId('token')).toHaveTextContent(FAKE_ACCESS_TOKEN)
  },
}

export const SocialCallbackOfAPendingDeletionCancelsAndKeepsTheWantedPage: Story = {
  beforeEach: () => {
    sessionStorage.clear()
    rememberReturnTo('/notes', undefined, keys.returnTo)
  },
  render: () => {
    const { api, store, session } = pendingSession()
    const storage = memoryStorage()
    const flow = createSocialLoginFlow({
      providers: { google: { clientId: 'c', redirectUri: 'https://app.test/auth/callback' } },
      session,
      storage,
      createState: () => 'st',
    })
    storage.setItem(
      'skeleton.social.st',
      JSON.stringify({
        provider: 'google',
        redirectUri: 'https://app.test/auth/callback',
        purpose: 'login',
        action: 'login',
      }),
    )
    return (
      <AuthProvider session={session}>
        <MemoryRouter initialEntries={['/auth/callback?code=c&state=st']}>
          <Routes>
            <Route
              path="/auth/callback"
              element={<SocialCallbackPage ctx={context({ authApi: api, socialFlow: flow })} />}
            />
            <Route
              path="*"
              element={
                <>
                  <Here />
                  <StoredToken store={store} />
                </>
              }
            />
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    )
  },
  play: async ({ canvas, userEvent }) => {
    await expect(await canvas.findByRole('heading', { name: 'Cancel the deletion?' })).toBeVisible()
    await userEvent.click(
      canvas.getByRole('button', { name: 'Cancel the deletion and keep using it' }),
    )
    await expect(await canvas.findByTestId('here')).toHaveTextContent('/notes')
    await expect(canvas.getByTestId('token')).toHaveTextContent(FAKE_ACCESS_TOKEN)
  },
}

/* 2단계 인증을 켠 계정 - 네 길(비밀번호 · 링크 · 소셜 · 탈퇴 취소)이 모두 1단계 뒤 `/login/two-factor` 로 넘기고, `mfaToken` 은 라우터 state 에만 있다 */
function Probe() {
  const location = useLocation()
  return <p data-testid="probe">{`${location.pathname}${location.search}${location.hash}`}</p>
}
function mfaApp(initial: string, extra: Partial<PageContext> = {}, options: FakeAuthOptions = {}) {
  const api = createFakeAuthApi({ mfa: true, ...options })
  const store = createTokenStore()
  return mfaAppWith(api, store, createAuthSession({ api, store }), initial, extra)
}
function mfaAppWith(
  api: ReturnType<typeof createFakeAuthApi>,
  store: ReturnType<typeof createTokenStore>,
  session: ReturnType<typeof createAuthSession>,
  initial: string,
  extra: Partial<PageContext> = {},
) {
  const ctx = context({ authApi: api, ...extra })
  return (
    <AuthProvider session={session}>
      <MemoryRouter initialEntries={[initial]}>
        <Probe />
        <Routes>
          <Route path="/login" element={<SignInPage ctx={ctx} />} />
          <Route path="/magic-link" element={<MagicLinkPage ctx={ctx} />} />
          <Route path="/auth/callback" element={<SocialCallbackPage ctx={ctx} />} />
          <Route path="/login/two-factor" element={<TwoFactorPage ctx={ctx} />} />
          <Route
            path="*"
            element={
              <>
                <Here />
                <StoredToken store={store} />
              </>
            }
          />
        </Routes>
      </MemoryRouter>
    </AuthProvider>
  )
}
/** 2단계 화면에 닿았다 - 주소에는 아무것도 없고, 세션도 아직 없다, 토큰은 어느 저장소에도 없다 */
async function expectTheSecondStep(canvas: Parameters<NonNullable<Story['play']>>[0]['canvas']) {
  await expect(await canvas.findByRole('heading', { name: 'Two-step verification' })).toBeVisible()
  await expect(canvas.getByTestId('probe')).toHaveTextContent(/^\/login\/two-factor$/)
  await expect(JSON.stringify({ ...localStorage, ...sessionStorage })).not.toContain('mfa-opaque')
}

export const PasswordSignInOfAnMfaAccountGoesToTheSecondStep: Story = {
  render: () => mfaApp('/login'),
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(await canvas.findByLabelText(/Email/), 'demo@example.com')
    await userEvent.type(canvas.getByLabelText(/^Password/), 'demo{Enter}')
    await expectTheSecondStep(canvas)
    await userEvent.type(canvas.getByLabelText('Digit 1 of 6'), FAKE_TOTP_CODE)
    await expect(await canvas.findByTestId('here')).toHaveTextContent('/')
    await expect(canvas.getByTestId('token')).toHaveTextContent(FAKE_ACCESS_TOKEN)
  },
}

export const PasswordSignInKeepsTheWantedPageAcrossTheSecondStep: Story = {
  render: () => {
    const api = createFakeAuthApi({ mfa: true })
    const store = createTokenStore()
    const ctx = context({ authApi: api })
    return (
      <AuthProvider session={createAuthSession({ api, store })}>
        <MemoryRouter
          initialEntries={[{ pathname: '/login', state: { from: { pathname: '/notes' } } }]}
        >
          <Routes>
            <Route path="/login" element={<SignInPage ctx={ctx} />} />
            <Route path="/login/two-factor" element={<TwoFactorPage ctx={ctx} />} />
            <Route path="*" element={<Here />} />
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    )
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(await canvas.findByLabelText(/Email/), 'demo@example.com')
    await userEvent.type(canvas.getByLabelText(/^Password/), 'demo{Enter}')
    await userEvent.type(await canvas.findByLabelText('Digit 1 of 6'), FAKE_TOTP_CODE)
    await expect(await canvas.findByTestId('here')).toHaveTextContent('/notes')
  },
}

export const RecoveryCodeSignsInAtTheSecondStep: Story = {
  render: () => mfaApp('/login'),
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(await canvas.findByLabelText(/Email/), 'demo@example.com')
    await userEvent.type(canvas.getByLabelText(/^Password/), 'demo{Enter}')
    await userEvent.click(await canvas.findByRole('button', { name: 'Use a recovery code' }))
    await userEvent.type(canvas.getByLabelText('Recovery code'), FAKE_RECOVERY_CODE)
    await userEvent.click(canvas.getByRole('button', { name: 'Verify' }))
    await expect(await canvas.findByTestId('here')).toHaveTextContent('/')
    await expect(canvas.getByTestId('token')).toHaveTextContent(FAKE_ACCESS_TOKEN)
  },
}

export const MagicLinkOfAnMfaAccountGoesToTheSecondStep: Story = {
  render: () => mfaApp('/magic-link?token=tok'),
  play: async ({ canvas, userEvent }) => {
    await expectTheSecondStep(canvas)
    await userEvent.type(canvas.getByLabelText('Digit 1 of 6'), FAKE_TOTP_CODE)
    await expect(await canvas.findByTestId('here')).toHaveTextContent('/')
    await expect(canvas.getByTestId('token')).toHaveTextContent(FAKE_ACCESS_TOKEN)
  },
}

export const SocialCallbackOfAnMfaAccountKeepsTheWantedPageAcrossTheSecondStep: Story = {
  beforeEach: () => {
    sessionStorage.clear()
    rememberReturnTo('/notes', undefined, keys.returnTo)
  },
  render: () => {
    const api = createFakeAuthApi({ mfa: true })
    const store = createTokenStore()
    const session = createAuthSession({ api, store })
    const storage = memoryStorage()
    const flow = createSocialLoginFlow({
      providers: { google: { clientId: 'c', redirectUri: 'https://app.test/auth/callback' } },
      session,
      storage,
      createState: () => 'st',
    })
    storage.setItem(
      'skeleton.social.st',
      JSON.stringify({
        provider: 'google',
        redirectUri: 'https://app.test/auth/callback',
        purpose: 'login',
        action: 'login',
      }),
    )
    return mfaAppWith(api, store, session, '/auth/callback?code=c&state=st', { socialFlow: flow })
  },
  play: async ({ canvas, userEvent }) => {
    await expectTheSecondStep(canvas)
    await userEvent.type(canvas.getByLabelText('Digit 1 of 6'), FAKE_TOTP_CODE)
    await expect(await canvas.findByTestId('here')).toHaveTextContent('/notes')
    await expect(canvas.getByTestId('token')).toHaveTextContent(FAKE_ACCESS_TOKEN)
  },
}

export const AMfaAccountPendingDeletionAsksForTheCodeFirstThenOffersTheCancel: Story = {
  render: () => mfaApp('/login', {}, { pendingDeletion: 'with-token' }),
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(await canvas.findByLabelText(/Email/), 'demo@example.com')
    await userEvent.type(canvas.getByLabelText(/^Password/), 'demo{Enter}')
    // 탈퇴 대기 안내보다 2단계가 먼저다 - 코드를 맞춰야 취소 토큰이 나온다
    await expectTheSecondStep(canvas)
    await expect(canvas.queryByRole('heading', { name: 'Cancel the deletion?' })).toBeNull()
    await userEvent.type(canvas.getByLabelText('Digit 1 of 6'), FAKE_TOTP_CODE)
    await userEvent.click(
      await canvas.findByRole('button', { name: 'Cancel the deletion and keep using it' }),
    )
    // 취소는 2단계를 다시 묻지 않고 로그인한다
    await expect(await canvas.findByTestId('here')).toHaveTextContent('/')
    await expect(canvas.getByTestId('token')).toHaveTextContent(FAKE_ACCESS_TOKEN)
  },
}

export const TheSecondStepOpenedDirectlyOrReloadedGoesBackToSignIn: Story = {
  render: () => mfaApp('/login/two-factor'),
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole('heading', { name: 'Sign in' })).toBeVisible()
    await expect(canvas.getByTestId('probe')).toHaveTextContent(/^\/login$/)
  },
}

/* 같은 이메일로 메일 가입한 사람이 Google 로 처음 로그인하면 409 — 안내 화면에서 로그인하고 오면 로그인 수단 구역이 그 연결을 이어서 하라고 한다 */
export const SocialEmailConflictGuidesToTheLinkInTheSettings: Story = {
  beforeEach: () => sessionStorage.clear(),
  render: () => {
    const storage = memoryStorage()
    const api = createFakeAuthApi({ socialEmailConflict: true })
    const session = createAuthSession({ api, store: createTokenStore() })
    const flow = createSocialLoginFlow({
      providers: { google: { clientId: 'c', redirectUri: 'https://app.test/auth/callback' } },
      session,
      storage,
      createState: () => 'st',
    })
    storage.setItem(
      'skeleton.social.st',
      JSON.stringify({
        provider: 'google',
        redirectUri: 'https://app.test/auth/callback',
        purpose: 'login',
        action: 'login',
      }),
    )
    const ctx = context({
      authApi: api,
      // 메일(비밀번호)로만 가입한 계정 — Google 은 아직 안 붙어 있다
      accountApi: createFakeAccountApi({ onlyMethod: true }),
      socialFlow: flow,
      socialLinkFlow: createSocialLinkFlow({
        providers: { google: { clientId: 'c', redirectUri: 'https://app.test/account/link' } },
        accountApi: createFakeAccountApi({ onlyMethod: true }),
        storage: memoryStorage(),
      }),
      methods: { password: true, social: [{ provider: 'google' }] },
      paths: { ...DEFAULT_AUTH_PATHS, account: '/account' },
    })
    return (
      <AuthProvider session={session}>
        <MemoryRouter initialEntries={['/auth/callback?code=c&state=st']}>
          <Routes>
            <Route path="/auth/callback" element={<SocialCallbackPage ctx={ctx} />} />
            <Route path="/login" element={<SignInPage ctx={ctx} />} />
            <Route
              path="/account"
              element={
                <AccountPage
                  ctx={ctx}
                  settings={{ locales: [{ value: 'en', label: 'English' }] }}
                />
              }
            />
            <Route path="*" element={<Here />} />
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    )
  },
  play: async ({ canvas, userEvent }) => {
    await expect(
      await canvas.findByRole('heading', { name: 'An account with this email already exists' }),
    ).toBeVisible()
    await expect(canvas.getByText(/press "Link Google"/)).toBeVisible()
    // 막다른 길이 아니다 — 누르는 단추 둘
    await expect(canvas.getByRole('button', { name: 'Back to start' })).toBeVisible()
    await userEvent.click(canvas.getByRole('button', { name: 'Go to sign in' }))
    await userEvent.type(await canvas.findByLabelText(/^Email/), 'demo@example.com')
    await userEvent.type(canvas.getByLabelText(/^Password/), 'demo')
    await userEvent.click(canvas.getByRole('button', { name: 'Sign in' }))
    // 로그인에 성공하면 설정의 로그인 수단 구역 — 「Google 연결을 이어서」 + 강조된 Google 단추(포커스)
    await expect(await canvas.findByText('Continue linking Google')).toBeVisible()
    const link = await canvas.findByRole('button', { name: 'Link Google' })
    await expect(link).toHaveAttribute('data-link-intent', 'true')
    await expect(link).toHaveFocus()
  },
}

export const SocialEmailConflictSignInPageDoesNotPrefillTheEmail: Story = {
  render: () => (
    <AuthProvider session={anonymous()}>
      <MemoryRouter
        initialEntries={[
          {
            pathname: '/login',
            state: { from: { pathname: '/account', hash: '#methods' }, linkProvider: 'google' },
          },
        ]}
      >
        <SignInPage ctx={context()} />
      </MemoryRouter>
    </AuthProvider>
  ),
  play: async ({ canvas }) => {
    await expect(await canvas.findByLabelText(/^Email/)).toHaveValue('')
  },
}
