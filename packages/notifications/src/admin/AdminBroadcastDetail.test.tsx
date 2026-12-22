// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, describe, expect, it } from 'vitest'
import { AdminBroadcastDetail, type AdminBroadcastDetailProps } from './AdminBroadcastDetail'
import { mergeBroadcastLabels } from './adminErrors'
;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const labels = mergeBroadcastLabels()

let root: Root | undefined
let host: HTMLElement | undefined
afterEach(() => {
  act(() => root?.unmount())
  host?.remove()
})

async function mount(get: AdminBroadcastDetailProps['api']['get']) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, retryDelay: 0 } } })
  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
  const api = { get } as unknown as AdminBroadcastDetailProps['api']
  act(() =>
    root!.render(
      <QueryClientProvider client={client}>
        <AdminBroadcastDetail api={api} id="b1" back={<a href="/broadcasts">Back</a>} />
      </QueryClientProvider>,
    ),
  )
  for (let i = 0; i < 5; i++)
    await act(async () => void (await new Promise((r) => setTimeout(r, 0))))
}

describe('AdminBroadcastDetail 돌아가기', () => {
  it('읽는 중에도 남는다', async () => {
    await mount(() => new Promise(() => {}))
    expect(host!.querySelector('a[href="/broadcasts"]')).toBeTruthy()
  })

  it('읽기 실패에도 남는다', async () => {
    await mount(async () => Promise.reject(new Error('down')))
    expect(host!.querySelector('[role="alert"]')).toBeTruthy()
    expect(host!.textContent).toContain(labels.retry)
    expect(host!.querySelector('a[href="/broadcasts"]')).toBeTruthy()
  })
})
