import { describe, expect, it, vi } from 'vitest'
import { resizeToWebp, type WebpDeps } from './webpResize'

const image = (size: number, name = 'cat.png', type = 'image/png') =>
  new File([new Uint8Array(size)], name, { type })

const fakeData = {} as ImageData

function deps(overrides: Partial<WebpDeps> & { encoded?: number } = {}): WebpDeps {
  return {
    rasterize: vi.fn(async () => ({ data: fakeData, resized: true })),
    encode: vi.fn(async () => new Uint8Array(overrides.encoded ?? 10).buffer),
    ...overrides,
  }
}

describe('resizeToWebp', () => {
  it('인코딩이 끝나면 확장자 .webp · image/webp 인 새 파일을 돌려준다', async () => {
    const d = deps()
    const out = await resizeToWebp(image(1000, 'photo.final.jpg', 'image/jpeg'), {}, d)
    expect(out.name).toBe('photo.final.webp')
    expect(out.type).toBe('image/webp')
    expect(out.size).toBe(10)
    expect(d.rasterize).toHaveBeenCalledWith(expect.anything(), { maxWidth: 1600, maxHeight: 1600 })
    expect(d.encode).toHaveBeenCalledWith(fakeData, 82)
  })

  it('인코더가 던지면 원본 그대로', async () => {
    const original = image(1000)
    const out = await resizeToWebp(
      original,
      {},
      deps({
        encode: async () => {
          throw new Error('wasm failed')
        },
      }),
    )
    expect(out).toBe(original)
  })

  it('디코드가 던지면 원본 그대로', async () => {
    const original = image(1000)
    const out = await resizeToWebp(
      original,
      {},
      deps({
        rasterize: async () => {
          throw new Error('decode failed')
        },
      }),
    )
    expect(out).toBe(original)
  })

  it('GIF · 비이미지는 디코드도 하지 않고 원본 그대로', async () => {
    const d = deps()
    const gif = image(1000, 'a.gif', 'image/gif')
    const pdf = image(1000, 'a.pdf', 'application/pdf')
    expect(await resizeToWebp(gif, {}, d)).toBe(gif)
    expect(await resizeToWebp(pdf, {}, d)).toBe(pdf)
    expect(d.rasterize).not.toHaveBeenCalled()
  })

  it('움직이는 WebP · APNG 는 원본 그대로', async () => {
    const d = deps()
    const bytes = (head: string) => new TextEncoder().encode(head.padEnd(64, '\0'))
    // VP8X 확장 헤더 + 애니메이션 플래그(0x02)
    const anim = new Uint8Array(30)
    anim.set(new TextEncoder().encode('RIFF'), 0)
    anim.set(new TextEncoder().encode('WEBPVP8X'), 8)
    anim[20] = 0x02
    const webp = new File([anim], 'a.webp', { type: 'image/webp' })
    const apng = new File([bytes('\x89PNG\r\n\x1a\n....IHDR............acTL')], 'a.png', {
      type: 'image/png',
    })
    expect(await resizeToWebp(webp, {}, d)).toBe(webp)
    expect(await resizeToWebp(apng, {}, d)).toBe(apng)
    expect(d.rasterize).not.toHaveBeenCalled()
  })

  it('결과가 원본보다 크면 원본 그대로', async () => {
    const original = image(100)
    expect(await resizeToWebp(original, {}, deps({ encoded: 101 }))).toBe(original)
  })

  it('이미 상자 안인 WebP 는 다시 인코딩하지 않는다', async () => {
    const d = deps({ rasterize: vi.fn(async () => ({ data: fakeData, resized: false })) })
    const original = image(1000, 'a.webp', 'image/webp')
    expect(await resizeToWebp(original, {}, d)).toBe(original)
    expect(d.encode).not.toHaveBeenCalled()
  })

  it('옵션 값은 그대로 넘긴다', async () => {
    const d = deps()
    await resizeToWebp(image(1000), { maxWidth: 800, maxHeight: 600, quality: 70 }, d)
    expect(d.rasterize).toHaveBeenCalledWith(expect.anything(), { maxWidth: 800, maxHeight: 600 })
    expect(d.encode).toHaveBeenCalledWith(fakeData, 70)
  })
})
