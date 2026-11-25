import { describe, expect, it, vi } from 'vitest'
import { resizeToWebp, type WebpDeps } from './webpResize'

const ascii = (text: string) => Array.from(text, (ch) => ch.charCodeAt(0))
const be32 = (n: number) => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255]
const pngChunk = (type: string, body: number[]) => [
  ...be32(body.length),
  ...ascii(type),
  ...body,
  0,
  0,
  0,
  0,
]

/** 진짜 시그니처 + IHDR(+ 선택 청크) + IDAT 로 시작하고 `size` 바이트까지 0 으로 채운 파일 */
function png(
  size: number,
  options: { w?: number; h?: number; before?: [string, number[]][] } = {},
) {
  const { w = 100, h = 80, before = [] } = options
  const head = [
    0x89,
    0x50,
    0x4e,
    0x47,
    0x0d,
    0x0a,
    0x1a,
    0x0a,
    ...pngChunk('IHDR', [...be32(w), ...be32(h), 8, 6, 0, 0, 0]),
    ...before.flatMap(([type, body]) => pngChunk(type, body)),
    ...pngChunk('IDAT', [0, 0, 0, 0]),
  ]
  const bytes = new Uint8Array(Math.max(size, head.length))
  bytes.set(head)
  return new File([bytes], 'cat.png', { type: 'image/png' })
}

function jpeg(size: number, name = 'photo.final.jpg') {
  const head = [
    0xff, 0xd8, 0xff, 0xc0, 0, 17, 8, 0x03, 0xe8, 0x07, 0xd0, 3, 1, 0x22, 0, 2, 0x11, 1, 3, 0x11, 1,
  ]
  const bytes = new Uint8Array(Math.max(size, head.length))
  bytes.set(head)
  return new File([bytes], name, { type: 'image/jpeg' })
}

function webp(kind: 'VP8X' | 'VP8L', options: { animated?: boolean; w?: number; h?: number } = {}) {
  const { animated = false, w = 100, h = 80 } = options
  const bytes = new Uint8Array(1000)
  bytes.set([...ascii('RIFF'), 0, 0, 0, 0, ...ascii('WEBP'), ...ascii(kind)], 0)
  if (kind === 'VP8X') {
    bytes[20] = animated ? 0x02 : 0
    bytes.set([(w - 1) & 255, ((w - 1) >> 8) & 255, 0, (h - 1) & 255, ((h - 1) >> 8) & 255, 0], 24)
  } else {
    const bits = (w - 1) | ((h - 1) << 14)
    bytes.set([0x2f, bits & 255, (bits >> 8) & 255, (bits >> 16) & 255, (bits >> 24) & 255], 20)
  }
  return new File([bytes], 'a.webp', { type: 'image/webp' })
}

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
    const out = await resizeToWebp(jpeg(1000), {}, d)
    expect(out.name).toBe('photo.final.webp')
    expect(out.type).toBe('image/webp')
    expect(out.size).toBe(10)
    expect(d.rasterize).toHaveBeenCalledWith(expect.anything(), { maxWidth: 1600, maxHeight: 1600 })
    expect(d.encode).toHaveBeenCalledWith(fakeData, 82)
  })

  it('인코더가 던지면 원본 그대로', async () => {
    const original = png(1000)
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
    const original = png(1000)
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

  it('JPEG · PNG · WebP 밖(GIF · APNG MIME · AVIF · 비이미지)은 디코드도 하지 않고 원본 그대로', async () => {
    const d = deps()
    for (const type of ['image/gif', 'image/apng', 'image/avif', 'image/heic', 'application/pdf']) {
      const f = new File([new Uint8Array(1000)], 'a', { type })
      expect(await resizeToWebp(f, {}, d)).toBe(f)
    }
    expect(d.rasterize).not.toHaveBeenCalled()
  })

  it('움직이는 WebP · acTL 이 먼 APNG 는 원본 그대로, 멈춘 것은 변환', async () => {
    const d = deps()
    const animatedWebp = webp('VP8X', { animated: true })
    // acTL 앞에 5000 바이트 청크(예: iCCP) — 부분 문자열 검색이 놓치던 자리
    const apng = png(10_000, {
      before: [
        ['iCCP', new Array(5000).fill(1)],
        ['acTL', [0, 0, 0, 2, 0, 0, 0, 0]],
      ],
    })
    expect(await resizeToWebp(animatedWebp, {}, d)).toBe(animatedWebp)
    expect(await resizeToWebp(apng, {}, d)).toBe(apng)
    expect(d.rasterize).not.toHaveBeenCalled()
    expect(
      (await resizeToWebp(png(1000, { before: [['iCCP', new Array(5000).fill(1)]] }), {}, d)).type,
    ).toBe('image/webp')
  })

  it('해석 못 하는 머리글이거나 픽셀이 2400만을 넘으면 디코드하지 않고 원본 그대로', async () => {
    const d = deps()
    const unknown = new File([new Uint8Array(1000)], 'a.png', { type: 'image/png' })
    const huge = png(1000, { w: 10_000, h: 6000 })
    expect(await resizeToWebp(unknown, {}, d)).toBe(unknown)
    expect(await resizeToWebp(huge, {}, d)).toBe(huge)
    expect(d.rasterize).not.toHaveBeenCalled()
  })

  it('결과가 원본보다 크면 원본 그대로', async () => {
    const original = png(100)
    expect(await resizeToWebp(original, {}, deps({ encoded: 101 }))).toBe(original)
  })

  it('이미 상자 안인 WebP 는 다시 인코딩하지 않는다', async () => {
    const d = deps({ rasterize: vi.fn(async () => ({ data: fakeData, resized: false })) })
    for (const kind of ['VP8X', 'VP8L'] as const) {
      const original = webp(kind)
      expect(await resizeToWebp(original, {}, d)).toBe(original)
    }
    expect(d.encode).not.toHaveBeenCalled()
  })

  it('옵션 값은 그대로 넘긴다', async () => {
    const d = deps()
    await resizeToWebp(png(1000), { maxWidth: 800, maxHeight: 600, quality: 70 }, d)
    expect(d.rasterize).toHaveBeenCalledWith(expect.anything(), { maxWidth: 800, maxHeight: 600 })
    expect(d.encode).toHaveBeenCalledWith(fakeData, 70)
  })
})
