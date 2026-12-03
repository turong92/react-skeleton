# @skeleton/moderation

신고 운영 화면 — 백엔드 `modules/moderation`(+ `moderation-jdbc`)의 운영 컨트롤러 짝. 신고 대기열(인정 · 기각)과 대상 목록(가리기 · 풀기)을 운영자가 처리한다. 신고하는 쪽(사용자 화면)은 이 패키지에 없다.

선택 하위 경로 `@skeleton/moderation/admin` 에 화면 · 훅 · 문구가 있고, 루트(`@skeleton/moderation`)는 화면 없는 API · 타입 · 권한 키만 낸다.

```tsx
import { createModerationAdminApi, AdminModerationQueue, AdminModerationTargets } from '@skeleton/moderation/admin'

// 기본 경로(/admin/moderation). 어드민이 여러 프로젝트를 다루면 프로젝트마다 apiClient 를 따로 만든다:
// const apiClient = createApiClient({ ...config, baseUrl: `/apps/${appId}/api/v1` })
const api = createModerationAdminApi(apiClient)

<AdminModerationQueue api={api} can={can} kindLabels={{ post: '글' }} />
<AdminModerationTargets api={api} can={can} />
```

여러 프로젝트를 한 어드민에서 다루면 프로젝트마다 apiClient 를 따로 만든다 - 화면의 쿼리 키(`api.basePath`)가 클라이언트 baseUrl 을 포함하므로 한 QueryClient 에서도 프로젝트끼리 캐시가 섞이지 않는다(같은 apiClient 로 `basePath` 만 바꿔 쓰지 않는다).

## 공개 표면

| 이름                                                                  | 하는 일                                                                                                                                               |
| --------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `createModerationAdminApi(client, { basePath })`                      | `queue` · `targets`(커서 쪽) · `uphold` · `dismiss` · `hide` · `unhide`. `basePath` 기본 `/admin/moderation`(클라이언트 baseUrl 기준), 끝 `/` 는 뗀다 |
| `AdminModerationQueue`                                                | 대기열 — 대상 · 신고 수 · 사유별 수 · 신고 때 본문 사본(120자) · 인정 · 기각 · 더 보기                                                                |
| `AdminModerationTargets`                                              | 대상 목록 — 상태(보이는 중 / 가려짐) 거르기 · 가리기 · 풀기. 되살릴 수 없는 대상은 풀기가 막히고 이유가 옆에 나온다                                   |
| `useModerationQueue` · `useModerationTargets` · `useModerationAction` | TanStack Query 훅(커서 무한 목록 · 처리). 처리가 끝나면(실패해도) 이 `basePath` 의 조회를 다시 읽는다                                                 |
| `MODERATION_PERMISSIONS`                                              | `moderation.read`(보기) · `moderation.manage`(누르기). 화면은 `can(key)` 로 단추를 숨긴다 — 검사는 서버가 한다                                        |
| `defaultModerationLabels` · `koModerationLabels`                      | 문구(prop `labels` 로 일부만 바꿔도 된다)                                                                                                             |

## 오류

- 409 `MODERATION.NOT_RESTORABLE`: 되살릴 수 없는 대상의 풀기 — 안내하고 목록을 다시 읽는다.
- 404: 열린 신고가 없는 대상의 처리(이미 처리됨) — 안내 + 목록 다시 읽기. 조회의 404 는 기능이 꺼진 서버라 토스트 없이 화면이 안내한다(`meta.quietStatuses`).
- 403: 권한 없음 안내.

## 백엔드

`skeleton.moderation.admin.enabled=true` 에서 `/api/v1/admin/moderation` 이 열린다: `GET queue` · `GET targets` · `POST targets/{kind}/{id}/uphold|dismiss|hide|unhide`. 대상 종류(`kind`)는 앱이 정한 문자열이라 `kindLabels` 로 보이는 이름을 준다.

## 테스트가 재지 않는 것

실제 서버와의 연결(경로 · 응답 모양은 서버 DTO 를 보고 맞췄다), 시각 모양(스토리에서 본다).
