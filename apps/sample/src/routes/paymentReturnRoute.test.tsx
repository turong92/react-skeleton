// @vitest-environment jsdom
import { AuthProvider } from '@skeleton/auth'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, StrictMode } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { afterEach, beforeAll, expect, it, vi } from 'vitest'
import { authSession } from '../auth/session'
import { paymentApi } from '../cheer/api'
import { routes } from './routes'
;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const file = vi.hoisted(() => ({ asked: false, arrive: () => {} }))
vi.mock('./paymentPages', async (original) => {
  file.asked = true
  await new Promise<void>((resolve) => (file.arrive = resolve))
  return original()
})

// 진짜 화면 파일을 처음 읽는 시간은 부하에 따라 1초를 넘는다 — 승인을 기다리는 `waitFor` 가 떠안지 않게 먼저 다 읽는다
beforeAll(async () => {
  await vi.importActual('./paymentPages')
})

let root: Root | undefined
afterEach(async () => {
  await act(async () => root?.unmount())
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

it('결제창에서 돌아온 화면 파일이 늦게 와도 승인은 주소의 값으로 한 번만 간다', async () => {
  vi.stubGlobal('fetch', () => new Promise(() => undefined))
  const confirm = vi.spyOn(paymentApi, 'confirmOrder').mockReturnValue(new Promise(() => undefined))
  authSession.signIn({
    accessToken: 't',
    tokenType: 'Bearer',
    expiresAt: '2099-01-01T00:00:00Z',
    principal: { accountId: 'acc_1', roles: [], permissions: [] },
  })
  const router = createMemoryRouter(routes, {
    initialEntries: ['/payments/return?paymentKey=pk_1&orderId=ord_1&amount=3000'],
  })
  root = createRoot(document.createElement('div'))
  await act(async () =>
    root?.render(
      <StrictMode>
        <QueryClientProvider client={new QueryClient()}>
          <AuthProvider session={authSession}>
            <RouterProvider router={router} />
          </AuthProvider>
        </QueryClientProvider>
      </StrictMode>,
    ),
  )
  await vi.waitFor(() => expect(file.asked).toBe(true))
  expect(confirm).not.toHaveBeenCalled()
  file.arrive()
  await vi.waitFor(async () => {
    await act(async () => void (await new Promise((r) => setTimeout(r, 20))))
    expect(confirm).toHaveBeenCalled()
  })
  await act(async () => void (await new Promise((r) => setTimeout(r, 50))))
  expect(confirm).toHaveBeenCalledTimes(1)
  expect(confirm).toHaveBeenCalledWith('ord_1', { providerPaymentId: 'pk_1', amount: 3000 })
})
