import { ApiRequestError, ErrorCodes } from '@skeleton/api-client'
import {
  StorageValidationError,
  UploadAbortedError,
  UploadRejectedError,
  type StorageValidationIssue,
} from './errors'
import type {
  CompletedPart,
  PublicUrlResolver,
  StorageApi,
  StorageCandidate,
  UploadInspection,
} from './storageApi'
import { validateFile, type StorageFileRules } from './validateFile'
import { resizeToWebp, type WebpOptions } from './webpResize'
import { createXhrTransport, type UploadTransport } from './xhrTransport'

export type UploadProgress = { loaded: number; total: number; fraction: number }

export type UploadResult = {
  /** 저장소의 객체 키 — 서버에 이 값을 알려 파일과 레코드를 잇는다 */
  key: string
  /** `publicUrl` 옵션이 있고 주소가 있으면 */
  publicUrl: string | null
  etag: string | null
  multipart: boolean
  /** `complete: true` 일 때만 — 서버가 올라온 내용을 보고 판정한 결과(형식 · 크기 · 이미지 상태) */
  inspection?: UploadInspection
}

export type UploadOptions = {
  onProgress?: (progress: UploadProgress) => void
  signal?: AbortSignal
}

export type Uploader = { upload(file: File, options?: UploadOptions): Promise<UploadResult> }

export type MultipartOptions = {
  /** 이보다 큰 파일만 멀티파트(기본 16 MiB). `api.multipart` 가 없으면 항상 단일 PUT */
  thresholdBytes?: number
  /** 한 조각 크기(기본 8 MiB). S3 는 마지막 조각 말고는 5 MiB 이상을 요구한다 */
  partSizeBytes?: number
  /** 동시에 올릴 조각 수(기본 3) */
  concurrency?: number
  /** 조각 수 한도(기본 10,000 — 백엔드 `requireValidPartNumber`). 넘으면 조각을 키운다 */
  maxParts?: number
}

export type UploaderOptions = {
  api: StorageApi
  transport?: UploadTransport
  /** 올리기 전 클라이언트 검사(편의 — 경계는 서버) */
  rules?: StorageFileRules
  multipart?: MultipartOptions
  /** 키 → 공개 주소(`publicUrlFromBase` · `publicUrlFromEndpoint` · 직접) */
  publicUrl?: PublicUrlResolver
  /**
   * PUT(멀티파트면 합치기) 뒤에 `api.complete` 를 불러 서버가 올라온 내용을 검사하게 한다 — 기본 `false`(옛 서버와 짝일 때 그대로).
   * 서버가 거절하면 {@link UploadRejectedError}. `api.complete` 가 없으면 만들 때 던진다.
   */
  complete?: boolean
  /**
   * 정지 이미지(JPEG · PNG · 멈춘 WebP 등)를 브라우저에서 WebP 로 줄여 올린다 — 기본 꺼짐(없으면 원본 그대로).
   * `{}` 면 기본값(1600×1600 상자, quality 82). GIF · 움직이는 이미지 · 이미지가 아닌 파일은 그대로,
   * 어떤 실패든 원본을 올린다. 변환은 검증 전에 하므로 `rules` · presign · 크기는 변환된 파일 기준이다.
   * 인코더(`@jsquash/webp` wasm)는 처음 변환할 때 동적으로 받는다.
   */
  webp?: WebpOptions
}

const MIB = 1024 * 1024

function rejectionIssues(error: ApiRequestError): StorageValidationIssue[] {
  const listed = (error.apiError.data as { errors?: unknown } | null | undefined)?.errors
  const issues = Array.isArray(listed)
    ? listed.flatMap((item: { code?: unknown; message?: unknown }) =>
        typeof item?.code === 'string'
          ? [
              {
                code: item.code,
                message: typeof item.message === 'string' ? item.message : item.code,
              },
            ]
          : [],
      )
    : []
  return issues.length > 0
    ? issues
    : [{ code: 'INSPECTION_REJECTED', message: error.apiError.title }]
}

const throwIfAborted = (signal?: AbortSignal) => {
  if (signal?.aborted) throw new UploadAbortedError()
}

/** 취소가 오면 `work` 를 기다리지 않고 바로 던진다(wasm 받기처럼 멈출 수 있는 일 앞에서). `work` 는 거절하지 않는 것만 */
function abortable<T>(work: Promise<T>, signal?: AbortSignal): Promise<T> {
  if (!signal) return work
  return new Promise<T>((resolve, reject) => {
    const onAbort = () => reject(new UploadAbortedError())
    if (signal.aborted) return onAbort()
    signal.addEventListener('abort', onAbort, { once: true })
    void work.then(resolve).finally(() => signal.removeEventListener('abort', onAbort))
  })
}

/**
 * 업로드 흐름: 검증(클라이언트 규칙 → 서버 `validate`) → presign → 브라우저가 저장소로 직접 PUT(진행률 · 취소)
 * → 객체 키(+ 공개 주소). 큰 파일은 멀티파트(조각 presign → 조각 PUT → complete, 실패 · 취소 시 서버에 abort).
 * 업로드 자체는 앱 서버를 거치지 않는다 — 앱 서버는 presign 만 내준다.
 */
