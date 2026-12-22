// @vitest-environment jsdom
import { ApiRequestError, ErrorCodes } from '@skeleton/api-client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, type ReactNode } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { JobAdminApi } from '../jobAdminApi'
import type { AdminJob } from '../types'
import { AdminJobDetail } from './AdminJobDetail'
import { AdminJobs } from './AdminJobs'
import { jobErrorMessage } from './errors'
import { defaultJobQueueLabels as L } from './labels.en'
;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const job = (over: Partial<AdminJob> = {}): AdminJob => ({
  id: 41,
  type: 'mail.send',
  status: 'DEAD',
  attempts: 5,
  maxAttempts: 5,
  nextRunAt: '2026-12-03T01:00:00Z',
  lastError: 'smtp timeout',
  createdAt: '2026-12-03T00:00:00Z',
  updatedAt: '2026-12-03T01:00:00Z',
  lane: null,
  logContext: 'trace=abc',
  ...over,
})

const failure = (status: number, code = 'X') =>
  new ApiRequestError(
    { code, status, title: 'x', timestamp: '2026-12-03T00:00:00Z' },
    't',
    's',
    'p',
  )

function fakeApi(over: Partial<JobAdminApi> = {}): JobAdminApi {
  return {
    basePath: '/apps/a/api/v1/admin/jobs',
    list: vi.fn(async () => ({ items: [job()], total: 1, page: 0, size: 20 })),
    get: vi.fn(async () => job()),
    retry: vi.fn(async () => job({ status: 'PENDING', attempts: 0, lastError: null })),
    ...over,
  }
}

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
const text = () => document.body.textContent ?? ''
const button = (name: string) =>
  [...document.querySelectorAll('button')].find(
    (b) => b.textContent === name || b.getAttribute('aria-label') === name,
  )
const click = async (el: Element | null | undefined) => {
  expect(el).toBeTruthy()
  act(() => (el as HTMLElement).click())
  await settle()
}
const set = async (el: HTMLInputElement | HTMLSelectElement, value: string) => {
  const proto = el instanceof HTMLSelectElement ? HTMLSelectElement : HTMLInputElement
  const setter = Object.getOwnPropertyDescriptor(proto.prototype, 'value')!.set!
  act(() => {
    setter.call(el, value)
    el.dispatchEvent(
      new Event(el instanceof HTMLSelectElement ? 'change' : 'input', { bubbles: true }),
    )
  })
  await settle()
}
const field = <T extends HTMLElement>(label: string) => {
  const l = [...document.querySelectorAll('label')].find((x) => x.textContent?.startsWith(label))
  expect(l, `label ${label}`).toBeDefined()
  return document.getElementById(l!.htmlFor) as T
}

describe('AdminJobs 목록', () => {
  it('멎은(DEAD) 작업을 기본으로 읽어 종류 · 상태 · 시도 횟수를 보이고 열기를 누르면 번호를 돌려준다', async () => {
    const api = fakeApi()
    const onOpen = vi.fn()
    await mount(<AdminJobs api={api} onOpen={onOpen} />)
    expect(api.list).toHaveBeenCalledWith({ status: 'DEAD', page: 0, size: 20 })
    expect(text()).toContain('mail.send')
    expect(text()).toContain('5 / 5')
    await click(button(L.list.openTitle(41)))
    expect(onOpen).toHaveBeenCalledWith(41)
  })

  it('상태와 종류를 거르면 첫 쪽부터 그 조건으로 다시 읽는다', async () => {
    const api = fakeApi()
    await mount(<AdminJobs api={api} onOpen={() => {}} />)
    await set(field<HTMLSelectElement>(L.list.filterStatus), 'PENDING')
    expect(api.list).toHaveBeenLastCalledWith({ status: 'PENDING', page: 0, size: 20 })
    await set(field<HTMLInputElement>(L.list.filterType), ' mail.send ')
    await click(button(L.list.apply))
    expect(api.list).toHaveBeenLastCalledWith({
      status: 'PENDING',
      type: 'mail.send',
      page: 0,
      size: 20,
    })
    await set(field<HTMLSelectElement>(L.list.filterStatus), '')
    expect(api.list).toHaveBeenLastCalledWith({ type: 'mail.send', page: 0, size: 20 })
  })

  it('쪽 이동은 0 부터 센 번호로 다시 읽는다', async () => {
    const api = fakeApi({
      list: vi.fn(async ({ page }) => ({
        items: [job({ id: 100 + page })],
        total: 45,
        page,
        size: 20,
      })),
    })
    await mount(<AdminJobs api={api} onOpen={() => {}} />)
    await click(document.querySelector('nav button[aria-label="Next page"]'))
    expect(api.list).toHaveBeenLastCalledWith({ status: 'DEAD', page: 1, size: 20 })
  })

  it('빈 목록이면 안내 문장을 보인다', async () => {
    const api = fakeApi({ list: vi.fn(async () => ({ items: [], total: 0, page: 0, size: 20 })) })
    await mount(<AdminJobs api={api} onOpen={() => {}} />)
    expect(text()).toContain(L.list.empty)
  })

  it('읽기가 실패하면 오류 띠와 다시 시도를 보이고, 누르면 다시 읽는다', async () => {
    const list = vi
      .fn()
      .mockRejectedValueOnce(failure(500))
      .mockRejectedValueOnce(failure(500)) // 조회는 한 번 더 시도한다(retry: 1)
      .mockResolvedValue({ items: [job()], total: 1, page: 0, size: 20 })
    await mount(<AdminJobs api={fakeApi({ list })} onOpen={() => {}} />)
    expect(text()).toContain(L.loadFailed)
    await click(button(L.retry))
    expect(text()).toContain('mail.send')
  })
})

