// @vitest-environment jsdom
import { ApiRequestError } from '@skeleton/api-client'
import { act, StrictMode } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  createFollowsApi,
  FollowAlertToggle,
  FollowButton,
  useFollow,
  type FollowsApi,
  type FollowState,
  type UseFollowOptions,
} from './index'
;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const OFF: FollowState = { following: false, alert: false, since: null }
const ON: FollowState = { following: true, alert: true, since: '2026-01-01T00:00:00Z' }

const failure = (status: number, code: string) =>
  new ApiRequestError(
    { code, title: code, status, timestamp: '2026-01-01T00:00:00Z' },
    'trace',
    'span',
    'traceparent',
  )

/** 답을 시험이 하나씩 내주는 가짜 — `calls` 는 보낸 순서 */
function heldApi() {
  const calls: string[] = []
  const waiting: { resolve(value: unknown): void; reject(error: unknown): void }[] = []
  const send = (name: string) => {
    calls.push(name)
    return new Promise<never>((resolve, reject) =>
      waiting.push({ resolve: resolve as (v: unknown) => void, reject }),
    )
  }
  const api: FollowsApi = {
    follow: (kind, id, input) => send(`follow ${kind}/${id} ${JSON.stringify(input ?? {})}`),
    unfollow: (kind, id) => send(`unfollow ${kind}/${id}`),
    setAlert: (kind, id, on) => send(`alert ${kind}/${id} ${on}`),
    list: () => send('list'),
  }
  return {
    api,
    calls,
    answer: (value?: unknown) => act(async () => waiting.shift()!.resolve(value)),
    fail: (error: unknown) => act(async () => waiting.shift()!.reject(error)),
  }
}

let root: Root
let host: HTMLElement
const signIn = vi.fn()
beforeEach(() => {
  signIn.mockClear()
  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
})
afterEach(async () => {
  await act(async () => root.unmount())
  host.remove()
})

function Screen({ api, ...options }: { api: FollowsApi } & UseFollowOptions) {
  const follow = useFollow(api, options)
  return (
    <>
      <FollowButton follow={follow} onSignInRequired={signIn} />
      <FollowAlertToggle follow={follow} />
    </>
  )
}
const show = (api: FollowsApi, options: Partial<UseFollowOptions> = {}) =>
  act(async () =>
    root.render(<Screen api={api} kind="author" id="7" accountId="me" state={OFF} {...options} />),
  )
const button = () => host.querySelector('button')!
const toggle = () => host.querySelector<HTMLInputElement>('[role=switch]')
const click = (element: HTMLElement) => act(async () => element.click())
const alertText = () => host.querySelector('[role=alert]')?.textContent ?? null
const pressed = () => button().getAttribute('aria-pressed')

describe('createFollowsApi', () => {
  it('matches the server paths and bodies', async () => {
    const value = vi.fn().mockResolvedValue(ON)
    const noContent = vi.fn().mockResolvedValue(undefined)
    const cursor = vi.fn().mockResolvedValue({
      values: [{ targetId: '7', alert: true, since: ON.since }],
      cursor: { hasNext: true, nextCursor: 'c2' },
    })
    const api = createFollowsApi({ value, noContent, cursor })
    await api.follow('author', 'a/b')
    await api.follow('author', '7', { alert: false })
    await api.unfollow('author', '7')
    await api.setAlert('author', '7', false)
    const page = await api.list('author', { cursor: 'c1', size: 5 })
    expect(value.mock.calls).toEqual([
      ['/follows/author/a%2Fb', { method: 'PUT', data: {} }],
      ['/follows/author/7', { method: 'PUT', data: { alert: false } }],
      ['/follows/author/7/alert', { method: 'PUT', data: { on: false } }],
    ])
    expect(noContent).toHaveBeenCalledWith('/follows/author/7', { method: 'DELETE' })
    expect(cursor).toHaveBeenCalledWith('/follows/author', { params: { cursor: 'c1', size: 5 } })
    expect(page).toEqual({
      items: [{ targetId: '7', alert: true, since: ON.since }],
      nextCursor: 'c2',
    })
  })
})

