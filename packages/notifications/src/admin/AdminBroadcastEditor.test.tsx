import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import { AdminBroadcastEditor, type AdminBroadcastEditorProps } from './AdminBroadcastEditor'
import { broadcastKeys } from './hooks'
import { mergeBroadcastLabels } from './adminErrors'

const labels = mergeBroadcastLabels()

function render(props: Partial<AdminBroadcastEditorProps> = {}) {
  const client = new QueryClient()
  client.setQueryData(broadcastKeys.options(), {
    types: [{ type: 'notice', advertising: true, push: true }],
    channels: ['push'],
    audiences: [{ kind: 'all', param: 'NONE' }],
  })
  const api = {
    options: vi.fn(),
    audienceCount: vi.fn(),
    get: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
    sendTest: vi.fn(),
    send: vi.fn(),
    unschedule: vi.fn(),
    cancel: vi.fn(),
    resume: vi.fn(),
  } as unknown as AdminBroadcastEditorProps['api']
  return renderToStaticMarkup(
    <QueryClientProvider client={client}>
      <AdminBroadcastEditor api={api} onSent={() => {}} onCancel={() => {}} {...props} />
    </QueryClientProvider>,
  )
}

describe('AdminBroadcastEditor 테스트 단추', () => {
  it('기본값에서는 「나에게 테스트」 단추가 있다', () => {
    const html = render()
    expect(html).toContain(labels.editor.test)
    expect(html).toContain(labels.editor.testAdvertising)
  })

  it('allowTest 를 끄면 「나에게 테스트」 단추와 그 안내가 없다', () => {
    const html = render({ allowTest: false })
    expect(html).not.toContain(labels.editor.test)
    expect(html).not.toContain(labels.editor.testAdvertising)
  })
})
