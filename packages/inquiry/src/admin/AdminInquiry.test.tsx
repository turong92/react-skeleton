// @vitest-environment jsdom
import { ApiRequestError, ErrorCodes } from '@skeleton/api-client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, type ReactNode } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { InquiryAdminApi } from './adminApi'
import { AdminInquiries } from './AdminInquiries'
import { AdminInquiryDetail } from './AdminInquiryDetail'
import { inquiryAdminErrorMessage } from './errors'
import { defaultInquiryAdminLabels as L } from './labels.en'
import type { AdminInquiry } from './types'
;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
// jsdom 에는 <dialog> 의 showModal · close 가 없다 - open 속성만 맞춘다
HTMLDialogElement.prototype.showModal = function () {
  this.setAttribute('open', '')
}
HTMLDialogElement.prototype.close = function () {
  this.removeAttribute('open')
}

const row = (over: Partial<AdminInquiry> = {}): AdminInquiry => ({
  id: 7,
  kind: 'BUG',
  body: 'The save button does nothing on my phone.',
  replyEmailMasked: 'ha***@example.com',
  signedIn: false,
  context: 'screen:help',
  lang: 'en',
  status: 'NEW',
  createdAt: '2026-12-03T01:00:00Z',
  handledAt: null,
  reply: null,
  ...over,
})

const failure = (status: number, code = 'X') =>
  new ApiRequestError(
    { code, status, title: 'x', timestamp: '2026-12-03T00:00:00Z' },
    't',
    's',
    'p',
  )

