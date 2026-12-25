// @vitest-environment jsdom
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { createMemoryRouter, MemoryRouter, RouterProvider, useRoutes } from 'react-router-dom'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { AuthProvider } from '../AuthProvider'
import { createAuthSession } from '../session'
import { createSocialLinkFlow } from '../socialLink'
import { authStorageKeys } from '../storageKeys'
import { createTokenStore } from '../tokenStore'
import { createAuthRoutes } from '../routes/createAuthRoutes'
import { createFakeAccountApi } from './fakeAccountApi'
import { createFakeAuthApi, FAKE_ACCESS_TOKEN } from './fakeAuthApi'
;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

// jsdom 에 없는 것
Element.prototype.scrollIntoView = () => {}
HTMLDialogElement.prototype.showModal = function () {
  this.open = true
}
HTMLDialogElement.prototype.close = function () {
  this.open = false
}

const file = vi.hoisted(() => ({ accountFails: false }))
vi.mock('../routes/accountPage', async (original) => {
  if (file.accountFails) throw new TypeError('Failed to fetch dynamically imported module')
  return original()
})

const callback = 'https://app.test/account/link-callback'
const start = '/account/link-callback?code=fresh&state=st'

/** 이메일을 바꾸려고 네이버로 본인 확인을 하고 막 돌아온 상태 */
function setup() {
  const keys = authStorageKeys('t')
  window.sessionStorage.setItem(
    `${keys.socialLink}st`,
    JSON.stringify({
      provider: 'naver',
      redirectUri: callback,
      purpose: 'link',
      action: 'reauth',
      context: {
        accountId: 'acct-demo',
        action: { kind: 'email-change', newEmail: 'next@example.com' },
      },
    }),
  )
  const store = createTokenStore()
  store.set(FAKE_ACCESS_TOKEN)
  const api = createFakeAuthApi()
  const session = createAuthSession({ api, store })
  const accountApi = createFakeAccountApi()
  const routes = createAuthRoutes({
    session,
    namespace: 't',
    authApi: api,
    accountApi,
    socialLinkFlow: createSocialLinkFlow({
      providers: { naver: { clientId: 'c', redirectUri: callback } },
      accountApi,
      storage: window.sessionStorage,
      storagePrefix: keys.socialLink,
    }),
    methods: { password: true, social: [{ provider: 'naver' }] },
    settings: { locales: [{ value: 'en', label: 'English' }] },
  })
  const host = document.createElement('div')
  document.body.append(host)
  const root = createRoot(host)
  return { keys, session, routes, host, root }
}
const settled = () => act(async () => void (await new Promise((r) => setTimeout(r, 50))))

// 진짜 화면 파일을 처음 읽는 시간은 부하에 따라 1초를 넘는다 — 화면을 기다리는 `waitFor` 가 떠안지 않게 먼저 다 읽는다.
// 원본만 읽으므로 가짜(`vi.mock`)와 라우트의 묶음은 아직 받지 않은 상태다
beforeAll(async () => {
  await vi.importActual('../routes/callbackPages')
  await vi.importActual('../routes/accountPage')
})

afterEach(() => {
  file.accountFails = false
  window.sessionStorage.clear()
  document.body.replaceChildren()
})

describe('연결 콜백(/account/link-callback) → 계정 설정(/account)', () => {
  // 코드를 쓴 뒤에 설정 파일을 못 받으면 본인 확인을 처음부터 다시 해야 한다. 받은 묶음은 모듈에 남으므로 이 시험이 맨 앞이다
  it('설정 파일을 못 받으면 인가 코드를 쓰기 전에 멈춰 다시 시도할 수 있다', async () => {
    file.accountFails = true
    const { keys, session, routes, host, root } = setup()
    const router = createMemoryRouter(routes, { initialEntries: [start] })
    await act(async () =>
      root.render(
        <AuthProvider session={session}>
          <RouterProvider router={router} />
        </AuthProvider>,
      ),
    )
    await vi.waitFor(async () => {
      await settled()
      expect(host.querySelector('button')?.textContent).toBe('Try again')
    })
    expect(router.state.location.pathname).toBe('/account/link-callback')
    expect(router.state.location.search).toBe('?code=fresh&state=st')
    expect(window.sessionStorage.getItem(`${keys.socialLink}st`)).not.toBeNull()
    await act(async () => root.unmount())
  })

  // 두 라우트는 같은 가드 아래 형제라 라우터가 화면 자리를 다시 쓴다
  it('데이터 라우터: 본인 확인을 마치면 설정 화면이 열린다', async () => {
    const { session, routes, host, root } = setup()
    const router = createMemoryRouter(routes, { initialEntries: [start] })
    await act(async () =>
      root.render(
        <AuthProvider session={session}>
          <RouterProvider router={router} />
        </AuthProvider>,
      ),
    )
    await vi.waitFor(async () => {
      await settled()
      expect(router.state.location.pathname).toBe('/account')
      expect(host.querySelector('section')).not.toBeNull()
    })
    expect(host.textContent).not.toContain('Unexpected Application Error')
    await act(async () => root.unmount())
  })

  it('useRoutes: 본인 확인을 마치면 설정 화면이 열린다', async () => {
    const { session, routes, host, root } = setup()
    const Routed = () => useRoutes(routes)
    await act(async () =>
      root.render(
        <AuthProvider session={session}>
          <MemoryRouter initialEntries={[start]}>
            <Routed />
          </MemoryRouter>
        </AuthProvider>,
      ),
    )
    await vi.waitFor(async () => {
      await settled()
      expect(host.querySelector('section')).not.toBeNull()
    })
    await act(async () => root.unmount())
  })
})
