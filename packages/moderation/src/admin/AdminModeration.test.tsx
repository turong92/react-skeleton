// @vitest-environment jsdom
import { ApiRequestError, ErrorCodes } from '@skeleton/api-client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, type ReactNode } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { ModerationAdminApi } from '../moderationApi'
import type { ModerationTarget, QueueItem } from '../types'
import { AdminModerationQueue } from './AdminModerationQueue'
import { AdminModerationTargets } from './AdminModerationTargets'
import { moderationErrorMessage } from './errors'
import { defaultModerationLabels } from './labels.en'
;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const item = (over: Partial<QueueItem> = {}): QueueItem => ({
  targetKind: 'post',
  targetId: 'p1',
  openReports: 3,
  latestReportAt: '2026-12-03T00:00:00Z',
  reasons: { spam: 2, abuse: 1 },
  latestSnapshot: 'buy cheap watches now',
  status: 'OPEN',
  hiddenBy: null,
  restorable: true,
  ...over,
})
const target = (over: Partial<ModerationTarget> = {}): ModerationTarget => ({
  kind: 'post',
  id: 'p1',
  status: 'OPEN',
  hiddenBy: null,
  restorable: true,
  updatedAt: '2026-12-03T00:00:00Z',
  updatedBy: null,
  ...over,
})

function fakeApi(over: Partial<ModerationAdminApi> = {}): ModerationAdminApi {
  return {
    basePath: '/apps/story/admin/moderation',
    queue: vi.fn(async () => ({ items: [item()], nextCursor: null })),
    targets: vi.fn(async () => ({ items: [target()], nextCursor: null })),
    uphold: vi.fn(async () => target({ status: 'HIDDEN' })),
    dismiss: vi.fn(async () => target()),
    hide: vi.fn(async () => target({ status: 'HIDDEN', hiddenBy: 'OPERATOR' })),
    unhide: vi.fn(async () => target()),
    ...over,
  }
}

const failure = (code: string, status: number) =>
  new ApiRequestError(
    { code, status, title: 'x', timestamp: '2026-12-03T00:00:00Z' },
    't',
    's',
    'p',
  )
const conflict = () => failure(ErrorCodes.MODERATION_NOT_RESTORABLE, 409)

let root: Root | undefined
let host: HTMLElement | undefined
afterEach(() => {
  act(() => root?.unmount())
  host?.remove()
  root = host = undefined
})

const settle = async () => {
  for (let i = 0; i < 5; i++)
    await act(async () => void (await new Promise((r) => setTimeout(r, 0))))
}
async function mount(node: ReactNode) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, retryDelay: 0 } } })
  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
  act(() => root!.render(<QueryClientProvider client={client}>{node}</QueryClientProvider>))
  await settle()
}
const button = (name: string | RegExp) =>
  [...document.querySelectorAll('button')].find((b) => {
    const label = b.getAttribute('aria-label') ?? b.textContent ?? ''
    return typeof name === 'string' ? label === name : name.test(label)
  })
const press = async (name: string | RegExp) => {
  const target = button(name)
  expect(target, `button ${String(name)}`).toBeDefined()
  act(() => target!.click())
  await settle()
}
const text = () => document.body.textContent ?? ''

describe('AdminModerationQueue', () => {
  it('lists a row per target with kind, id, report count, reasons and the snapshot preview', async () => {
    await mount(<AdminModerationQueue api={fakeApi()} />)
    expect(text()).toContain('post')
    expect(text()).toContain('p1')
    expect(text()).toContain('3')
    expect(text()).toContain('spam ×2')
    expect(text()).toContain('abuse ×1')
    expect(text()).toContain('buy cheap watches now')
  })

  it('upholding sends that target to uphold and dismissing sends it to dismiss', async () => {
    const api = fakeApi()
    await mount(<AdminModerationQueue api={api} />)
    await press(/^Uphold/)
    expect(api.uphold).toHaveBeenCalledWith({ kind: 'post', id: 'p1' })
    await press(/^Dismiss/)
    expect(api.dismiss).toHaveBeenCalledWith({ kind: 'post', id: 'p1' })
  })

  it('hides the action buttons without moderation.manage', async () => {
    const asked: string[] = []
    await mount(
      <AdminModerationQueue
        api={fakeApi()}
        can={(key) => {
          asked.push(key)
          return false
        }}
      />,
    )
    expect(text()).toContain('p1')
    expect(button(/^Uphold/)).toBeUndefined()
    expect(button(/^Dismiss/)).toBeUndefined()
    expect(asked).toContain('moderation.manage')
  })

  it('opens the next page with the cursor the server gave', async () => {
    const queue = vi
      .fn()
      .mockResolvedValueOnce({ items: [item()], nextCursor: 'c1' })
      .mockResolvedValueOnce({ items: [item({ targetId: 'p2' })], nextCursor: null })
    await mount(<AdminModerationQueue api={fakeApi({ queue })} />)
    expect(queue).toHaveBeenLastCalledWith({ limit: 50 })
    await press('Load more')
    expect(queue).toHaveBeenLastCalledWith({ cursor: 'c1', limit: 50 })
    expect(text()).toContain('p2')
    expect(button('Load more')).toBeUndefined()
  })

  it('keeps the rows already read when Load more fails, and retries that page', async () => {
    const queue = vi
      .fn()
      .mockResolvedValueOnce({ items: [item()], nextCursor: 'c1' })
      .mockRejectedValueOnce(new Error('boom'))
      .mockRejectedValueOnce(new Error('boom'))
      .mockResolvedValueOnce({ items: [item({ targetId: 'p2' })], nextCursor: null })
    await mount(<AdminModerationQueue api={fakeApi({ queue })} />)
    await press('Load more')
    expect(text()).toContain('p1')
    expect(text()).toContain(defaultModerationLabels.loadMoreFailed)
    await press(defaultModerationLabels.retry)
    expect(queue).toHaveBeenLastCalledWith({ cursor: 'c1', limit: 50 })
    expect(text()).toContain('p2')
    expect(text()).not.toContain(defaultModerationLabels.loadMoreFailed)
  })

  it('says so when nothing is waiting', async () => {
    await mount(
      <AdminModerationQueue
        api={fakeApi({ queue: async () => ({ items: [], nextCursor: null }) })}
      />,
    )
    expect(text()).toContain(defaultModerationLabels.queue.empty)
  })
})

