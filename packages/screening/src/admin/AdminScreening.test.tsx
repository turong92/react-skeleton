// @vitest-environment jsdom
import { ApiRequestError, ErrorCodes } from '@skeleton/api-client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, type ReactNode } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { ScreeningAdminApi } from '../screeningApi'
import type { ScreeningRejection, ScreeningStat, ScreeningTerm } from '../types'
import { AdminScreeningRejections } from './AdminScreeningRejections'
import { AdminScreeningStats } from './AdminScreeningStats'
import { AdminScreeningTerms } from './AdminScreeningTerms'
import { screeningErrorMessage } from './errors'
import { defaultScreeningLabels } from './labels.en'
;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const term = (over: Partial<ScreeningTerm> = {}): ScreeningTerm => ({
  kind: 'profanity',
  term: 'Bad Word',
  normalized: 'badword',
  ...over,
})
const stat = (over: Partial<ScreeningStat> = {}): ScreeningStat => ({
  day: '2026-12-03',
  kind: 'profanity',
  term: 'badword',
  count: 4,
  ...over,
})
const rejection = (over: Partial<ScreeningRejection> = {}): ScreeningRejection => ({
  id: 9,
  ref: 'post:77',
  terms: 'badword,worse',
  createdAt: '2026-12-03T00:00:00Z',
  ...over,
})

function fakeApi(over: Partial<ScreeningAdminApi> = {}): ScreeningAdminApi {
  return {
    basePath: '/apps/story/admin/screening',
    terms: vi.fn(async () => [
      term(),
      term({ kind: 'spam', term: 'Casino', normalized: 'casino' }),
    ]),
    addTerm: vi.fn(async (ref) => term(ref)),
    removeTerm: vi.fn(async () => undefined),
    stats: vi.fn(async () => [stat()]),
    rejections: vi.fn(async () => ({ items: [rejection()], nextCursor: null })),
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
const type = async (label: string, value: string) => {
  const input = [...document.querySelectorAll('input')].find(
    (i) => i.labels?.[0]?.textContent === label,
  )!
  expect(input, `input ${label}`).toBeDefined()
  act(() => {
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!
    setter.call(input, value)
    input.dispatchEvent(new Event('input', { bubbles: true }))
  })
  await settle()
}
const text = () => document.body.textContent ?? ''

describe('AdminScreeningTerms', () => {
  it('lists kind, original and normalized form of every term', async () => {
    await mount(<AdminScreeningTerms api={fakeApi()} />)
    expect(text()).toContain('profanity')
    expect(text()).toContain('Bad Word')
    expect(text()).toContain('badword')
    expect(text()).toContain('Casino')
  })

  it('adds a term with the typed kind and term, then reads the list again', async () => {
    const api = fakeApi()
    await mount(<AdminScreeningTerms api={api} />)
    await type('Kind', 'profanity')
    await type('Term', 'new one')
    await press('Add')
    expect(api.addTerm).toHaveBeenCalledWith({ kind: 'profanity', term: 'new one' })
    expect(vi.mocked(api.terms).mock.calls.length).toBeGreaterThanOrEqual(2)
  })

  it('does not block Add when a field is empty: it stays pressable, says why and sends nothing', async () => {
    const api = fakeApi()
    await mount(<AdminScreeningTerms api={api} />)
    expect((button('Add') as HTMLButtonElement).disabled).toBe(false)
    await press('Add')
    expect(api.addTerm).not.toHaveBeenCalled()
    expect(text()).toContain(defaultScreeningLabels.terms.emptyInput)
  })

  it('removes the row it was pressed on', async () => {
    const api = fakeApi()
    await mount(<AdminScreeningTerms api={api} />)
    await press(/^Remove: profanity Bad Word/)
    expect(api.removeTerm).toHaveBeenCalledWith({ kind: 'profanity', term: 'Bad Word' })
  })

  it('explains a 400 on add (length outside the limits) and keeps what was typed', async () => {
    const api = fakeApi({
      addTerm: vi.fn().mockRejectedValue(failure(ErrorCodes.COMMON_VALIDATION_FAILED, 400)),
    })
    await mount(<AdminScreeningTerms api={api} />)
    await type('Kind', 'profanity')
    await type('Term', 'x')
    await press('Add')
    expect(text()).toContain(defaultScreeningLabels.errors.invalidTerm)
    const term = [...document.querySelectorAll('input')].find(
      (i) => i.labels?.[0]?.textContent === 'Term',
    )!
    expect(term.value).toBe('x')
  })

  it('hides the add form and the remove buttons without screening.manage', async () => {
    const asked: string[] = []
    await mount(
      <AdminScreeningTerms
        api={fakeApi()}
        can={(key) => {
          asked.push(key)
          return false
        }}
      />,
    )
    expect(text()).toContain('Bad Word')
    expect(button('Add')).toBeUndefined()
    expect(button(/^Remove/)).toBeUndefined()
    expect(asked).toContain('screening.manage')
  })
})

describe('AdminScreeningStats', () => {
  it('shows a row per day, kind and term and asks for the chosen number of days', async () => {
    const api = fakeApi()
    await mount(<AdminScreeningStats api={api} />)
    expect(api.stats).toHaveBeenLastCalledWith({ days: 7 })
    expect(text()).toContain('2026-12-03')
    expect(text()).toContain('badword')
    const select = document.querySelector('select')!
    act(() => {
      select.value = '30'
      select.dispatchEvent(new Event('change', { bubbles: true }))
    })
    await settle()
    expect(api.stats).toHaveBeenLastCalledWith({ days: 30 })
  })
})

describe('AdminScreeningRejections', () => {
  it('keeps the rows already read when Load more fails', async () => {
    const rejections = vi
      .fn()
      .mockResolvedValueOnce({ items: [rejection()], nextCursor: 'c1' })
      .mockRejectedValue(new Error('boom'))
    await mount(<AdminScreeningRejections api={fakeApi({ rejections })} />)
    await press('Load more')
    expect(text()).toContain('post:77')
    expect(text()).toContain(defaultScreeningLabels.loadMoreFailed)
  })

  it('lists rejections and opens the next page with the cursor the server gave', async () => {
    const rejections = vi
      .fn()
      .mockResolvedValueOnce({ items: [rejection()], nextCursor: 'c1' })
      .mockResolvedValueOnce({ items: [rejection({ id: 8, ref: 'post:78' })], nextCursor: null })
    await mount(<AdminScreeningRejections api={fakeApi({ rejections })} />)
    expect(rejections).toHaveBeenLastCalledWith({ limit: 50 })
    expect(text()).toContain('post:77')
    await press('Load more')
    expect(rejections).toHaveBeenLastCalledWith({ cursor: 'c1', limit: 50 })
    expect(text()).toContain('post:78')
    expect(button('Load more')).toBeUndefined()
  })
})

describe('screeningErrorMessage', () => {
  const t = defaultScreeningLabels
  it('names the 400, the missing term and the missing permission, and falls back to a generic line', () => {
    expect(screeningErrorMessage(failure('COMMON.VALIDATION_FAILED', 400), t)).toBe(
      t.errors.invalidTerm,
    )
    expect(screeningErrorMessage(failure('COMMON.NOT_FOUND', 404), t)).toBe(t.errors.alreadyGone)
    expect(screeningErrorMessage(failure('AUTH.FORBIDDEN', 403), t)).toBe(t.errors.forbidden)
    expect(screeningErrorMessage(new Error('boom'), t)).toBe(t.errors.generic)
  })
})
