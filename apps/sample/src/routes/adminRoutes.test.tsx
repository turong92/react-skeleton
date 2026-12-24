// @vitest-environment jsdom
import { AuthProvider, koAuthLabels } from '@skeleton/auth'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { createMemoryRouter, Outlet, RouterProvider } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { authSession } from '../auth/session'
import { adminRoutes } from './adminRoutes'
;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const file = vi.hoisted(() => ({ asked: 0, arrive: () => {} }))
vi.mock('./adminPages', async () => {
  file.asked += 1
  await new Promise<void>((resolve) => (file.arrive = resolve))
  return {
    AdminPaymentsPage: () => <p>결제 목록</p>,
    AdminAccountsPage: () => <p>계정 목록</p>,
  }
})

const signIn = (permissions: string[]) =>
  authSession.signIn({
    accessToken: `t-${permissions.join()}`,
    tokenType: 'Bearer',
    expiresAt: '2099-01-01T00:00:00Z',
    principal: { accountId: 'acc_1', roles: [], permissions },
  })

let root: Root
async function open(at: string) {
  const router = createMemoryRouter(
    [
      {
        element: (
          <main>
            <Outlet />
          </main>
        ),
        children: [{ path: '/', element: <p>첫 화면</p> }, ...adminRoutes],
      },
    ],
    { initialEntries: [at] },
  )
  const host = document.createElement('div')
  root = createRoot(host)
  await act(async () =>
    root.render(
      <AuthProvider session={authSession}>
        <RouterProvider router={router} />
      </AuthProvider>,
    ),
  )
  return { router, text: () => host.textContent }
}
const settled = () => act(async () => void (await new Promise((r) => setTimeout(r, 20))))

afterEach(() => act(async () => root.unmount()))

// 받은 묶음은 모듈에 남으므로 순서가 있다: 거절이 먼저, 받기가 나중
describe('adminRoutes', () => {
  it('권한이 없으면 안내만 보이고 운영자 파일을 받지 않는다 — 주소로 바로 와도, 화면을 옮겨 와도', async () => {
    signIn(['account.read'])
    const direct = await open('/admin/payments')
    await settled()
    expect(direct.text()).toContain(koAuthLabels.blockedTitle)
    await act(async () => void direct.router.navigate('/'))
    await act(async () => void direct.router.navigate('/admin/payments'))
    await settled()
    expect(direct.router.state.location.pathname).toBe('/admin/payments')
    expect(file.asked).toBe(0)
  })

  it('권한이 있으면 다 받을 때까지 지금 화면이 남고, 다른 권한의 이웃 화면으로 옮겨도 그 화면이 나온다', async () => {
    signIn(['account.read', 'payment.read'])
    const app = await open('/')
    await act(async () => void app.router.navigate('/admin/accounts'))
    await vi.waitFor(() => expect(file.asked).toBe(1))
    expect(app.text()).toBe('첫 화면')
    file.arrive()
    await vi.waitFor(async () => {
      await settled()
      expect(app.text()).toBe('계정 목록')
    })
    await act(async () => void app.router.navigate('/admin/payments'))
    await settled()
    expect(app.text()).toBe('결제 목록')
    expect(file.asked).toBe(1)
    // 보고 있다가 권한을 잃으면 이미 받은 화면도 바로 사라진다
    await act(async () => signIn(['account.read']))
    expect(app.text()).not.toContain('결제 목록')
  })
})
