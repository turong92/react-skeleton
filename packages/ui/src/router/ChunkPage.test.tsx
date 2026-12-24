// @vitest-environment jsdom
import { act, StrictMode, useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import { createMemoryRouter, RouterProvider, type RouteObject } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { createChunk, type Chunk } from './chunk'
import { ChunkPage } from './ChunkPage'
;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

type Page = { name: string }
const labels = { failed: '못 받았어요', retry: '다시 시도' }

function route(
  path: string,
  chunk: Chunk<Page>,
  children = (page: Page) => <p>{page.name}</p>,
): RouteObject {
  const loading = <p>여는 중</p>
  return {
    path,
    lazy: chunk.routeLazy,
    hydrateFallbackElement: loading,
    element: (
      <ChunkPage chunk={chunk} loading={loading} labels={labels}>
        {children}
      </ChunkPage>
    ),
  }
}

async function open(routes: RouteObject[], at: string) {
  const router = createMemoryRouter(routes, { initialEntries: [at] })
  const host = document.createElement('div')
  const root = createRoot(host)
  await act(async () =>
    root.render(
      <StrictMode>
        <RouterProvider router={router} />
      </StrictMode>,
    ),
  )
  return { router, host, close: () => act(async () => root.unmount()) }
}

describe('ChunkPage', () => {
  it('화면을 옮기면 파일을 다 받을 때까지 지금 화면이 남고, 로딩을 거치지 않고 새 화면이 나온다', async () => {
    let arrive!: (page: Page) => void
    const chunk = createChunk(() => new Promise<Page>((resolve) => (arrive = resolve)))
    const app = await open([{ path: '/', element: <p>첫 화면</p> }, route('/a', chunk)], '/')
    await act(async () => void app.router.navigate('/a'))
    expect(app.host.textContent).toBe('첫 화면')
    await act(async () => arrive({ name: 'A' }))
    expect(app.host.textContent).toBe('A')
    await app.close()
  })

  it('다른 묶음의 화면으로 옮기면 그 묶음으로 그린다 — 앞 화면의 묶음을 쥐고 있지 않는다', async () => {
    const a = createChunk(async () => ({ name: 'A' }))
    const b = createChunk(async () => ({ name: 'B' }))
    const app = await open([route('/a', a), route('/b', b)], '/a')
    expect(app.host.textContent).toBe('A')
    await act(async () => void app.router.navigate('/b'))
    expect(app.host.textContent).toBe('B')
    await app.close()
  })

  // 결제 돌아오기처럼 한 번만 처리할 화면 — 로딩에서 화면으로 바뀌는 동안 붙었다 떨어지지 않는다
  it('첫 방문에는 자리를 보이다가 화면을 한 번만 붙인다', async () => {
    const mounted = vi.fn()
    function Once({ name }: Page) {
      useEffect(() => mounted(), [])
      return <p>{name}</p>
    }
    let arrive!: (page: Page) => void
    const chunk = createChunk(() => new Promise<Page>((resolve) => (arrive = resolve)))
    const page = route('/a', chunk, (m) => <Once name={m.name} />)
    const app = await open([page], '/a')
    expect(app.host.textContent).toBe('여는 중')
    await act(async () => arrive({ name: 'A' }))
    expect(app.host.textContent).toBe('A')
    expect(mounted).toHaveBeenCalledTimes(2) // StrictMode 가 한 번 붙일 때 두 번 부른다
    await app.close()
  })

  it('파일을 못 받으면 라우터 오류가 아니라 그 자리에 「다시 시도」', async () => {
    const chunk = createChunk<Page>(() => Promise.reject(new TypeError('Failed to fetch')))
    const app = await open([{ path: '/', element: <p>첫 화면</p> }, route('/a', chunk)], '/')
    await act(async () => void app.router.navigate('/a'))
    expect(app.router.state.location.pathname).toBe('/a')
    expect(app.host.textContent).toContain('못 받았어요')
    expect(app.host.querySelector('button')?.textContent).toBe('다시 시도')
    await app.close()
  })
})
