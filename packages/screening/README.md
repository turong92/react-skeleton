# @skeleton/screening

금칙어 검수 운영 화면 — 백엔드 `modules/screening`(+ `screening-jdbc`)의 운영 컨트롤러 짝. 사전(낱말 더하기 · 빼기), 검수 통계, 거절 기록을 운영자가 본다. 글을 검사하는 쪽(작성 화면)은 이 패키지에 없다.

선택 하위 경로 `@skeleton/screening/admin` 에 화면 · 훅 · 문구가 있고, 루트(`@skeleton/screening`)는 화면 없는 API · 타입 · 권한 키만 낸다.

```tsx
import {
  createScreeningAdminApi,
  AdminScreeningTerms,
  AdminScreeningStats,
  AdminScreeningRejections,
} from '@skeleton/screening/admin'

// 기본 경로(/admin/screening). 어드민이 여러 프로젝트를 다루면 프로젝트마다 apiClient 를 따로 만든다:
// const apiClient = createApiClient({ ...config, baseUrl: `/apps/${appId}/api/v1` })
const api = createScreeningAdminApi(apiClient)

<AdminScreeningTerms api={api} can={can} />
<AdminScreeningStats api={api} />
<AdminScreeningRejections api={api} />
```

여러 프로젝트를 한 어드민에서 다루면 프로젝트마다 apiClient 를 따로 만든다 - 화면의 쿼리 키(`api.basePath`)가 클라이언트 baseUrl 을 포함하므로 한 QueryClient 에서도 프로젝트끼리 캐시가 섞이지 않는다(같은 apiClient 로 `basePath` 만 바꿔 쓰지 않는다).

## 공개 표면

| 이름                                                                                          | 하는 일                                                                                                                                           |
| --------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `createScreeningAdminApi(client, { basePath })`                                               | `terms` · `addTerm` · `removeTerm` · `stats` · `rejections`(커서 쪽). `basePath` 기본 `/admin/screening`, 끝 `/` 는 뗀다                          |
| `AdminScreeningTerms`                                                                         | 사전 — 종류 · 원문 · 다듬은 꼴, 종류로 거르기, 낱말 더하기 · 빼기(`can('screening.manage')` 가 없으면 입력칸과 단추가 숨는다)                     |
| `AdminScreeningStats`                                                                         | 검수 통계 — 날 · 종류 · 낱말별 걸린 수의 표, 기간 7 · 30 · 90일                                                                                   |
| `AdminScreeningRejections`                                                                    | 거절 기록 — 때 · 참조 · 걸린 낱말, 최근 순 · 더 보기                                                                                              |
| `useScreeningTerms` · `useScreeningStats` · `useScreeningRejections` · `useScreeningMutation` | TanStack Query 훅. staleTime 60초 · 창 복귀 때 다시 읽지 않음 · 재시도 1회 · 폴링 없음. 바꾸고 나면(실패해도) 이 `basePath` 의 조회를 다시 읽는다 |
| `SCREENING_PERMISSIONS`                                                                       | `screening.read`(보기) · `screening.manage`(바꾸기). 화면은 `can(key)` 로 숨길 뿐 — 검사는 서버가 한다                                            |
| `defaultScreeningLabels` · `koScreeningLabels`                                                | 문구(prop `labels` 로 일부만 바꿔도 된다)                                                                                                         |

## 오류

- 400(더하기): 다듬은 낱말 길이가 서버 설정(`min-term-length`~`max-term-length`) 밖이거나 종류 이름 모양(글자로 시작, 글자 · 숫자 · `.` `_` `-`, 40자까지)이 틀림 — 안내하고 입력은 그대로 둔다.
- 404(빼기): 이미 없는 낱말 — 안내 + 목록 다시 읽기. 조회의 404 는 기능이 꺼진 서버라 토스트 없이 화면이 안내한다(`meta.quietStatuses`).
- 403: 권한 없음 안내.

## 백엔드

`skeleton.screening.admin.enabled=true` 에서 `/api/v1/admin/screening` 이 열린다: `GET terms`(쪽 없이 전체) · `POST terms` · `DELETE terms?kind&term` · `GET stats?days` · `GET rejections?cursor&size`. 종류(`kind`)는 앱이 정한 문자열이다. 사전은 쪽이 없어서 종류 거르기는 읽어 온 전체 안에서 한다.

## 테스트가 재지 않는 것

실제 서버와의 연결(경로 · 응답 모양은 서버 DTO 를 보고 맞췄다), 시각 모양(스토리에서 본다).
