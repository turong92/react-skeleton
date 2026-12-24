import { useEffect, useState, type ReactNode } from 'react'
import { Alert, Button } from '@skeleton/ui'
import styles from '../screens/auth.module.css'
import { mergeLabels, type AuthLabels } from '../screens/labels'
import type { Chunk } from './chunk'
import { useMounted } from './useMounted'

/**
 * 나눠 받는 화면의 자리. 데이터 라우터(`createBrowserRouter`)는 라우트의 `lazy` 로 다 받은 뒤 여기를 그리므로 로딩 없이 바로 나오고,
 * `lazy` 를 모르는 앱(`useRoutes` — 서버 렌더)은 여기서 받는다. 서버 · 하이드레이션 첫 그림은 비운다 — 나눠 받는 화면은 원래도 서버에서 비어 있었다(`useMounted`).
 * `React.lazy` 가 아닌 이유: Suspense 는 받은 뒤에도 한 번 로딩을 그려 화면 전환이 깜박인다.
 */
export function ChunkPage<T>({
  chunk,
  loading,
  labels: given,
  children,
}: {
  chunk: Chunk<T>
  loading: ReactNode
  labels?: Partial<AuthLabels>
  children: (module: T) => ReactNode
}) {
  const mounted = useMounted()
  const [module, setModule] = useState(chunk.loaded)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    if (module) return
    let active = true
    chunk.load().then(
      (got) => active && setModule(() => got),
      () => active && setFailed(true),
    )
    return () => {
      active = false
    }
  }, [chunk, module])
  if (!mounted) return null
  if (module) return children(module)
  if (!failed) return loading
  const labels = mergeLabels(given)
  // 브라우저는 실패한 import 를 기억할 수 있어 다시 부르는 대신 페이지를 다시 연다(콜백의 인가 코드는 아직 주소에 있고 쓰이지 않았다)
  return (
    <div className={styles.stack}>
      <Alert tone="danger">{labels.errorGeneric}</Alert>
      <div>
        <Button variant="secondary" size="sm" onClick={() => window.location.reload()}>
          {labels.methodsRetry}
        </Button>
      </div>
    </div>
  )
}
