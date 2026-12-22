# @skeleton/job-queue

작업 큐 운영 화면 — 백엔드 `modules/job-queue-jdbc` 의 `JobAdmin`(목록 · 조회 · DEAD 다시 시도) 화면 짝. 운영자가 멎은 작업(DEAD)을 찾아 마지막 오류를 보고 다시 돌린다. 작업을 만들거나 지우는 화면이 아니고, `payload` 는 개인정보가 섞일 수 있어 싣지 않는다.

선택 하위 경로 `@skeleton/job-queue/admin` 에 화면 · 훅 · 문구가 있고, 루트(`@skeleton/job-queue`)는 화면 없는 타입 · `JobAdminApi` 모양만 낸다.

```tsx
import { AdminJobs, AdminJobDetail, type JobAdminApi } from '@skeleton/job-queue/admin'

// 서버가 운영 컨트롤러를 열었다면 그 경로를 부르는 어댑터를, 어드민이 DB 를 직접 읽는다면 그 쿼리를 채운다
const api: JobAdminApi = {
  basePath: `/apps/${appId}/admin/jobs`, // 캐시 키의 기준 - 앱마다 다르게
  list: ({ status, type, page, size }) => /* … */,
  get: (id) => /* … */,
  retry: (id) => /* … */,
}

<AdminJobs api={api} onOpen={(id) => navigate(`/jobs/${id}`)} />
<AdminJobDetail api={api} id={id} />
```

## 공개 표면

| 이름                                          | 하는 일                                                                                                                                                                                                           |
| --------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `JobAdminApi`                                 | `list`(`status` · `type` · `page` 0 기반 · `size`) · `get` · `retry`. 경로 · HTTP 는 앱이 채운다                                                                                                                  |
| `AdminJobs`                                   | 목록 — 상태(기본 멈춤)와 종류로 거르고 쪽을 넘긴다. 종류는 「적용」을 눌러야 반영된다. 「열기」는 `onOpen(id)`(라우팅은 앱)                                                                                       |
| `AdminJobDetail`                              | 상세 — 자기 머리(`h1`)를 그린다(돌아가기 링크는 `back` prop, 앱은 `PageHeader` 를 덧대지 않는다). 시도 횟수 · 다음 실행 · 마지막 오류. DEAD 일 때만 「다시 돌리기」(`canRetry={false}` 면 숨김, 서버가 다시 판정) |
| `useJobList` · `useJobDetail` · `useJobRetry` | TanStack Query 훅(staleTime 60초 · 재시도 1회). 다시 시도 뒤(실패해도) 이 `basePath` 의 조회를 다시 읽는다                                                                                                        |
| `defaultJobQueueLabels` · `koJobQueueLabels`  | 문구(prop `labels` 로 일부만 바꿔도 된다)                                                                                                                                                                         |

## 오류

- 409 `JOB.NOT_RETRYABLE`: 이미 DEAD 가 아니다 — 안내하고 상세를 다시 읽는다.
- 404 `JOB.NOT_FOUND`: 없는 작업. 목록 조회의 404 는 운영 경로가 없는 서버라 토스트 없이 화면이 안내한다(`meta.quietStatuses`).
- 403: 권한 없음 안내.

## 백엔드

`job-queue-jdbc` 의 `JobAdmin` 은 서비스만이다(HTTP 경로는 앱이 연다). 오류 코드 `JOB.NOT_FOUND`(404) · `JOB.NOT_RETRYABLE`(409)은 `@skeleton/api-client` 의 `ErrorCodes` 에 있다.

## 테스트가 재지 않는 것

실제 서버와의 연결(`JobAdminApi` 는 앱이 채운다), 시각 모양(스토리 `Packages/job-queue/admin/AdminJobs` 에서 본다).
