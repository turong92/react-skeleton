// @vitest-environment jsdom
import { ApiRequestError } from '@skeleton/api-client'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { AdminAccount } from '../account/types'
import { koAuthLabels } from '../screens/labels.ko'
import { AdminAccounts, type AdminAccountsProps } from './AdminAccounts'
import type { AdminAccountsApi } from './adminApi'
;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
// jsdom 에는 <dialog> 의 showModal · close 가 없다 - open 속성만 맞춘다
HTMLDialogElement.prototype.showModal = function () {
  this.setAttribute('open', '')
}
HTMLDialogElement.prototype.close = function () {
  this.removeAttribute('open')
}
Element.prototype.scrollIntoView = function () {}

const account = (over: Partial<AdminAccount> = {}): AdminAccount => ({
  id: 'acc_1',
  email: 'ann@example.com',
  status: 'ACTIVE',
  roles: ['USER'],
  displayName: null,
  createdAt: '2026-01-01T00:00:00Z',
  lastLoginAt: null,
  suspendedReason: null,
  purgeAfter: null,
  ...over,
})
const page = {
  values: [account()],
  pagination: {
    page: 0,
    size: 20,
    totalElements: 1,
    totalPages: 1,
    hasNext: false,
    hasPrevious: false,
  },
  meta: {},
}
const failure = (code: string, status: number) =>
  new ApiRequestError(
    { code, status, title: 'x', timestamp: '2026-12-03T00:00:00Z' },
    't',
    's',
    'p',
  )

