import type { Chunk } from '@skeleton/ui/router'
import type { ReactNode } from 'react'
import type { RouteObject } from 'react-router-dom'
import { LazyScreen, ScreenLoading } from './LazyScreen'

/** 열 때 받는 화면의 라우트 조각 — `{ path: '/x', ...chunkScreen(chunk, (m) => <m.XPage />), handle }` */
export function chunkScreen<T>(
  chunk: Chunk<T>,
  render: (module: T) => ReactNode,
): Pick<RouteObject, 'lazy' | 'hydrateFallbackElement' | 'element'> {
  return {
    lazy: chunk.routeLazy,
    hydrateFallbackElement: <ScreenLoading />,
    element: <LazyScreen chunk={chunk}>{render}</LazyScreen>,
  }
}
