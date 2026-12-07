// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AdminBroadcastEditor, type AdminBroadcastEditorProps } from './AdminBroadcastEditor'
import { mergeBroadcastLabels } from './adminErrors'
import { broadcastKeys } from './hooks'
;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const labels = mergeBroadcastLabels()
let root: Root | undefined
let host: HTMLElement | undefined
afterEach(() => {
  act(() => root?.unmount())
  host?.remove()
})

function mount(props: Partial<AdminBroadcastEditorProps> = {}) {
  const client = new QueryClient()
  const options = {
    types: [
      { type: 'news', advertising: false, push: true },
      { type: 'promo', advertising: true, push: true },
      { type: 'quiet', advertising: false, push: false },
    ],
    channels: ['push'],
    audiences: [{ kind: 'all', param: 'NONE' }],
  }
  client.setQueryData(broadcastKeys.options(), options)
  const api = {
    options: vi.fn(async () => options),
    audienceCount: vi.fn(async () => ({ count: 1 })),
    get: vi.fn(),
  } as unknown as AdminBroadcastEditorProps['api']
  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
  act(() =>
    root!.render(
      <QueryClientProvider client={client}>
        <AdminBroadcastEditor
          api={api}
          onSent={() => {}}
          onCancel={() => {}}
          preview={{ appName: '예시앱', optOutText: '수신거부: 설정' }}
          {...props}
        />
      </QueryClientProvider>,
    ),
  )
  return host
}

const setValue = (el: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement, value: string) =>
  act(() => {
    const proto = Object.getPrototypeOf(el) as object
    Object.getOwnPropertyDescriptor(proto, 'value')!.set!.call(el, value)
    el.dispatchEvent(
      new Event(el instanceof HTMLSelectElement ? 'change' : 'input', { bubbles: true }),
    )
  })

const previewOf = (h: HTMLElement) => h.querySelector(`aside[aria-label="${labels.preview.title}"]`)

describe('AdminBroadcastEditor 미리보기', () => {
  it('제목 · 본문을 치면 미리보기가 바로 바뀐다', () => {
    const h = mount()
    expect(previewOf(h)!.textContent).toContain(labels.preview.emptyTitle)
    setValue(h.querySelector('input[maxlength="100"]')!, '새 이야기')
    setValue(h.querySelector('textarea')!, '오늘 밤에 만나요')
    const text = previewOf(h)!.textContent
    expect(text).toContain('새 이야기')
    expect(text).toContain('오늘 밤에 만나요')
    expect(text).not.toContain('수신거부')
  })

  it('광고 종류로 바꾸면 광고 표기와 수신거부 줄이 붙고, 푸시 불가 종류면 폰 알림 카드가 빠진다', () => {
    const h = mount()
    const select = h.querySelector('select')!
    setValue(select, 'promo')
    expect(previewOf(h)!.textContent).toContain('(광고)')
    expect(previewOf(h)!.textContent).toContain('수신거부: 설정')
    expect(previewOf(h)!.textContent).not.toContain(labels.preview.pushHeading)
    act(() => h.querySelector<HTMLInputElement>('input[type="checkbox"]:not([disabled])')!.click())
    expect(previewOf(h)!.textContent).toContain(labels.preview.pushHeading)
    setValue(select, 'quiet')
    expect(previewOf(h)!.textContent).not.toContain(labels.preview.pushHeading)
    expect(previewOf(h)!.textContent).toContain(labels.preview.inboxHeading)
  })

  it('preview 를 안 주면 미리보기가 없다', () => {
    const h = mount({ preview: undefined })
    expect(previewOf(h)).toBeNull()
  })
})
