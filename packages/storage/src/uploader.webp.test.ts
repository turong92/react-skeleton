import { describe, expect, it, vi } from 'vitest'
import { UploadAbortedError } from './errors'
import type { StorageApi } from './storageApi'
import { createUploader } from './uploader'
import type { PutRequest, UploadTransport } from './xhrTransport'

const resize = vi.hoisted(() => vi.fn())
vi.mock('./webpResize', () => ({ resizeToWebp: resize }))

const original = () => new File([new Uint8Array(500)], 'cat.png', { type: 'image/png' })
const converted = () => new File([new Uint8Array(50)], 'cat.webp', { type: 'image/webp' })

function setup() {
  const puts: PutRequest[] = []
  const api: StorageApi = {
    presignUpload: vi.fn(async (c) => ({
      key: `uploads/${c.fileName}`,
      method: 'PUT',
      url: 'https://s3.test/single',
      headers: {},
    })),
  }
  const transport: UploadTransport = {
    async put(request) {
      puts.push(request)
      return { status: 200, etag: '"e"' }
    },
  }
  return { api, transport, puts }
}

describe('createUploader — webp 옵션', () => {
  it('옵션이 없으면 변환기를 부르지 않고 원본을 올린다', async () => {
    resize.mockClear()
    const { api, transport, puts } = setup()
    const file = original()
    await createUploader({ api, transport }).upload(file)
    expect(resize).not.toHaveBeenCalled()
    expect(puts[0].body).toBe(file)
  })

  it('변환된 파일이 검증 · presign · PUT 의 기준이 된다', async () => {
    const out = converted()
    resize.mockReset().mockResolvedValue(out)
    const { api, transport, puts } = setup()
    const rules = { allowedContentTypes: ['image/webp'] }
    const result = await createUploader({ api, transport, rules, webp: { quality: 70 } }).upload(
      original(),
    )
    expect(resize).toHaveBeenCalledWith(expect.anything(), { quality: 70 })
    expect(api.presignUpload).toHaveBeenCalledWith({
      fileName: 'cat.webp',
      contentType: 'image/webp',
      sizeBytes: 50,
    })
    expect(puts[0].body).toBe(out)
    expect(result.key).toBe('uploads/cat.webp')
  })

  it('변환이 끝나지 않아도 취소하면 바로 UploadAbortedError', async () => {
    const controller = new AbortController()
    resize.mockReset().mockReturnValue(new Promise(() => {})) // wasm 받기가 멈춘 상황
    const { api, transport, puts } = setup()
    const pending = createUploader({ api, transport, webp: {} }).upload(original(), {
      signal: controller.signal,
    })
    controller.abort()
    await expect(pending).rejects.toBeInstanceOf(UploadAbortedError)
    expect(puts).toHaveLength(0)
  })
})