describe('AdminModerationTargets', () => {
  it('asks the server for the chosen status', async () => {
    const api = fakeApi()
    await mount(<AdminModerationTargets api={api} />)
    expect(api.targets).toHaveBeenLastCalledWith({ limit: 50 })
    const select = document.querySelector('select')!
    act(() => {
      select.value = 'HIDDEN'
      select.dispatchEvent(new Event('change', { bubbles: true }))
    })
    await settle()
    expect(api.targets).toHaveBeenLastCalledWith({ status: 'HIDDEN', limit: 50 })
  })

  it('hides an open target and unhides a hidden one', async () => {
    const targets = vi.fn().mockResolvedValue({
      items: [target(), target({ id: 'p2', status: 'HIDDEN', hiddenBy: 'AUTO' })],
      nextCursor: null,
    })
    const api = fakeApi({ targets })
    await mount(<AdminModerationTargets api={api} />)
    await press(/^Hide: post p1/)
    expect(api.hide).toHaveBeenCalledWith({ kind: 'post', id: 'p1' })
    await press(/^Unhide: post p2/)
    expect(api.unhide).toHaveBeenCalledWith({ kind: 'post', id: 'p2' })
  })

  it('blocks unhide for a target that cannot be restored and says why', async () => {
    const targets = async () => ({
      items: [target({ status: 'HIDDEN', hiddenBy: 'AUTO', restorable: false })],
      nextCursor: null,
    })
    const api = fakeApi({ targets })
    await mount(<AdminModerationTargets api={api} />)
    const unhide = button(/^Unhide/) as HTMLButtonElement
    expect(unhide.disabled).toBe(false)
    expect(unhide.getAttribute('aria-disabled')).toBe('true')
    const reason = document.getElementById(unhide.getAttribute('aria-describedby')!)
    expect(reason?.textContent).toBe(defaultModerationLabels.targets.notRestorable)
    act(() => unhide.click())
    await settle()
    expect(api.unhide).not.toHaveBeenCalled()
  })

  it('shows the not-restorable message when the server answers 409, and reloads the list', async () => {
    const targets = vi.fn(async () => ({
      items: [target({ status: 'HIDDEN', hiddenBy: 'OPERATOR' })],
      nextCursor: null,
    }))
    const api = fakeApi({ targets, unhide: vi.fn().mockRejectedValue(conflict()) })
    await mount(<AdminModerationTargets api={api} />)
    await press(/^Unhide/)
    expect(text()).toContain(defaultModerationLabels.errors.notRestorable)
    expect(targets.mock.calls.length).toBeGreaterThanOrEqual(2)
  })

  it('keeps the rows already read when Load more fails', async () => {
    const targets = vi
      .fn()
      .mockResolvedValueOnce({ items: [target()], nextCursor: 'c1' })
      .mockRejectedValue(new Error('boom'))
    await mount(<AdminModerationTargets api={fakeApi({ targets })} />)
    await press('Load more')
    expect(text()).toContain('p1')
    expect(text()).toContain(defaultModerationLabels.loadMoreFailed)
  })

  it('hides every action button without moderation.manage', async () => {
    await mount(<AdminModerationTargets api={fakeApi()} can={() => false} />)
    expect(text()).toContain('p1')
    expect(button(/^Hide/)).toBeUndefined()
  })
})

describe('moderationErrorMessage', () => {
  const t = defaultModerationLabels
  const error = failure
  it('names the 409, the missing report and the missing permission, and falls back to a generic line', () => {
    expect(moderationErrorMessage(conflict(), t)).toBe(t.errors.notRestorable)
    expect(moderationErrorMessage(error('COMMON.NOT_FOUND', 404), t)).toBe(t.errors.alreadyHandled)
    expect(moderationErrorMessage(error('AUTH.FORBIDDEN', 403), t)).toBe(t.errors.forbidden)
    expect(moderationErrorMessage(new Error('boom'), t)).toBe(t.errors.generic)
  })
})