describe('FollowButton', () => {
  it('changes at once, then keeps what the server said', async () => {
    const { api, calls, answer } = heldApi()
    const onChange = vi.fn()
    await show(api, { onChange })
    await click(button())
    expect(pressed()).toBe('true')
    expect(button().textContent).toBe('Following')
    expect(toggle()).toBeNull() // 서버가 확인하기 전에는 알림을 켤 수 없다
    expect(calls).toEqual(['follow author/7 {}'])
    await answer({ ...ON, alert: false })
    expect(toggle()!.checked).toBe(false)
    expect(onChange.mock.calls).toEqual([[{ ...ON, alert: false }]])
  })

  it('goes back and says so when the request fails', async () => {
    const { api, fail } = heldApi()
    const onChange = vi.fn()
    await show(api, { onChange })
    await click(button())
    await fail(new Error('offline'))
    expect(pressed()).toBe('false')
    expect(alertText()).toMatch(/try again/i)
    expect(onChange).not.toHaveBeenCalled()
    await click(button())
    expect(alertText()).toBeNull()
  })

  it('names the follow limit', async () => {
    const { api, fail } = heldApi()
    await show(api)
    await click(button())
    await fail(failure(409, 'FOLLOW.LIMIT_REACHED'))
    expect(alertText()).toMatch(/limit/i)
  })

  it.each([
    [404, /no longer available/i],
    [429, /wait/i],
  ])('a %i says what happened', async (status, words) => {
    const { api, fail } = heldApi()
    await show(api)
    await click(button())
    await fail(failure(status, 'CLIENT.HTTP_ERROR'))
    expect(pressed()).toBe('false')
    expect(alertText()).toMatch(words)
    if (status === 404) expect(alertText()).not.toMatch(/again/i)
  })

  it('pressed again while sending: only the last intent is left, one request at a time', async () => {
    const { api, calls, answer } = heldApi()
    await show(api)
    await click(button())
    await click(button())
    expect(pressed()).toBe('false')
    expect(calls).toHaveLength(1)
    await answer(ON)
    expect(calls).toEqual(['follow author/7 {}', 'unfollow author/7'])
    await answer()
    expect(pressed()).toBe('false')
    expect(calls).toHaveLength(2)
  })

  it('three presses end where the first request already is: nothing more is sent', async () => {
    const { api, calls, answer } = heldApi()
    await show(api)
    for (let i = 0; i < 3; i++) await click(button())
    await answer(ON)
    expect(pressed()).toBe('true')
    expect(calls).toHaveLength(1)
  })

  it('a failure under a newer intent sends the newer intent instead of trusting the old state', async () => {
    const { api, calls, answer, fail } = heldApi()
    await show(api)
    await click(button())
    await click(button())
    await fail(new Error('timeout')) // 서버는 받았을 수도 있다
    expect(calls[1]).toBe('unfollow author/7')
    await answer()
    expect(pressed()).toBe('false')
    expect(alertText()).toBeNull()
  })

  it('unfollow then follow again keeps the alert choice', async () => {
    const { api, calls, answer } = heldApi()
    await show(api, { state: { ...ON, alert: false } })
    await click(button())
    await click(button())
    await answer()
    expect(calls).toEqual(['unfollow author/7', 'follow author/7 {"alert":false}'])
  })

  it('signed out: asks to sign in and sends nothing', async () => {
    const { api, calls } = heldApi()
    await show(api, { accountId: null, state: ON })
    expect(pressed()).toBe('false')
    expect(toggle()).toBeNull()
    await click(button())
    expect(signIn).toHaveBeenCalledTimes(1)
    expect(calls).toEqual([])
  })
})

describe('FollowAlertToggle', () => {
  it('turns the alert off at once and back on failure', async () => {
    const { api, calls, fail } = heldApi()
    await show(api, { state: ON })
    await click(toggle()!)
    expect(toggle()!.checked).toBe(false)
    expect(calls).toEqual(['alert author/7 false'])
    await fail(new Error('offline'))
    expect(toggle()!.checked).toBe(true)
    expect(alertText()).toMatch(/try again/i)
  })

  it('409 NOT_FOLLOWING: both controls show the truth, the reason stays, nothing re-follows', async () => {
    const { api, calls, fail } = heldApi()
    const onChange = vi.fn()
    await show(api, { state: ON, onChange })
    await click(toggle()!)
    await click(toggle()!)
    await fail(failure(409, 'FOLLOW.NOT_FOLLOWING'))
    expect(pressed()).toBe('false')
    expect(toggle()).toBeNull()
    expect(alertText()).toMatch(/not following/i)
    expect(calls).toHaveLength(1)
    expect(onChange.mock.calls).toEqual([[OFF]])
  })

  it('409 NOT_FOLLOWING does not cancel a follow the user pressed after it', async () => {
    const { api, calls, answer, fail } = heldApi()
    await show(api, { state: ON })
    await click(toggle()!)
    await click(button())
    await click(button())
    await fail(failure(409, 'FOLLOW.NOT_FOLLOWING'))
    expect(calls).toEqual(['alert author/7 false', 'follow author/7 {"alert":false}'])
    await answer({ ...ON, alert: false })
    expect(pressed()).toBe('true')
    expect(alertText()).toBeNull()
  })

  it('keeps the focus when the focused switch goes away', async () => {
    const { api, fail } = heldApi()
    await show(api, { state: ON })
    await act(async () => toggle()!.focus())
    await click(toggle()!)
    await fail(failure(409, 'FOLLOW.NOT_FOLLOWING'))
    expect(toggle()).toBeNull()
    expect(document.activeElement).toBe(host.querySelector('[role=alert]'))
  })
})

