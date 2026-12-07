import type { AdminJob, AdminJobPage, JobStatus } from './types'

/**
 * 운영 화면이 받는 작업 큐 API. 패키지는 HTTP 모양을 정하지 않는다 - 앱이 자기 서버(또는 DB)에 맞춰 채운다.
 * `basePath` 는 캐시 키의 기준이라 한 어드민이 여러 앱을 보여도 캐시가 섞이지 않는다
 */
export type JobAdminApi = {
  basePath: string
  /** `status` · `type` 이 없으면 거르지 않는다. `page` 는 0 부터 */
  list: (query: {
    status?: JobStatus
    type?: string
    page: number
    size: number
  }) => Promise<AdminJobPage>
  get: (id: number) => Promise<AdminJob>
  /** DEAD 작업을 다시 대기로 되돌린다. DEAD 가 아니면 409 `JOB.NOT_RETRYABLE` */
  retry: (id: number) => Promise<AdminJob>
}
