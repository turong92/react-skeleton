/** 화면을 열 때 받는 모듈 하나 — 라우터의 `lazy` 와 화면(`ChunkPage`)이 같은 것을 나눠 쓴다 */
export type Chunk<T> = {
  /** 받는다(이미 받았거나 받는 중이면 그것). 실패는 기억하지 않아 다음에 다시 받는다 */
  load: () => Promise<T>
  /** 이미 받은 모듈 — 있으면 화면이 로딩 없이 바로 그린다 */
  loaded: () => T | undefined
}

export function createChunk<T>(importer: () => Promise<T | undefined>): Chunk<T> {
  let value: T | undefined
  let pending: Promise<T> | undefined
  return {
    load: () =>
      (pending ??= importer().then(
        (module) => {
          // 옛 조각 새로고침(app-control `installStaleChunkReload`)이 오류를 넘겨받으면 Vite 는 import 를 undefined 로 끝낸다 —
          // 페이지가 곧 다시 열리므로 오류 화면을 깜박이지 않고 지금 화면에서 기다린다
          if (module === undefined) return new Promise<never>(() => undefined)
          value = module
          return module
        },
        (error: unknown) => {
          pending = undefined
          throw error
        },
      )),
    loaded: () => value,
  }
}
