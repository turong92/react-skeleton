import { Skeleton } from '@skeleton/ui'
import { ChunkPage, type Chunk } from '@skeleton/ui/router'
import type { ReactNode } from 'react'
import type { RouteObject } from 'react-router-dom'
import { useT } from '../i18n'

function ScreenLoading() {
  const { t } = useT()
  return <Skeleton lines={3} label={t('common.loading')} />
}

function Screen<T>({ chunk, children }: { chunk: Chunk<T>; children: (module: T) => ReactNode }) {
  const { t } = useT()
  return (
    <ChunkPage
      chunk={chunk}
      loading={<ScreenLoading />}
      labels={{ failed: t('common.loadFailedBody'), retry: t('common.retry') }}
    >
      {children}
    </ChunkPage>
  )
}

/** 열 때 받는 화면의 라우트 조각 — `{ path: '/x', ...chunkScreen(chunk, (m) => <m.XPage />), handle }` */
export function chunkScreen<T>(
  chunk: Chunk<T>,
  render: (module: T) => ReactNode,
): Pick<RouteObject, 'lazy' | 'hydrateFallbackElement' | 'element'> {
  return {
    lazy: chunk.routeLazy,
    hydrateFallbackElement: <ScreenLoading />,
    element: <Screen chunk={chunk}>{render}</Screen>,
  }
}
