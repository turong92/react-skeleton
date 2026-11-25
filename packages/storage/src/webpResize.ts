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
    context.drawImage(bitmap, 0, 0, width, height)
    return { data: context.getImageData(0, 0, width, height), resized: scale < 1 }
  } finally {
    bitmap.close()
  }
}

async function encode(data: ImageData, quality: number) {
  const { encode: encodeWebp } = await import('@jsquash/webp')
  return encodeWebp(data, { quality })
}

const ascii = (bytes: Uint8Array, at: number, text: string) =>
  text.split('').every((ch, i) => bytes[at + i] === ch.charCodeAt(0))

/** 움직이는 WebP(VP8X 애니메이션 플래그) · APNG(IDAT 앞의 acTL) 는 첫 프레임만 남으므로 건드리지 않는다 */
async function isAnimated(file: File): Promise<boolean> {
  const head = new Uint8Array(await file.slice(0, 4096).arrayBuffer())
  if (file.type === 'image/webp')
    return ascii(head, 0, 'RIFF') && ascii(head, 8, 'WEBPVP8X') && (head[20] & 0x02) !== 0
  if (file.type === 'image/png') return head.some((_, i) => ascii(head, i, 'acTL'))
  return false
}

export async function resizeToWebp(
  file: File,
  options: WebpOptions = {},
  deps: WebpDeps = { rasterize, encode },
): Promise<File> {
  if (!file.type.startsWith('image/') || file.type === 'image/gif') return file
  try {
    if (await isAnimated(file)) return file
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
