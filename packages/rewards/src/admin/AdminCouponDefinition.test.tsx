// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, describe, expect, it } from 'vitest'
import { AdminCouponDefinition, type AdminCouponDefinitionProps } from './AdminCouponDefinition'
;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

let root: Root | undefined
let host: HTMLElement | undefined
afterEach(() => {
  act(() => root?.unmount())
  host?.remove()
})

const never = () => new Promise<never>(() => {})

async function mount(listCouponDefinitions: () => Promise<never>) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, retryDelay: 0 } } })
  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
  const api = {
    listCouponDefinitions,
    couponStats: never,
    listDefinitionCoupons: never,
  } as unknown as AdminCouponDefinitionProps['api']
  act(() =>
    root!.render(
      <QueryClientProvider client={client}>
        <AdminCouponDefinition api={api} definitionId="d1" back={<a href="/coupons">Back</a>} />
      </QueryClientProvider>,
    ),
  )
  for (let i = 0; i < 5; i++)
    await act(async () => void (await new Promise((r) => setTimeout(r, 0))))
}

describe('AdminCouponDefinition 돌아가기', () => {
  it('읽는 중에도 남는다', async () => {
    await mount(never)
    expect(host!.querySelector('a[href="/coupons"]')).toBeTruthy()
  })

  it('읽기 실패에도 남는다', async () => {
    await mount(async () => Promise.reject(new Error('down')))
    expect(host!.querySelector('[role="alert"]')).toBeTruthy()
    expect(host!.querySelector('a[href="/coupons"]')).toBeTruthy()
  })
})
