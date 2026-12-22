// @vitest-environment jsdom
import { act, useState } from 'react'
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

  // 한 번 허용한 것이 남으면 다음 편집분이 경고 없이 버려진다
  it('allowLeave 는 화면이 바뀌거나 저장된 상태가 되면 풀린다', async () => {
    let guard!: ReturnType<typeof useUnsavedGuard>
    let setUnsaved!: (value: boolean) => void
    function Edit() {
      const [unsaved, set] = useState(true)
      setUnsaved = set
      guard = useUnsavedGuard(unsaved)
      return null
    }
    const router = createMemoryRouter(
      [
        { path: '/edit/:id', element: <Edit /> },
        { path: '/list', element: null },
      ],
      { initialEntries: ['/edit/1'] },
    )
    const root = createRoot(document.createElement('div'))
    await act(async () => root.render(<RouterProvider router={router} />))
    const unloadBlocked = () => {
      const event = new Event('beforeunload', { cancelable: true })
      window.dispatchEvent(event)
      return event.defaultPrevented
    }

    guard.allowLeave()
    expect(unloadBlocked()).toBe(false)
    await act(async () => void router.navigate('/edit/2'))
    expect(router.state.location.pathname).toBe('/edit/2')
    expect(unloadBlocked()).toBe(true)
    await act(async () => void router.navigate('/list'))
    expect(router.state.location.pathname).toBe('/edit/2')

    await act(async () => guard.blocker.reset?.())
    guard.allowLeave()
    await act(async () => setUnsaved(false))
    await act(async () => setUnsaved(true))
    await act(async () => void router.navigate('/list'))
    expect(router.state.location.pathname).toBe('/edit/2')
    await act(async () => root.unmount())
  })
})
