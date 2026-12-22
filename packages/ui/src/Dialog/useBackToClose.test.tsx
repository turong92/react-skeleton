// @vitest-environment jsdom
import { act, StrictMode } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useBackToClose } from './useBackToClose'

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

function Layer({ open, onClose }: { open: boolean; onClose: () => void }) {
  useBackToClose(open, onClose)
  return null
}

let root: Root
const outer = vi.fn()
const inner = vi.fn()
const render = async (a: boolean, b: boolean) => {
  await act(async () => {
    root.render(
      <StrictMode>
        <Layer open={a} onClose={outer} />
        <Layer open={b} onClose={inner} />
      </StrictMode>,
    )
  })
  await settle()
}
// jsdom 의 history 이동은 비동기
const settle = () => act(() => new Promise<void>((done) => setTimeout(done, 30)))
const here = () => (window.history.state as { page?: string } | null)?.page
const back = async () => {
  window.history.back()
  await settle()
}

beforeEach(() => {
  window.history.pushState({ page: 'base' }, '')
  root = createRoot(document.createElement('div'))
  outer.mockClear()
  inner.mockClear()
})
afterEach(async () => {
  await act(async () => root.unmount())
  await settle()
})

describe('useBackToClose', () => {
  it('뒤로 가기는 맨 위 창 하나만 닫는다', async () => {
    await render(true, false)
    await render(true, true)
    await back()
    expect(inner).toHaveBeenCalledTimes(1)
    expect(outer).not.toHaveBeenCalled()
  })

  it('거둘 때 주소가 달라져 있으면 뒤로 가지 않는다 — 방금 옮긴 화면을 되돌리지 않는다', async () => {
    await render(true, false)
    window.history.replaceState(window.history.state, '', '?moved=1')
    await render(false, false)
    expect(window.location.search).toBe('?moved=1')
    window.history.replaceState(window.history.state, '', window.location.pathname)
  })

  it('거둘 때 history.state 의 key 가 달라져 있어도 뒤로 가지 않는다', async () => {
    await render(true, false)
    window.history.replaceState({ ...window.history.state, key: 'next' }, '')
    await render(false, false)
    expect((window.history.state as { key?: string }).key).toBe('next')
  })

  // 아래 창의 거두기를 기다리던 리스너가 남으면 새 화면의 같은 깊이 칸을 대신 거둔다
  it('아래 창만 닫고 다른 화면으로 옮겨도, 거기서 연 창은 뒤로 가기 한 번에 하나만 닫힌다', async () => {
    await render(true, false)
    await render(true, true)
    await render(false, true)
    window.history.pushState({ page: 'next' }, '')
    await render(false, false)
    await render(true, false)
    await render(true, true)
    await back()
    expect(inner).toHaveBeenCalledTimes(1)
    expect(outer).not.toHaveBeenCalled()
  })

  it('코드로 닫으면 쌓은 칸을 거둔다 — 여럿을 한꺼번에 닫아도', async () => {
    const length = () => JSON.stringify(window.history.state)
    const base = length()
    await render(true, false)
    await render(true, true)
    await render(false, false)
    expect(length()).toBe(base)
    expect(here()).toBe('base')
    expect(outer).not.toHaveBeenCalled()
    expect(inner).not.toHaveBeenCalled()
  })
})
