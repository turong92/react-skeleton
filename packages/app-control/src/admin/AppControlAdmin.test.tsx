// @vitest-environment jsdom
import { ApiRequestError } from '@skeleton/api-client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, type ReactNode } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AppControlAdmin } from './AppControlAdmin'
import type { AdminAppControlState, AppControlAdminApi } from './appControlAdminApi'
;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const at = '2026-12-03T09:00:00Z'
const state = (): AdminAppControlState => ({
  flags: [
    {
      key: 'new-ui',
      enabled: false,
      clientVisible: true,
      description: 'Redesign',
      updatedBy: 'ops',
      updatedAt: at,
    },
    {
      key: 'kill-x',
      enabled: true,
      clientVisible: false,
      description: null,
      updatedBy: 'ops',
      updatedAt: at,
    },
  ],
  maintenance: { enabled: false, message: null, endsAt: null, updatedBy: null, updatedAt: null },
  platforms: [
    {
      platform: 'ios',
      minVersion: '1.2',
      recommendedVersion: null,
      storeUrl: null,
      updatedBy: 'ops',
      updatedAt: at,
    },
  ],
})

function fakeApi(over: Partial<AppControlAdminApi> = {}): AppControlAdminApi {
  const s = state()
  return {
    basePath: '/apps/a/api/v1/admin/app-control',
    state: vi.fn(async () => s),
    setFlag: vi.fn(async (key, input) => ({ ...s.flags[0]!, key, ...input })),
    setMaintenance: vi.fn(async (input) => ({ ...s.maintenance, ...input })),
    setPlatform: vi.fn(async (platform, input) => ({ ...s.platforms[0]!, platform, ...input })),
    ...over,
  }
}

const failure = (status: number) =>
  new ApiRequestError({ code: 'X', status, title: 'x', timestamp: at }, 't', 's', 'p')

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
const form = (name: string) =>
  document.querySelector<HTMLFormElement>(`form[aria-label="${name}"]`)!
const input = (scope: ParentNode, label: string) => {
  const l = [...scope.querySelectorAll('label')].find((x) => x.textContent?.startsWith(label))
  expect(l, `label ${label}`).toBeDefined()
  return document.getElementById(l!.htmlFor) as HTMLInputElement
}
const typeInto = async (el: HTMLInputElement, value: string) => {
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!
  act(() => {
    setter.call(el, value)
    el.dispatchEvent(new Event('input', { bubbles: true }))
  })
  await settle()
}
const click = async (el: HTMLElement | null | undefined) => {
  expect(el).toBeTruthy()
  act(() => el!.click())
  await settle()
}
const toggle = (name: string) =>
  [...document.querySelectorAll<HTMLInputElement>('input[role="switch"]')].find(
    (i) => document.getElementById(i.getAttribute('aria-labelledby')!)?.textContent === name,
  )!
const save = (scope: ParentNode) => scope.querySelector<HTMLButtonElement>('button[type="submit"]')

describe('AppControlAdmin', () => {
  it('lists flags with their visibility, maintenance state and platform policies', async () => {
    await mount(<AppControlAdmin api={fakeApi()} />)
    expect(text()).toContain('new-ui')
    expect(text()).toContain('Redesign')
    expect(text()).toContain('Visible to clients')
    expect(text()).toContain('Server only')
    expect(input(form('ios'), 'Minimum version').value).toBe('1.2')
  })

  it('flipping a switch puts the whole flag - clientVisible and description are kept', async () => {
    const api = fakeApi()
    await mount(<AppControlAdmin api={api} />)
    await click(toggle('new-ui'))
    expect(api.setFlag).toHaveBeenCalledWith('new-ui', {
      enabled: true,
      clientVisible: true,
      description: 'Redesign',
    })
  })

  it('saves maintenance with the message, an empty end becomes null', async () => {
    const api = fakeApi()
    await mount(<AppControlAdmin api={api} />)
    await click(toggle('Maintenance mode is on'))
    await typeInto(input(form('Maintenance mode'), 'Message'), 'Back soon')
    await click(save(form('Maintenance mode')))
    expect(api.setMaintenance).toHaveBeenCalledWith({
      enabled: true,
      message: 'Back soon',
      endsAt: null,
    })
  })

  it('saves a platform policy, blank fields become null', async () => {
    const api = fakeApi()
    await mount(<AppControlAdmin api={api} />)
    await typeInto(input(form('ios'), 'Minimum version'), '1.10')
    await click(save(form('ios')))
    expect(api.setPlatform).toHaveBeenCalledWith('ios', {
      minVersion: '1.10',
      recommendedVersion: null,
      storeUrl: null,
    })
  })

  it('adds a new switch (off) and a new platform', async () => {
    const api = fakeApi()
    await mount(<AppControlAdmin api={api} />)
    const addFlag = form('Add a switch')
    await typeInto(input(addFlag, 'Key'), 'beta')
    await click(save(addFlag))
    expect(api.setFlag).toHaveBeenCalledWith('beta', {
      enabled: false,
      clientVisible: false,
      description: null,
    })
    const addPlatform = form('Add a platform')
    await typeInto(input(addPlatform, 'Platform'), 'android')
    await typeInto(input(addPlatform, 'Minimum version'), '3.0')
    await click(save(addPlatform))
    expect(api.setPlatform).toHaveBeenCalledWith('android', {
      minVersion: '3.0',
      recommendedVersion: null,
      storeUrl: null,
    })
  })

  it('without app-control.write nothing can be changed', async () => {
    const asked: string[] = []
    await mount(
      <AppControlAdmin
        api={fakeApi()}
        can={(key) => {
          asked.push(key)
          return false
        }}
      />,
    )
    expect(text()).toContain('new-ui')
    expect(toggle('new-ui').disabled).toBe(true)
    expect(document.querySelector('button[type="submit"]')).toBeNull()
    expect(asked).toContain('app-control.write')
  })

  it('shows the server answer as a sentence: 403 on save, 404 on read', async () => {
    const api = fakeApi({ setFlag: vi.fn(async () => Promise.reject(failure(403))) })
    await mount(<AppControlAdmin api={api} />)
    await click(toggle('new-ui'))
    expect(text()).toContain('You do not have permission to do this.')
    act(() => root?.unmount())
    host?.remove()
    await mount(
      <AppControlAdmin api={fakeApi({ state: vi.fn(async () => Promise.reject(failure(404))) })} />,
    )
    expect(text()).toContain('This tool is turned off on the server.')
  })
})
