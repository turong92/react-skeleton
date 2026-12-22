// @vitest-environment jsdom
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { useUnsavedGuard } from './useUnsavedGuard'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

describe('useUnsavedGuard', () => {
  it('저장 안 된 동안 다른 화면으로의 이동을 막고, allowLeave 뒤에는 보낸다', async () => {
    let guard!: ReturnType<typeof useUnsavedGuard>
    function Edit() {
      guard = useUnsavedGuard(true)
      return null
    }
    const router = createMemoryRouter(
      [
        { path: '/edit', element: <Edit /> },
        { path: '/list', element: null },
      ],
      { initialEntries: ['/edit'] },
    )
    const root = createRoot(document.createElement('div'))
    await act(async () => root.render(<RouterProvider router={router} />))

    await act(async () => void router.navigate('/edit?q=1'))
    expect(router.state.location.search).toBe('?q=1')
    await act(async () => void router.navigate('/list'))
    expect(router.state.location.pathname).toBe('/edit')
    expect(guard.blocker.state).toBe('blocked')
    const unload = new Event('beforeunload', { cancelable: true })
    window.dispatchEvent(unload)
    expect(unload.defaultPrevented).toBe(true)

    await act(async () => guard.blocker.reset?.())
    guard.allowLeave()
    await act(async () => void router.navigate('/list'))
    expect(router.state.location.pathname).toBe('/list')
    await act(async () => root.unmount())
  })
})