function fakeApi(over: Partial<InquiryAdminApi> = {}): InquiryAdminApi {
  return {
    basePath: '/apps/a/api/v1/admin/inquiries',
    list: vi.fn(async () => ({ items: [row()], total: 1, page: 0, size: 20 })),
    get: vi.fn(async () => row()),
    reply: vi.fn(async (_id, body) =>
      row({ status: 'DONE', reply: { body, at: '2026-12-03T02:00:00Z' } }),
    ),
    setStatus: vi.fn(async (_id, status) => row({ status })),
    revealReplyEmail: vi.fn(async () => 'hana@example.com'),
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
let client: QueryClient
async function mount(node: ReactNode) {
  client = new QueryClient({ defaultOptions: { queries: { retry: false, retryDelay: 0 } } })
  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
  act(() => root!.render(<QueryClientProvider client={client}>{node}</QueryClientProvider>))
  await settle()
}
/** 같은 뿌리에 다시 그린다 - prop(id)만 바뀌는 경우 */
async function rerender(node: ReactNode) {
  act(() => root!.render(<QueryClientProvider client={client}>{node}</QueryClientProvider>))
  await settle()
}
const text = () => document.body.textContent ?? ''
const button = (name: string) =>
  [...document.querySelectorAll('button')].find(
    (b) => b.textContent === name || b.getAttribute('aria-label') === name,
  )
/** 열린 확인 창 안의 단추 */
const dialogButton = (name: string) =>
  [...document.querySelectorAll('dialog[open] button')].find((b) => b.textContent === name)
const click = async (el: Element | null | undefined) => {
  expect(el).toBeTruthy()
  act(() => (el as HTMLElement).click())
  await settle()
}
const type = async (el: HTMLTextAreaElement | HTMLSelectElement, value: string) => {
  const proto = el instanceof HTMLSelectElement ? HTMLSelectElement : HTMLTextAreaElement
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

describe('AdminInquiries 목록', () => {
  it('처리 전 문의를 기본으로 읽어 줄마다 가린 이메일과 열기 단추를 보인다', async () => {
    const api = fakeApi()
    const onOpen = vi.fn()
    await mount(<AdminInquiries api={api} onOpen={onOpen} />)
    expect(api.list).toHaveBeenCalledWith({ status: 'NEW', page: 0, size: 20 })
    expect(text()).toContain('The save button does nothing')
    expect(text()).toContain('ha***@example.com')
    expect(text()).not.toContain('hana@example.com')
    await click(button(L.list.openTitle(7)))
    expect(onOpen).toHaveBeenCalledWith(7)
  })

  it('상태를 바꿔 고르면 그 상태로 첫 쪽부터 다시 읽는다(전체는 상태 없이)', async () => {
    const api = fakeApi()
    await mount(<AdminInquiries api={api} onOpen={() => {}} />)
    await type(field<HTMLSelectElement>(L.list.filter), 'DONE')
    expect(api.list).toHaveBeenLastCalledWith({ status: 'DONE', page: 0, size: 20 })
    await type(field<HTMLSelectElement>(L.list.filter), '')
    expect(api.list).toHaveBeenLastCalledWith({ page: 0, size: 20 })
  })

  it('쪽 번호를 누르면 그 쪽을 읽고, 쪽 이동을 누르면 0 부터 센 번호로 부른다', async () => {
    const api = fakeApi({
      list: vi.fn(async ({ page }) => ({
        items: [row({ id: 100 + page })],
        total: 45,
        page,
        size: 20,
      })),
    })
    await mount(<AdminInquiries api={api} onOpen={() => {}} />)
    await click(document.querySelector('nav button[aria-label="Next page"]'))
    expect(api.list).toHaveBeenLastCalledWith({ status: 'NEW', page: 1, size: 20 })
    expect(button(L.list.openTitle(101))).toBeTruthy()
  })

  it('빈 목록이면 안내 문장을 보인다', async () => {
    const api = fakeApi({ list: vi.fn(async () => ({ items: [], total: 0, page: 0, size: 20 })) })
    await mount(<AdminInquiries api={api} onOpen={() => {}} />)
    expect(text()).toContain(L.list.empty)
  })

  it('읽기가 실패하면 오류 띠와 다시 시도 단추를 보이고, 누르면 다시 읽는다', async () => {
    const list = vi
      .fn()
      .mockRejectedValueOnce(failure(500))
      .mockRejectedValueOnce(failure(500)) // 조회는 한 번 더 시도한다(retry: 1)
      .mockResolvedValue({ items: [row()], total: 1, page: 0, size: 20 })
    await mount(<AdminInquiries api={fakeApi({ list })} onOpen={() => {}} />)
    expect(text()).toContain(L.loadFailed)
    await click(button(L.retry))
    expect(text()).toContain('The save button does nothing')
  })

  it('서버에서 도구가 꺼져 있으면(404) 다시 시도 없이 그 사실만 말한다', async () => {
    const api = fakeApi({ list: vi.fn(async () => Promise.reject(failure(404))) })
    await mount(<AdminInquiries api={api} onOpen={() => {}} />)
    expect(text()).toContain(L.errors.notEnabled)
    expect(button(L.retry)).toBeUndefined()
  })
})

describe('AdminInquiryDetail 상세', () => {
  it('읽는 중 · 읽기 실패에도 돌아가기 링크가 남는다', async () => {
    const back = <a href="/inquiries">Back</a>
    await mount(
      <AdminInquiryDetail api={fakeApi({ get: () => new Promise(() => {}) })} id={7} back={back} />,
    )
    expect(document.querySelector('a[href="/inquiries"]')).toBeTruthy()
    act(() => root?.unmount())
    host?.remove()
    const get = vi.fn(async () => Promise.reject(failure(500)))
    await mount(<AdminInquiryDetail api={fakeApi({ get })} id={7} back={back} />)
    expect(text()).toContain(L.loadFailed)
    expect(document.querySelector('a[href="/inquiries"]')).toBeTruthy()
  })

  it('본문과 가린 이메일을 보이고, 「보기」 를 누르면 열람을 요청해 원문을 연다', async () => {
    const api = fakeApi()
    await mount(<AdminInquiryDetail api={api} id={7} />)
    expect(text()).toContain('The save button does nothing')
    expect(text()).toContain('ha***@example.com')
    expect(api.revealReplyEmail).not.toHaveBeenCalled()
    await click(button(L.detail.revealEmail))
    expect(api.revealReplyEmail).toHaveBeenCalledWith(7)
    expect(text()).toContain('hana@example.com')
    expect(button(L.detail.revealEmail)).toBeUndefined()
  })

  it('열람 요청이 실패하면 원문 대신 안내를 보이고 가린 값은 그대로다', async () => {
    const api = fakeApi({ revealReplyEmail: vi.fn(async () => Promise.reject(failure(403))) })
    await mount(<AdminInquiryDetail api={api} id={7} />)
    await click(button(L.detail.revealEmail))
    expect(text()).toContain(L.errors.forbidden)
    expect(text()).toContain('ha***@example.com')
  })

  it('이메일이 없는 문의에는 보기 단추 없이 없다고 말한다', async () => {
    const api = fakeApi({ get: vi.fn(async () => row({ replyEmailMasked: null })) })
    await mount(<AdminInquiryDetail api={api} id={7} />)
    expect(button(L.detail.revealEmail)).toBeUndefined()
    expect(text()).toContain(L.detail.noEmail)
  })

  it('답장을 쓰면 본문을 그대로 보내고, 보낸 답이 상세에 나타난다', async () => {
    let current = row()
    const api = fakeApi({
      get: vi.fn(async () => current),
      reply: vi.fn(async (_id, body) => {
        current = row({ status: 'DONE', reply: { body, at: '2026-12-03T02:00:00Z' } })
        return current
      }),
    })
    await mount(<AdminInquiryDetail api={api} id={7} />)
    expect((button(L.detail.reply.send) as HTMLButtonElement).disabled).toBe(true)
    await type(field<HTMLTextAreaElement>(L.detail.reply.label), 'Fixed in 1.2, please update.')
    await click(button(L.detail.reply.send))
    // 되돌릴 수 없으니 한 번 더 묻는다 - 확인 전에는 보내지 않는다
    expect(api.reply).not.toHaveBeenCalled()
    expect(dialogButton(L.detail.reply.confirm.cancel)).toBeTruthy()
    await click(dialogButton(L.detail.reply.confirm.cancel))
    expect(api.reply).not.toHaveBeenCalled()
    await click(button(L.detail.reply.send))
    await click(dialogButton(L.detail.reply.confirm.confirm))
    expect(api.reply).toHaveBeenCalledWith(7, 'Fixed in 1.2, please update.')
    expect(text()).toContain('Fixed in 1.2, please update.')
    expect(button(L.detail.reply.send)).toBeUndefined()
  })

  it('id 가 바뀌면 열어 본 원문과 쓰던 답장을 비운다', async () => {
    const api = fakeApi({ get: vi.fn(async (id: number) => row({ id })) })
    await mount(<AdminInquiryDetail api={api} id={7} />)
    await click(button(L.detail.revealEmail))
    await type(field<HTMLTextAreaElement>(L.detail.reply.label), 'draft for seven')
    expect(text()).toContain('hana@example.com')
    await rerender(<AdminInquiryDetail api={api} id={8} />)
    expect(text()).not.toContain('hana@example.com')
    expect(button(L.detail.revealEmail)).toBeTruthy()
    expect(field<HTMLTextAreaElement>(L.detail.reply.label).value).toBe('')
  })

  it('원문 보기 권한이 없으면 「보기」 단추가 없다', async () => {
    await mount(
      <AdminInquiryDetail api={fakeApi()} id={7} can={(key) => key !== 'inquiry.reveal'} />,
    )
    expect(button(L.detail.revealEmail)).toBeUndefined()
    expect(text()).toContain('ha***@example.com')
  })

  it('모든 dd 는 앞에 dt 가 있다', async () => {
    await mount(<AdminInquiryDetail api={fakeApi()} id={7} />)
    const dds = [...document.querySelectorAll('dd')]
    expect(dds.length).toBeGreaterThan(0)
    for (const dd of dds) expect(dd.previousElementSibling?.tagName).toBe('DT')
  })

  it('이미 답이 달린 문의(409)면 안내하고 상세를 다시 읽는다', async () => {
    const reply = vi.fn(async () =>
      Promise.reject(failure(409, ErrorCodes.INQUIRY_ALREADY_REPLIED)),
    )
    const api = fakeApi({ reply })
    await mount(<AdminInquiryDetail api={api} id={7} />)
    await type(field<HTMLTextAreaElement>(L.detail.reply.label), 'Thanks for the report.')
    const before = vi.mocked(api.get).mock.calls.length
    await click(button(L.detail.reply.send))
    await click(dialogButton(L.detail.reply.confirm.confirm))
    expect(text()).toContain(L.errors.alreadyReplied)
    expect(vi.mocked(api.get).mock.calls.length).toBeGreaterThan(before)
  })

  it('처리 표시를 누르면 반대 상태로 바꾼다', async () => {
    const api = fakeApi()
    await mount(<AdminInquiryDetail api={api} id={7} />)
    await click(button(L.detail.markDone))
    expect(api.setStatus).toHaveBeenCalledWith(7, 'DONE')
  })

  it('처리 권한이 없으면 답장 칸과 처리 단추를 숨긴다', async () => {
    await mount(<AdminInquiryDetail api={fakeApi()} id={7} can={(key) => key === 'inquiry.read'} />)
    expect(button(L.detail.reply.send)).toBeUndefined()
    expect(button(L.detail.markDone)).toBeUndefined()
    expect(text()).toContain('The save button does nothing')
  })

  it('없는 문의(404)는 찾을 수 없다고 말한다', async () => {
    const api = fakeApi({
      get: vi.fn(async () => Promise.reject(failure(404, ErrorCodes.INQUIRY_NOT_FOUND))),
    })
    await mount(<AdminInquiryDetail api={api} id={7} />)
    expect(text()).toContain(L.errors.notFound)
  })
})

describe('inquiryAdminErrorMessage', () => {
  it('서버 코드와 상태에 따라 한 문장을 고른다', () => {
    expect(inquiryAdminErrorMessage(failure(409, ErrorCodes.INQUIRY_ALREADY_REPLIED), L)).toBe(
      L.errors.alreadyReplied,
    )
    expect(inquiryAdminErrorMessage(failure(400, ErrorCodes.INQUIRY_INVALID), L)).toBe(
      L.errors.invalid,
    )
    expect(inquiryAdminErrorMessage(failure(403), L)).toBe(L.errors.forbidden)
    expect(inquiryAdminErrorMessage(new Error('x'), L)).toBe(L.errors.generic)
  })
})