export function createUploader({
  api,
  transport = createXhrTransport(),
  rules = {},
  multipart = {},
  publicUrl,
  complete = false,
  webp,
}: UploaderOptions): Uploader {
  if (complete && !api.complete)
    throw new Error(
      'createUploader({ complete: true }) needs an api with a complete endpoint (endpoints.complete)',
    )
  const thresholdBytes = multipart.thresholdBytes ?? 16 * MIB
  const partSizeBytes = multipart.partSizeBytes ?? 8 * MIB
  const concurrency = Math.max(1, multipart.concurrency ?? 3)
  const maxParts = multipart.maxParts ?? 10_000

  type Stored = { key: string; etag: string | null; multipart: boolean }

  async function finish({ key, etag, multipart: viaMultipart }: Stored): Promise<UploadResult> {
    const result: UploadResult = {
      key,
      publicUrl: publicUrl ? await publicUrl(key) : null,
      etag,
      multipart: viaMultipart,
    }
    if (complete && api.complete) result.inspection = await inspect(api.complete, key)
    return result
  }

  /** 거절(400 `STORAGE.FILE_REJECTED`)만 {@link UploadRejectedError} 로 — 나머지 오류는 그대로 */
  async function inspect(call: NonNullable<StorageApi['complete']>, key: string) {
    try {
      return await call(key)
    } catch (error) {
      if (
        error instanceof ApiRequestError &&
        error.apiError.code === ErrorCodes.STORAGE_FILE_REJECTED
      )
        throw new UploadRejectedError(rejectionIssues(error))
      throw error
    }
  }

  async function single(file: File, candidate: StorageCandidate, options: UploadOptions) {
    const presigned = await api.presignUpload(candidate)
    throwIfAborted(options.signal)
    const response = await transport.put({
      url: presigned.url,
      method: presigned.method,
      headers: presigned.headers,
      body: file,
      signal: options.signal,
      onProgress: (loaded, total) =>
        options.onProgress?.({ loaded, total, fraction: total > 0 ? loaded / total : 1 }),
    })
    options.onProgress?.({ loaded: file.size, total: file.size, fraction: 1 })
    return { key: presigned.key, etag: response.etag, multipart: false }
  }

  async function multipartUpload(
    file: File,
    candidate: StorageCandidate,
    options: UploadOptions,
    parts: NonNullable<StorageApi['multipart']>,
  ) {
    const partSize = Math.max(partSizeBytes, Math.ceil(file.size / maxParts))
    const count = Math.ceil(file.size / partSize)
    const started = await parts.start(candidate)
    const inner = new AbortController()
    const onOuterAbort = () => inner.abort()
    options.signal?.addEventListener('abort', onOuterAbort, { once: true })
    const loadedByPart = new Array<number>(count).fill(0)
    const report = () => {
      const loaded = loadedByPart.reduce((sum, n) => sum + n, 0)
      options.onProgress?.({
        loaded,
        total: file.size,
        fraction: file.size > 0 ? loaded / file.size : 1,
      })
    }
    const completed: CompletedPart[] = new Array(count)
    let next = 0
    let failure: unknown = null

    const worker = async () => {
      while (failure === null && next < count) {
        const index = next
        next += 1
        const blob = file.slice(index * partSize, Math.min(file.size, (index + 1) * partSize))
        try {
          throwIfAborted(inner.signal)
          const part = await parts.presignPart({
            key: started.key,
            uploadId: started.uploadId,
            partNumber: index + 1,
            contentLength: blob.size,
          })
          const response = await transport.put({
            url: part.url,
            method: part.method,
            headers: part.headers,
            body: blob,
            signal: inner.signal,
            onProgress: (loaded) => {
              loadedByPart[index] = loaded
              report()
            },
          })
          if (!response.etag)
            throw new Error(
              `The storage response for part ${index + 1} has no ETag header — expose it in the bucket CORS (ExposeHeaders: ETag)`,
            )
          loadedByPart[index] = blob.size
          report()
          completed[index] = { partNumber: index + 1, eTag: response.etag }
        } catch (error) {
          if (failure === null) {
            failure = error
            inner.abort()
          }
        }
      }
    }

    try {
      await Promise.all(Array.from({ length: Math.min(concurrency, count) }, worker))
      if (options.signal?.aborted) throw new UploadAbortedError()
      if (failure !== null) throw failure
      const result = (await parts.complete({
        key: started.key,
        uploadId: started.uploadId,
        parts: completed,
      })) as { eTag?: string | null } | undefined
      return { key: started.key, etag: result?.eTag ?? null, multipart: true }
    } catch (error) {
      await Promise.resolve(parts.abort({ key: started.key, uploadId: started.uploadId })).catch(
        () => {},
      )
      throw options.signal?.aborted ? new UploadAbortedError() : error
    } finally {
      options.signal?.removeEventListener('abort', onOuterAbort)
    }
  }

  return {
    async upload(input, options = {}) {
      throwIfAborted(options.signal)
      const file = webp ? await abortable(resizeToWebp(input, webp), options.signal) : input
      throwIfAborted(options.signal)
      const issues = validateFile(file, rules)
      if (issues.length > 0) throw new StorageValidationError(issues)
      const candidate: StorageCandidate = {
        fileName: file.name,
        contentType: file.type || 'application/octet-stream',
        sizeBytes: file.size,
      }
      if (api.validate) {
        const remote = await api.validate(candidate)
        if (remote.length > 0) throw new StorageValidationError(remote)
      }
      throwIfAborted(options.signal)
      const parts = api.multipart
      const stored =
        parts && file.size > thresholdBytes
          ? await multipartUpload(file, candidate, options, parts)
          : await single(file, candidate, options)
      throwIfAborted(options.signal) // 지우기(취소)가 PUT 이 끝난 뒤에 와도 결과를 돌려주지 않는다
      const result = await finish(stored)
      throwIfAborted(options.signal) // 완료 응답을 기다리는 동안 온 취소도 같다 - 부모가 칸이 닫힌 뒤 키를 받지 않게
      return result
    },
  }
}
