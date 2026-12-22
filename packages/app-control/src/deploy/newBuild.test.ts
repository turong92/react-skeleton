// @vitest-environment jsdom
import { act, createElement } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { isNewerBuild, useNewBuild } from './newBuild'

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

/** 훅 하나를 올린다 — 마지막 값과 내리기를 돌려준다 */
async function mount(current: string) {
  const seen = { stale: false }
  function Probe() {
    seen.stale = useNewBuild({ current })
    return null
  }
  const root = createRoot(document.createElement('div'))
  await act(async () => root.render(createElement(Probe)))
  return { seen, unmount: () => act(async () => root.unmount()) }
}
const comeBack = () =>
  act(async () => {
    window.dispatchEvent(new Event('focus'))
    document.dispatchEvent(new Event('visibilitychange'))
  })
const served = (build: string) => new Response(JSON.stringify({ build }))

afterEach(() => vi.unstubAllGlobals())

describe('useNewBuild', () => {
  it('focus 와 visibilitychange 가 겹쳐도 읽는 중이면 다시 읽지 않는다', async () => {
    let answer: (res: Response) => void = () => {}
    const fetch = vi.fn(() => new Promise<Response>((done) => (answer = done)))
    vi.stubGlobal('fetch', fetch)
    const hook = await mount('100')
    await comeBack()
    expect(fetch).toHaveBeenCalledTimes(1)
    await act(async () => answer(served('100')))
    await comeBack() // 끝난 뒤에는 다시 읽는다
    expect(fetch).toHaveBeenCalledTimes(2)
    await hook.unmount()
  })

  it('새 판을 안 뒤에는 더 읽지 않는다', async () => {
    const fetch = vi.fn(async () => served('200'))
    vi.stubGlobal('fetch', fetch)
    const hook = await mount('100')
    await comeBack()
    expect(hook.seen.stale).toBe(true)
    await comeBack()
    expect(fetch).toHaveBeenCalledTimes(1)
    await hook.unmount()
  })

  it('개발 빌드(dev)는 읽지 않는다', async () => {
    const fetch = vi.fn(async () => served('200'))
    vi.stubGlobal('fetch', fetch)
    const hook = await mount('dev')
    await comeBack()
    expect(fetch).not.toHaveBeenCalled()
    await hook.unmount()
  })
})

describe('isNewerBuild', () => {
  it('서버의 빌드 번호가 내 것과 다를 때만 참 — 개발 · 못 읽음은 거짓', () => {
    expect(isNewerBuild('100', { build: '200' })).toBe(true)
    expect(isNewerBuild('100', { build: '100' })).toBe(false)
    expect(isNewerBuild('dev', { build: '200' })).toBe(false)
    expect(isNewerBuild('100', null)).toBe(false)
    expect(isNewerBuild('100', { build: 7 })).toBe(false)
  })
})