function fakeApi(over: Partial<AdminAccountsApi> = {}): AdminAccountsApi {
  return {
    list: vi.fn(async () => page as never),
    get: vi.fn(),
    suspend: vi.fn(),
    unsuspend: vi.fn(),
    restore: vi.fn(),
    grantRole: vi.fn(),
    revokeRole: vi.fn(),
    resetMfa: vi.fn(),
    assignableRoles: vi.fn(),
    create: vi.fn(async () => account({ id: 'acc_new', email: 'new@example.com' })),
    ...over,
  } as AdminAccountsApi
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
async function mount(props: Partial<AdminAccountsProps> & { api: AdminAccountsApi }) {
  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
  act(() => root!.render(<AdminAccounts assignableRoles={[]} labels={koAuthLabels} {...props} />))
  await settle()
}
const button = (name: string) =>
  [...document.querySelectorAll('button')].find(
    (b) => (b.getAttribute('aria-label') ?? b.textContent ?? '').trim() === name,
  )
const press = async (name: string) => {
  const target = button(name)
  expect(target, `button ${name}`).toBeDefined()
  act(() => target!.click())
  await settle()
}
const typeInto = async (label: RegExp, value: string) => {
  const input = [...document.querySelectorAll('input')].find((i) =>
    label.test(i.labels?.[0]?.textContent ?? ''),
  )
  expect(input, `input ${String(label)}`).toBeDefined()
  const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!
  act(() => {
    set.call(input, value)
    input!.dispatchEvent(new Event('input', { bubbles: true }))
  })
}
const fill = async () => {
  await press(koAuthLabels.adminCreateOpen)
  await typeInto(/이메일/, 'new@example.com')
  await typeInto(/비밀번호/, 'pw-1234567')
}
const text = () => document.body.textContent ?? ''

describe('AdminAccounts: 계정 만들기', () => {
  it('hides the create button unless allowCreate is on (skeleton default unchanged)', async () => {
    await mount({ api: fakeApi() })
    expect(button(koAuthLabels.adminCreateOpen)).toBeUndefined()
  })

  it('hides the create button when allowCreate is on but can("account.create") says no', async () => {
    await mount({ api: fakeApi(), allowCreate: true, can: (key) => key !== 'account.create' })
    expect(button(koAuthLabels.adminCreateOpen)).toBeUndefined()
  })

  it('creates, reloads the list and reports the created account to onCreated', async () => {
    const api = fakeApi()
    const onCreated = vi.fn()
    await mount({ api, allowCreate: true, onCreated })
    expect(api.list).toHaveBeenCalledTimes(1)
    await fill()
    await press(koAuthLabels.adminCreateSubmit)
    expect(api.create).toHaveBeenCalledWith({ email: 'new@example.com', password: 'pw-1234567' })
    expect(onCreated).toHaveBeenCalledWith(expect.objectContaining({ id: 'acc_new' }))
    expect(api.list).toHaveBeenCalledTimes(2)
    expect(document.querySelector('dialog[open]')).toBeNull()
  })

  it('409 keeps the dialog open and says the address is taken', async () => {
    const api = fakeApi({
      create: vi.fn(async () => {
        throw failure('ACCOUNT.EMAIL_TAKEN', 409)
      }),
    })
    const onCreated = vi.fn()
    await mount({ api, allowCreate: true, onCreated })
    await fill()
    await press(koAuthLabels.adminCreateSubmit)
    expect(document.querySelector('dialog[open]')).not.toBeNull()
    expect(text()).toContain(koAuthLabels.adminCreateTaken)
    expect(onCreated).not.toHaveBeenCalled()
  })

  it('400 keeps the dialog open and says to check the password', async () => {
    const api = fakeApi({
      create: vi.fn(async () => {
        throw failure('COMMON.VALIDATION_FAILED', 400)
      }),
    })
    await mount({ api, allowCreate: true })
    await fill()
    await press(koAuthLabels.adminCreateSubmit)
    expect(document.querySelector('dialog[open]')).not.toBeNull()
    expect(text()).toContain(koAuthLabels.adminCreateInvalid)
  })

  it('400 password policy lists which rules were broken', async () => {
    const api = fakeApi({
      create: vi.fn(async () => {
        throw new ApiRequestError(
          {
            code: 'ACCOUNT.PASSWORD_POLICY',
            status: 400,
            title: 'x',
            timestamp: '2026-12-03T00:00:00Z',
            data: { violations: ['TOO_SHORT', 'NEEDS_DIGIT'] },
          },
          't',
          's',
          'p',
        )
      }),
    })
    await mount({ api, allowCreate: true })
    await fill()
    await press(koAuthLabels.adminCreateSubmit)
    expect(text()).toContain(koAuthLabels.passwordRule.TOO_SHORT)
    expect(text()).toContain(koAuthLabels.passwordRule.NEEDS_DIGIT)
  })

  it('403 says the operator may not create accounts', async () => {
    const api = fakeApi({
      create: vi.fn(async () => {
        throw failure('COMMON.FORBIDDEN', 403)
      }),
    })
    await mount({ api, allowCreate: true })
    await fill()
    await press(koAuthLabels.adminCreateSubmit)
    expect(text()).toContain(koAuthLabels.adminCreateForbidden)
  })

  it('the submit button is not disabled when empty - pressing it names what is missing', async () => {
    const api = fakeApi()
    await mount({ api, allowCreate: true })
    await press(koAuthLabels.adminCreateOpen)
    expect(button(koAuthLabels.adminCreateSubmit)!.hasAttribute('disabled')).toBe(false)
    await press(koAuthLabels.adminCreateSubmit)
    expect(api.create).not.toHaveBeenCalled()
    expect(text()).toContain(koAuthLabels.problemEmailMissing)
    expect(text()).toContain(koAuthLabels.problemPasswordMissing)
  })

  it('when onCreated fails the account is already made: list reloads, a separate notice shows, retry calls only onCreated', async () => {
    const api = fakeApi()
    const onCreated = vi
      .fn()
      .mockRejectedValueOnce(failure('COMMON.FORBIDDEN', 403))
      .mockResolvedValueOnce(undefined)
    await mount({ api, allowCreate: true, onCreated })
    await fill()
    await press(koAuthLabels.adminCreateSubmit)
    expect(api.create).toHaveBeenCalledTimes(1)
    expect(api.list).toHaveBeenCalledTimes(2) // 만들어진 계정이 곧바로 목록에
    expect(document.querySelector('dialog[open]')).not.toBeNull()
    expect(text()).toContain(koAuthLabels.adminCreateFollowUpFailed)
    expect(text()).not.toContain(koAuthLabels.adminCreateForbidden) // 뒷일의 403 을 「만들 권한 없음」으로 말하지 않는다
    expect(document.querySelector('dialog[open] input')).toBeNull() // 입력칸 · 비밀번호가 남지 않는다
    await press(koAuthLabels.adminCreateRetry)
    expect(api.create).toHaveBeenCalledTimes(1) // 다시 만들지 않는다
    expect(onCreated).toHaveBeenCalledTimes(2)
    expect(document.querySelector('dialog[open]')).toBeNull()
  })
})