describe('useFollow', () => {
  it('another account never sees or sends what the previous one started', async () => {
    const { api, calls, answer } = heldApi()
    const onChange = vi.fn()
    await show(api, { onChange })
    await click(button())
    await click(button())
    await show(api, { accountId: 'you', onChange })
    expect(pressed()).toBe('false')
    await answer(ON)
    expect(pressed()).toBe('false')
    expect(calls).toHaveLength(1) // 앞 계정의 남은 취소를 새 계정 로그인으로 보내지 않는다
    expect(onChange).not.toHaveBeenCalled()
  })

  it('takes a new state from the app, but not in the middle of sending', async () => {
    const { api, answer } = heldApi()
    await show(api)
    await show(api, { state: ON })
    expect(pressed()).toBe('true')
    await click(button())
    await show(api, { state: { ...ON, alert: false } })
    expect(pressed()).toBe('false')
    await answer()
    expect(pressed()).toBe('false')
  })

  it('a state that came while sending is applied when the request fails', async () => {
    const { api, fail } = heldApi()
    const onChange = vi.fn()
    await show(api, { state: ON, onChange })
    await click(toggle()!)
    await show(api, { state: OFF, onChange }) // 다른 곳에서 취소했다
    expect(pressed()).toBe('true')
    await fail(new Error('offline'))
    expect(pressed()).toBe('false')
    expect(toggle()).toBeNull()
    expect(onChange).not.toHaveBeenCalled()
  })

  it('no error is left when the state that came shows the request went through', async () => {
    const { api, fail } = heldApi()
    await show(api)
    await click(button())
    await show(api, { state: ON })
    await fail(new Error('timeout'))
    expect(pressed()).toBe('true')
    expect(alertText()).toBeNull()
  })

  it('a state older than a later answer is not applied', async () => {
    const { api, answer, fail } = heldApi()
    await show(api)
    await click(button())
    await show(api, { state: { ...OFF, since: '2025-01-01T00:00:00Z' } })
    await click(button())
    await answer(ON)
    await fail(new Error('offline'))
    expect(pressed()).toBe('true')
  })

  it('unmounted: what was not sent yet is dropped, what the server confirmed is still told', async () => {
    const { api, calls, answer } = heldApi()
    const onChange = vi.fn()
    await show(api, { onChange })
    await click(button())
    await click(button())
    await act(async () => root.render(null))
    await answer(ON)
    expect(calls).toHaveLength(1)
    expect(onChange.mock.calls).toEqual([[ON]])
  })

  it('works under StrictMode, which mounts twice', async () => {
    const { api, calls, answer } = heldApi()
    const onChange = vi.fn()
    await act(async () =>
      root.render(
        <StrictMode>
          <Screen api={api} kind="author" id="7" accountId="me" state={OFF} onChange={onChange} />
        </StrictMode>,
      ),
    )
    await click(button())
    await click(button())
    await answer(ON)
    await answer()
    expect(calls).toEqual(['follow author/7 {}', 'unfollow author/7'])
    await click(button())
    await answer(ON)
    expect(onChange.mock.calls).toEqual([[ON]])
  })

  it('leaving the target still delivers the last intent to that target', async () => {
    const { api, calls, answer } = heldApi()
    const first = vi.fn()
    const second = vi.fn()
    await show(api, { onChange: first })
    await click(button())
    await click(button())
    await show(api, { id: '8', onChange: second })
    await answer(ON)
    await answer()
    expect(calls).toEqual(['follow author/7 {}', 'unfollow author/7'])
    expect(second).not.toHaveBeenCalled()
  })
})