describe('AdminJobDetail 상세', () => {
  it('읽는 중 · 읽기 실패에도 돌아가기 링크가 남는다', async () => {
    const back = <a href="/jobs">Back to jobs</a>
    await mount(
      <AdminJobDetail api={fakeApi({ get: () => new Promise(() => {}) })} id={41} back={back} />,
    )
    expect(document.querySelector('a[href="/jobs"]')).toBeTruthy()
    act(() => root?.unmount())
    host?.remove()
    const get = vi.fn(async () => Promise.reject(failure(500)))
    await mount(<AdminJobDetail api={fakeApi({ get })} id={41} back={back} />)
    expect(text()).toContain(L.loadFailed)
    expect(document.querySelector('a[href="/jobs"]')).toBeTruthy()
  })

  it('마지막 오류와 시도 횟수를 보이고 DEAD 면 다시 시도 단추가 있다', async () => {
    await mount(<AdminJobDetail api={fakeApi()} id={41} />)
    expect(text()).toContain('smtp timeout')
    expect(text()).toContain('5 / 5')
    expect(button(L.detail.retry)).toBeTruthy()
  })

  it('다시 시도를 누르면 그 번호로 부르고, 바뀐 상태를 다시 읽어 보인다', async () => {
    let current = job()
    const api = fakeApi({
      get: vi.fn(async () => current),
      retry: vi.fn(async () => {
        current = job({ status: 'PENDING', attempts: 0, lastError: null })
        return current
      }),
    })
    await mount(<AdminJobDetail api={api} id={41} />)
    await click(button(L.detail.retry))
    expect(api.retry).toHaveBeenCalledWith(41)
    expect(text()).toContain(L.status.PENDING)
    expect(button(L.detail.retry)).toBeUndefined()
  })

  it('DEAD 가 아니면 다시 시도 단추를 안 보인다', async () => {
    const api = fakeApi({ get: vi.fn(async () => job({ status: 'RUNNING' })) })
    await mount(<AdminJobDetail api={api} id={41} />)
    expect(button(L.detail.retry)).toBeUndefined()
  })

  it('이미 다시 돈 작업(409)이면 안내하고 상세를 다시 읽는다', async () => {
    const retry = vi.fn(async () => Promise.reject(failure(409, ErrorCodes.JOB_NOT_RETRYABLE)))
    const api = fakeApi({ retry })
    await mount(<AdminJobDetail api={api} id={41} />)
    const before = vi.mocked(api.get).mock.calls.length
    await click(button(L.detail.retry))
    expect(text()).toContain(L.errors.notRetryable)
    expect(vi.mocked(api.get).mock.calls.length).toBeGreaterThan(before)
  })

  it('없는 작업(404)은 찾을 수 없다고 말한다', async () => {
    const api = fakeApi({
      get: vi.fn(async () => Promise.reject(failure(404, ErrorCodes.JOB_NOT_FOUND))),
    })
    await mount(<AdminJobDetail api={api} id={41} />)
    expect(text()).toContain(L.errors.notFound)
  })
})

describe('jobErrorMessage', () => {
  it('서버 코드에 따라 한 문장을 고른다', () => {
    expect(jobErrorMessage(failure(409, ErrorCodes.JOB_NOT_RETRYABLE), L)).toBe(
      L.errors.notRetryable,
    )
    expect(jobErrorMessage(failure(404, ErrorCodes.JOB_NOT_FOUND), L)).toBe(L.errors.notFound)
    expect(jobErrorMessage(new Error('x'), L)).toBe(L.errors.generic)
  })
})
