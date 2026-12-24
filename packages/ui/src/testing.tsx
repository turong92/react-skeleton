import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useState, type ReactNode } from 'react'

/**
 * 스토리 · 테스트에서만 쓴다(`@skeleton/ui/testing`, 런타임 번들에는 안 들어간다).
 * 화면마다 새 `QueryClient` 를 주고 조회를 재시도하지 않는다 — 가짜가 낸 오류가 기다림 없이 바로 그려진다.
 */
export function WithQuery({ children }: { children: ReactNode }) {
  const [client] = useState(
    () => new QueryClient({ defaultOptions: { queries: { retry: false } } }),
  )
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>
}
