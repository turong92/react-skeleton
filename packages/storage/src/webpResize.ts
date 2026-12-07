/**
 * 브라우저에서 정지 이미지를 WebP 로 줄인다(업로더 `webp` 옵션).
 *
 * 인코딩은 canvas `toBlob('image/webp')` 가 아니라 `@jsquash/webp`(wasm) 하나로 한다 — 사파리는 canvas WebP 인코딩이 없어
 * 길이 둘(canvas / wasm)로 갈리면 브라우저마다 결과가 달라지고 테스트할 길도 둘이 된다. wasm 은 이 옵션을 켠 업로드가
 * 처음 변환할 때 동적 import 로 받으므로 켜지 않은 번들 · 업로드에는 실리지 않는다.
 *
 * 어떤 실패든 원본을 그대로 돌려준다 — 변환은 덤이고 업로드를 깨지 않는다.
 */
export type WebpOptions = {
  /** 가로 상한(기본 1600). 작은 그림은 키우지 않는다 */
  maxWidth?: number
  /** 세로 상한(기본 1600) */
  maxHeight?: number
  /** 0~100(기본 82 — 서버 storage-image 의 display 기본과 같다) */
  quality?: number
}

export type WebpBox = { maxWidth: number; maxHeight: number }

export type WebpDeps = {
  /** 디코드(EXIF 회전 반영) + 상자에 맞춰 축소. `resized` = 줄어들었는가 */
  rasterize(file: File, box: WebpBox): Promise<{ data: ImageData; resized: boolean }>
  encode(data: ImageData, quality: number): Promise<ArrayBuffer>
}

const DEFAULT_SIZE = 1600
const DEFAULT_QUALITY = 82

async function rasterize(file: File, box: WebpBox) {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
  try {
    const scale = Math.min(1, box.maxWidth / bitmap.width, box.maxHeight / bitmap.height)
    const width = Math.max(1, Math.round(bitmap.width * scale))
    const height = Math.max(1, Math.round(bitmap.height * scale))
    const canvas =
      typeof OffscreenCanvas === 'function'
        ? new OffscreenCanvas(width, height)
        : Object.assign(document.createElement('canvas'), { width, height })
    const context = canvas.getContext('2d') as
      | CanvasRenderingContext2D
      | OffscreenCanvasRenderingContext2D
      | null
    if (!context) throw new Error('2d canvas is not available')
    try {
      context.drawImage(bitmap, 0, 0, width, height)
      return { data: context.getImageData(0, 0, width, height), resized: scale < 1 }
    } finally {
      canvas.width = canvas.height = 0 // 캔버스 메모리를 바로 돌려준다(사파리는 늦게 거둔다)
    }
  } finally {
    bitmap.close()
  }
}

async function encode(data: ImageData, quality: number) {
  const { encode: encodeWebp } = await import('@jsquash/webp')
  return encodeWebp(data, { quality })
}

const HEAD_BYTES = 128 * 1024
/** 디코드는 원본 해상도로 한다(픽셀당 4바이트 — 2400만이면 약 96MB). 이보다 큰 그림(48MP 등)은 줄이지 않고 원본을 올리고 서버가 줄인다 */
const MAX_PIXELS = 24_000_000
const SUPPORTED = ['image/jpeg', 'image/png', 'image/webp']

type Sniffed = { width: number; height: number; animated: boolean }

const text = (b: Uint8Array, at: number, s: string) =>
  [...s].every((ch, i) => b[at + i] === ch.charCodeAt(0))
const u16 = (b: Uint8Array, at: number) => (b[at] << 8) | b[at + 1]
const u32 = (b: Uint8Array, at: number) => u16(b, at) * 65536 + u16(b, at + 2)
const u24le = (b: Uint8Array, at: number) => b[at] | (b[at + 1] << 8) | (b[at + 2] << 16)

/** 머리글에서 크기와 움직임을 읽는다. 읽지 못하면 `null` — 그 파일은 건드리지 않는다 */
function sniff(b: Uint8Array, type: string): Sniffed | null {
  if (type === 'image/png') {
    if (!text(b, 1, 'PNG')) return null
    let at = 8
    let animated = false
    let size: [number, number] | null = null
    while (at + 8 <= b.length) {
      const name = String.fromCharCode(b[at + 4], b[at + 5], b[at + 6], b[at + 7])
      if (name === 'IHDR') size = [u32(b, at + 8), u32(b, at + 12)]
      if (name === 'acTL') animated = true
      if (name === 'IDAT') return size && { width: size[0], height: size[1], animated }
      at += 12 + u32(b, at)
    }
    return null // IDAT 까지 읽지 못했다 — acTL 이 없다고 단정할 수 없다
  }
  if (type === 'image/webp') {
    if (!text(b, 0, 'RIFF') || !text(b, 8, 'WEBP')) return null
    if (text(b, 12, 'VP8X'))
      return { width: 1 + u24le(b, 24), height: 1 + u24le(b, 27), animated: (b[20] & 0x02) !== 0 }
    if (text(b, 12, 'VP8L') && b[20] === 0x2f)
      return {
        width: 1 + (b[21] | ((b[22] & 0x3f) << 8)),
        height: 1 + ((b[22] >> 6) | (b[23] << 2) | ((b[24] & 0x0f) << 10)),
        animated: false,
      }
    if (text(b, 12, 'VP8 '))
      return {
        width: (b[26] | (b[27] << 8)) & 0x3fff,
        height: (b[28] | (b[29] << 8)) & 0x3fff,
        animated: false,
      }
    return null
  }
  if (b[0] !== 0xff || b[1] !== 0xd8) return null
  for (let at = 2; at + 9 <= b.length && b[at] === 0xff; ) {
    const marker = b[at + 1]
    if (marker === 0xff)
      at += 1 // 채움 바이트
    else if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker))
      return { height: u16(b, at + 5), width: u16(b, at + 7), animated: false }
    else if (marker === 0xd9 || marker === 0xda) return null
    else at += 2 + u16(b, at + 2)
  }
  return null
}

export async function resizeToWebp(
  file: File,
  options: WebpOptions = {},
  deps: WebpDeps = { rasterize, encode },
): Promise<File> {
  if (!SUPPORTED.includes(file.type)) return file
  try {
    const head = new Uint8Array(await file.slice(0, HEAD_BYTES).arrayBuffer())
    const info = sniff(head, file.type)
    if (!info || info.animated || info.width * info.height > MAX_PIXELS) return file
    const box = {
      maxWidth: options.maxWidth ?? DEFAULT_SIZE,
      maxHeight: options.maxHeight ?? DEFAULT_SIZE,
    }
    const { data, resized } = await deps.rasterize(file, box)
    if (file.type === 'image/webp' && !resized) return file
    const bytes = await deps.encode(data, options.quality ?? DEFAULT_QUALITY)
    if (bytes.byteLength >= file.size) return file
    const name = file.name.replace(/\.[^./\\]+$/, '') + '.webp'
    return new File([bytes], name, { type: 'image/webp', lastModified: file.lastModified })
  } catch {
    return file
  }
}
