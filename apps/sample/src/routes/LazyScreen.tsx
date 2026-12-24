import { Skeleton } from '@skeleton/ui'
import { ChunkPage, type Chunk } from '@skeleton/ui/router'
import type { ReactNode } from 'react'
import { useT } from '../i18n'

export function ScreenLoading() {
  const { t } = useT()
  return <Skeleton lines={3} label={t('common.loading')} />
}

/** 열 때 받는 화면의 자리 — 받는 동안과 못 받았을 때(「다시 시도」)의 글자를 이 앱 사전에서 준다 */
export function LazyScreen<T>({
  chunk,
  children,
}: {
  chunk: Chunk<T>
  children: (module: T) => ReactNode
}) {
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
