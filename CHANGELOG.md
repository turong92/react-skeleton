# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added — 우리 앱으로 열기 (2026-12-29)

- `@skeleton/auth/in-app-browser` `openInAppHref(ua, href, { androidPackage, fallbackUrl })`: 「앱에서 열기」 단추의 주소. 안드로이드에서 앱이 있으면 그 화면을 앱에서, 없으면 스토어를 연다.

### Added — Tooltip 가로 옆 배치 (2026-12-29)

- `@skeleton/ui` `Tooltip` 의 `placement` 에 `start` · `end`(트리거 앞 · 뒤 가로 옆, 세로 가운데)를 더했다 — 화면 오른쪽 끝 트리거의 말풍선을 화면 안에 둔다. 기본값(`top`)은 그대로.

### Added — 대시보드 매출 계단 · 유입 흐름도 카드 (2026-12-29)

- `@skeleton/dashboard` 매출 계단 카드(카드 키 `waterfall`, 맨 앞 · 넓은 카드): 할인 전 금액 → 할인 → 결제 → 환불 → 순매출 → 수수료 → 정산받을 돈을 계단으로 그린다(`WaterfallCard` · `WaterfallBars`, 위치는 순수 함수 `waterfallBars`). 정산받을 돈은 확정 · 수수료 아직 모름 · 수수료를 안 알려 주는 결제사로 나눠 무늬(꽉 참 · 빗금 · 격자)로 가르고 툴팁 · 범례에 글자로 적는다. 음수 겹은 0 선 아래로, 처음 보는 겹 키는 「모름」 빗금으로, 통화가 여럿이면 탭으로 나눈다. 저장된 카드 순서가 있으면 뒤에 붙는다.
- `@skeleton/dashboard` 유입 흐름도 카드(카드 키 `flow`, 매출 계단 바로 뒤 · 넓은 카드): 출처 → 가입만 · 다시 옴까지 · 결제까지 두 열 흐름도(`FlowCard` · `FlowDiagram`, 배치는 `charts/flow.ts`). 띠 툴팁(출발 → 도착 · 수 · 출발 대비 %)과 「표로 보기」, 서버가 `TOO_LARGE` · `ERROR` 를 주면 그 말을 한다. 백엔드 `dashboard` 의 퍼널 응답 `flow` 를 읽는다.
- **새 필수 문구 키**: `DashboardLabels.waterfall` · `flow` · `waterfallSteps` · `flowNodes`(문구를 통째로 만드는 앱은 채워야 한다).

### Added — 가입 출처 받기 (2026-12-29)

- `@skeleton/marketing` `createSignupSourceCapture({ consent? }).start()`: 첫 방문의 `utm_source` · `utm_medium` · `utm_campaign` 과 바깥 유입 호스트를 쿠키 `sk_signup_source`(`Path=/` · `SameSite=Lax` · `Secure` · 30일 · 512자 안, 첫 접촉 — 덮지 않음)에 담는다. 백엔드 `account` 의 가입 출처가 가입 때 읽는다. 기본은 동의 없이, `consent` 를 주면 `analytics` 동의 뒤에만(끄면 지운다). 견본 앱이 켜고, 견본 개인정보 처리방침에 수집 항목 · 쿠키 문단을 더했다.

### Added — 대시보드 요일 × 시간 히트맵 (2026-12-29)

- `@skeleton/dashboard`: `HeatmapCard`(화면 설정 카드 키 `heatmap`, 퍼널 뒤) - 개요의 시간별(`hourly`) 타일 하나를 골라 `GET heatmap/{key}` 판의 칸 평균(합 ÷ 시간 수)을 강조색 농도 5단 + 범례로 칠한다. 마우스는 칸 툴팁, 키보드 · 터치 · 화면 읽기는 「표로 보기」(`<details>`)의 평균 표. 받는 동안은 툴팁 없는 빈 틀, `OK` 가 아니면 판 대신 안내, 7일보다 짧으면 한 줄 안내. API `heatmap`, 훅 `useHeatmap`, 타입 `DashboardHeatmap` · 타일 `hourly`.
- **새 필수 문구 키**: `DashboardLabels.heatmap`(문구를 통째로 만드는 앱은 채워야 한다).

### Added — 대시보드 목표선 (2026-12-29)

- **깨지는 변경**: `createDashboardApi` 가 받는 클라이언트 타입이 넓어졌다(`Pick<ApiClient, 'value'>` → `'value' | 'list' | 'noContent'` — 목표 목록 · 지우기 때문) - 직접 만든 가짜 클라이언트는 `list` · `noContent` 를 더해야 한다.
- 견본 앱은 `dashboard.manage` 가 있으면 `canManageTargets` 를 켠다. 목표 대화상자는 저장된 목표(`GET targets`, `useSavedTargets`)로 채워 열고, 돈 타일인데 통화를 모르면(새 앱) 통화 칸을 받는다. 요약 보기의 타일은 누를 수 없고, 인쇄하면 「목표」 단추가 숨는다.
- `@skeleton/dashboard`: 타일의 `target`(하루 목표 × 기간 일수)으로 「목표 대비 n%」 진도 막대와 추이의 점선 계단 목표선(범례 · 툴팁). `DashboardView` 새 prop `canManageTargets`(앱이 `/me` 의 `dashboard.manage` 로) → `canSetTarget` 타일에 「목표」 단추 → 하루 목표 대화상자(돈은 큰 단위로 받아 최소 단위로, 「지우기」). API `targets` · `saveTarget` · `deleteTarget`, 훅 `useTargetActions`(성공하면 개요 무효화). 400 `DASHBOARD.TARGET_INVALID` 는 칸 오류, 그 밖은 위쪽 안내.
- `@skeleton/api-client` `ErrorCodes`: `DASHBOARD_TARGETS_UNAVAILABLE` · `DASHBOARD_TARGET_INVALID`.
- **새 필수 문구 키**: `DashboardLabels.target`(문구를 통째로 만드는 앱은 채워야 한다).
- `@skeleton/ui`: 금액 입력 도우미 `fractionDigits` · `minorToInput` · `parseAmountInput`(`@skeleton/payment/admin` 안에 있던 것을 옮김 - payment 와 dashboard 가 같이 쓴다).

### Added — 대시보드 요약 / 상세 보기 · 인쇄 (2026-12-29)

- `@skeleton/dashboard`: 헤더에 「요약」(헤더 + 타일 줄만) · 「상세」(기본) 고르기 - 브라우저에 `layoutKey` 별로 남는다. 「인쇄」 단추(`window.print()`, 「PDF 로 저장」)와 `@media print`(단추 · 탭 숨김, 기간 · 기준 시각 한 줄, 카드 안 자름, 타일 3열, 인쇄하는 동안 대시보드만 밝은 테마). `@skeleton/ui` `AdminShell` 은 종이에서 메뉴 · 윗줄을 뺀다. **새 필수 문구 키**: `view` · `print`(`DashboardLabels` 를 통째로 만든 앱).

### Added — 공용 태그 · 팔로우 (2026-12-29)

- 새 패키지 `@skeleton/tagging`: 정해 둔 태그를 묶음별로 고르는 `TagPicker`(상한에 닿으면 이유를 말하고, 목록에서 빠진 옛 코드는 다음에 고를 때 빠진다. 저장 직전에는 `knownTagCodes` 로 거른다), 달린 태그를 보이는 `TagList`(링크는 앱의 `renderLink`), 하나로 거르는 `TagFilter`. 백엔드 `tagging` + `tagging-jdbc` 짝.
- 새 패키지 `@skeleton/follow`: `useFollow` + `FollowButton` · `FollowAlertToggle`. 누르면 바로 바뀌고 실패하면 되돌리며, 화면에 있는 동안은 연달아 눌러도 마지막에 누른 것으로 끝난다. 화면을 떠나거나 계정이 바뀌면 아직 안 보낸 요청은 버린다. 처음 상태는 앱의 응답이 준다. 백엔드 `follow` + `follow-jdbc` 짝.
- `@skeleton/ui`: `FilterChip` 이 `aria-disabled` · `aria-describedby` 를 받는다(막혀도 초점은 남아 이유가 읽힌다). `Icon` 에 `check`.
- `@skeleton/api-client`: `ErrorCodes` 에 `FOLLOW_LIMIT_REACHED` · `FOLLOW_NOT_FOLLOWING`.

### Added — 운영자 손 마감 (2026-12-28)

- `@skeleton/payment/admin`: 결제사에 물어볼 수 없는 결제를 결제사 화면에서 본 대로 마감하는 다섯 경로(`resolvePaid` · `resolveUnpaid` · `clearRefundReview` · `recordRefund` · `resolveRefund`, 본문에 늘 `confirmedAtProvider: true`)와 `useManualResolve`, 단추 규칙 `orderManualActions` · `refundManualActions`.
- `ManualResolveDialog`: 결제 금액 · 결제사 번호를 적고 「결제사 화면에서 직접 확인했어요」를 켜야 확인이 풀리는 창. 서버가 막으면(409 `MANUAL_AMOUNT_MISMATCH` · `ORDER_NOT_CLOSABLE` · `REFUND_NOT_ALLOWED` · `REFUND_IN_PROGRESS`, 400) 코드별 말을 한다.
- `AdminOrderPanel` `onManual`: 확인 중으로 남은 주문에 「결제됨으로 마감」 · 「결제 안 됨으로 마감」, 「환불 확인 표시 지우기」 · 「결제사에서 한 환불 적기」, 결과를 모르는 환불 줄에 「환불됨으로 닫기」 · 「환불 안 됨으로 닫기」(모두 테두리 단추, 권한이 없으면 그리지 않는다).
- **손 마감 단추는 서버 칸으로만 뜬다(리뷰 지적)**: 주문은 `AdminOrder.manualResolution`, 환불 줄은 `AdminRefund.manualResolvableAt` 이 지나야(없으면 닫힘 - 기본 결제사는 모두 조회되어 단추가 뜨지 않는다). `PENDING` + `CONFIRM_UNRESOLVED`(창 마감 결제사)에도 「결제됨 · 결제 안 됨으로 마감」. 손 마감이 열린 구독 결제에는 「결제 안 됨으로 닫기」를 함께 그리지 않는다. 409 문구는 종류별로(`admin.manual.errors.notAllowed` 가 `Record<종류, 문장>`), 환불 줄 단추는 금액 · 결제 id 로 읽힌다(`lineFor`). `ManualResolveDialog` 의 막힌 확인은 `aria-disabled` + 이유(`blocked`), 「환불 적기」는 0 원 · 남은 금액 초과(`refundAmountOver`)를 막는다. **새 필수 문구 키**: `admin.manual.refundAmountOver` · `blocked` · `lineFor`.
- 직접 환불이 화면에 보인 환불 가능액(`expectedRefundable`)을 싣는다 - 다른 운영자가 먼저 환불했으면 409 `REFUND_STALE_VIEW`.
- 견본 앱: 운영자 결제 화면이 손 마감 창을 연다. 예약 결제가 같은 보류의 열린 주문(409 `OPEN_ORDER_EXISTS`)을 실패로 말하지 않고 하던 결제를 이어 가라고, 확인 중인 결제는 「확인하고 있어요」로 말한다.

### Changed — 스타터의 뮤테이션도 `quietStatuses` 를 따른다 · 시험 도우미 입구 (2026-12-25)

- 고침: `apps/starter` · `apps/starter-ssr` 의 `createQueryClient` 가 뮤테이션의 `meta.quietStatuses` 를 읽지 않아, 화면이 제자리에서 말하는 오류(API 키 발급의 409 등)가 전역 토스트로도 뜨던 것. 샘플과 같아졌다. 적지 않은 상태 코드는 전처럼 토스트가 뜬다.
- `@skeleton/api-client` 에 그 판정 `isQuietError(error, meta)` 를 더했다. 이미 찍어 간 서비스는 `api-client` 를 올리고 앱의 `createQueryClient.ts` 를 스타터의 것으로 바꾸면 된다.
- 테스트 · 스토리 전용 입구를 더했다: `@skeleton/api-client/testing` 의 `memoryStorage`, `@skeleton/ui/testing` 의 `WithQuery`(`@tanstack/react-query` 는 선택 peer). 패키지마다 있던 사본은 이것을 부른다.
- 바꾸기 전에 확인할 것: `quietStatuses` 를 적은 뮤테이션과 `useCreateApiKey` · `useRevokeApiKey` · `useRevokeAdminApiKey` 를 쓰는 **앱의 자기 화면**이 그 오류를 직접 그리는가. 토스트에 기대고 있었으면 이제 아무 말도 안 나온다.
- 패키지를 복사해 쓰는 서비스는 `ui` · `api-client` 를 함께 올리고 `pnpm install` 로 lockfile 을 맞춘다(테스트 · 스토리가 새 입구를 부르고 `ui` 의 peer 가 바뀌었다).
- `@skeleton/*/testing` 은 테스트 · 스토리 파일에서만 부를 수 있다(ESLint). API 키 만들기 창은 보내는 동안 Esc · × 로 닫히지 않는다 — 한 번만 보이는 토큰을 잃지 않게.

### Changed — 새 프로젝트 검사를 나눠 돌리고 샘플 e2e 의 실패 증거를 남긴다 (2026-12-25)

- `scripts/test-new-project.sh` 에 `--list`(조합 이름) · `--only <조합>` 을 더했다. CI 의 `new-project.yml` · `nightly.yml` 은 조합마다 러너 하나로 나란히 돈다. 통과 줄에 단계마다 몇 초 걸렸는지 적는다.
- 스토리집과 패키지가 레시피 첫 예와 바이트까지 같은 조합은 `pnpm test:stories` 를 다시 돌리지 않는다(다르면 스스로 돈다). `storybook:build` 는 그대로 돈다.
- 읽기만 하는 검사(`tokens:check` · `capabilities:check` · `format:check` · `lint` · `typecheck`)는 한 조합 안에서 나란히 돈다.
- 샘플 e2e 가 실패하면 화면 사진 · HTML · 콘솔 · 요청 목록(상태 코드 · 끝나지 않은 요청)과 개발 서버 로그를 `apps/sample/logs/e2e/` 에 남기고, 야간 CI 가 올린다. `emailRequired.e2e.ts` 는 앞 걸음이 실패하면 그 묶음의 남은 걸음을 건너뛴다.
- 고침: 의존 검사(`tests/support/workspaceRules.ts`)가 토큰 생성기의 Dart import 문자열을 npm 의존으로 읽어 찍은 프로젝트의 `pnpm test` 가 실패하던 것.

### Added — 디자인 토큰의 Flutter 출력 (2026-12-25)

- `pnpm tokens --dart <파일>` 이 `tokens.json` 의 의미 · 부품 토큰을 Flutter 용 Dart 파일로도 쓴다. `pnpm tokens:check --dart <파일>` 은 어긋남을 잡는다. 플래그를 주지 않으면 전과 같다. 나오지 않는 것과 까닭은 `packages/tokens/README.md`.
- 고침: 토큰 생성기의 경로 옵션이 절대 경로도 받는다(전에는 `root` 뒤에 붙었다).

### Changed — 샘플 앱 화면 나눠 받기 (2026-12-25)

- `apps/sample` 의 첫 JS(gzip)가 497.4 → 378.0 kB, 첫 CSS 가 25.5 → 20.6 kB. 운영자 화면 · 결제(응원 · 구독) · 게시판 · 노트 상세(영상)를 열 때 받는다. 주소 · 문구 · 권한은 그대로다.
- 운영자 화면 파일은 권한이 있는 사람만 받는다. 라우트는 `routes/adminRoutes.tsx`, 화면 묶음은 `routes/adminPages.ts`, 운영자 호출 · 문구는 영역마다 `admin.ts`(`rewards` · `booking` · `reviews` · `workspace` · `apiKeys`)로 옮겼다 — 사용자 화면이 부르는 `api.ts` · `labels.ts` 에 섞어 두면 첫 묶음에 남는다.
- `@skeleton/payment` · `@skeleton/board` 의 `package.json` 에 `sideEffects`(CSS 만)를 선언했다.
- 배포 뒤 열려 있던 탭이 사라진 옛 화면 파일을 부르면 새 판으로 다시 연다 — `main.tsx` 의 `installStaleChunkReload` 에 가려던 주소(`app/intendedHref.ts`)를 넘긴다. 넘기지 않으면 떠나려던 폼이 다시 열린다. 화면을 나누는 서비스는 이 줄도 같이 가져간다.
- `createChunk` 가 못 연 파일의 원인을 콘솔에 남긴다.
- 이 배선을 본떠 쓰는 서비스는 `ui` · `payment` · `board` · `app-control` 을 함께 올려야 한다.

### Changed — 나눠 받는 화면 부품 공용화 (2026-12-25)

- `@skeleton/ui/router` 에 `createChunk` · `ChunkPage` · `useMounted` 를 더했다(auth 안쪽에 있던 것을 올림). 파일을 못 받은 화면은 `LoadState` 로 그려 「다시 시도」 단추가 알림 안에 놓인다.
- 고침: 연결 콜백(`/account/link-callback`)에서 계정 설정으로 넘어갈 때 화면이 죽던 것. `ChunkPage` 가 묶음이 바뀌면 앞 묶음의 결과를 버린다.
- 고침: 연결 콜백은 인가 코드를 쓰기 전에 설정 파일까지 받는다 — 못 받으면 코드가 남은 채로 다시 시도할 수 있다.
- 패키지를 복사해 쓰는 서비스는 `ui` · `auth` 를 함께 올려야 한다.

### Changed — 로그인 화면 나눠 받기 · returnTo 강화 (2026-12-25)

- `createAuthRoutes` 의 계정 설정과 소셜 콜백 둘은 열 때 받는다. 첫 JS(gzip)가 스타터 229.4 → 213.9 kB, SSR 스타터 213.2 → 197.6 kB. 인자 · 경로 · 화면 · 문구는 그대로다. 파일을 못 받으면 그 자리에 「다시 시도」가 나온다.
- `@skeleton/auth` 의 `package.json` 에 `sideEffects`(CSS 만)를 선언했다 — 이것이 없으면 나눈 화면이 첫 묶음에 남는다.
- 고침(보안): `safeReturnPath` 가 퍼센트로 숨긴 바깥 주소(경로 맨 앞의 `%2f` · `%5c` · `%09` · `%0a` · `%0d`)를 거절한다. 쿼리 · 해시 · 한글 경로 · 경로 중간의 `%5C` 는 그대로 지나간다.
- `useRestoreFocus` 를 `@skeleton/ui` 로 옮겼다(auth · legal 의 사본을 지움). 비밀번호 찾기 · 아이디 찾기 화면은 안쪽 틀 하나를 쓴다(공개 이름은 그대로).
- 패키지를 복사해 쓰는 서비스는 `ui` 를 함께 올려야 한다.

### Changed — 되풀이되던 도우미를 하나로 (2026-12-25)

- `@skeleton/ui` 에 `mergeLabels` · `formatMoney` · `LoadState`, `@skeleton/api-client` 에 `isToolOff` 를 더했다. 패키지마다 있던 사본은 이것을 부른다 — 공개 이름과 화면 글자는 그대로다.
- 운영 화면 · API 키 화면에 문구를 `undefined` 로 주면 기본 문구가 지워지던 것을 고쳤다(기본 문구가 남는다).
- 패키지를 복사해 쓰는 서비스는 `ui` · `api-client` 를 함께 올려야 한다.

### Added — 링크 모양 단추 (2026-12-22)

- `@skeleton/ui/router` `LinkButton`: `Button` 모양의 라우터 링크(샘플 앱 안에 있던 것을 올렸다, `size` · `aria-label` 추가). Patterns 「Dashboard page」의 손볼 것 줄은 이 링크를 쓴다.

### Added — 대시보드 짜임 부품 (2026-12-22)

- `@skeleton/ui` `Split`: 판 하나를 세로 hairline 으로 나눈다(`columns` 비율). 판이 좁으면 위아래로 쌓인다.
- `@skeleton/ui` `StatGroup`: `Stat` 여러 개를 상자 없이 한 줄에(넘치면 줄바꿈).
- `@skeleton/ui` `StackedBar`: 부분/전체 비율 막대 + 숫자 범례(기본 천 단위 구분, `formatValue` 로 바꿈).
- Patterns 「Dashboard page」: 손볼 것 표, 나눈 판, 나란한 판 둘의 짜임으로 다시 짬(숫자 4칸 · 알림 카드는 없어짐).
- 바꿈: 면(`Card` · `SectionCard` · `Split`)의 기본 그림자를 없앴다(`component.card.shadow` = `none`, 테두리만). `SectionCard` 의 `aside` 링크는 밑줄 · 굵기 600.
- 고침: `SectionCard` 가 옆 칸에 맞춰 키가 늘어날 때 제목과 본문 사이가 벌어지던 것.

### Changed — 단추 기본값 (2026-12-22)

- 마우스 기본 높이 36px · `sm` 32px(전에는 44 · 36), 터치는 모두 44px. `AdminShell` 안의 32 · 28px 는 그대로고, 틀 안의 기본 크기 단추도 터치에서 44px 가 됐다.
- `secondary`: 진한 테두리 상자 대신 옅은 테두리 + 옅은 면. `--button-quiet-hover-bg` 는 그 면보다 한 단계 진하다. 글자 굵기 650 → 600(`primary` 포함).
- 움직임 줄이기 설정에서는 단추 전환을 끈다.
- 한 줄 입력칸 높이 38 → 36px(기본 단추와 같은 줄). 라이트 보조 글자(`--text-muted`) `#69706c` → `#646b67` — 보조 단추 면 위에서도 AA.
- 필터 줄 문구 · 줄 버튼 이름을 찾는 앱 테스트: 검색칸 없는 `FilterBar` 는 `role="form"`, 가운뎃점으로 잇던 기본 문구는 쉼표로 바뀌었다.

### Changed — UI 검사 반영 (2026-12-22)

- `ghost` 단추 테두리는 새 부품 토큰 `--button-ghost-border`(`border-strong`)를 쓴다 — `secondary` 의 옅은 테두리를 따라가지 않는다.
- 단추 모양 링크(`OrderList` 내역 링크 · 결제/보상 운영 표의 줄 링크 · 샘플 `LinkButton`)와 `CopyButton` · 쪽 이동 · 탭 · 접는 카드 머리는 단추 토큰의 색 · 모서리 · 높이(마우스 36/32, 터치 44)를 읽는다.
- 터치에서는 어드민 밖에서도 입력칸 · 셀렉트가 44px.
- **동작 변경(표)**: 칸은 낱말 단위로만 줄을 바꾼다. 이메일 · ID 열은 `TableColumn` 의 `wrap: 'anywhere'` 를 켠다. 끝 정렬 열과 `wrap: 'nowrap'` 열은 줄을 바꾸지 않는다.

- `base.css`: 링크 · 단추 · `summary` 의 기본 키보드 포커스 링.
- `SectionCard` 안의 `Table` 은 테두리 · 바탕 · 머리 띠를 겹치지 않는다. 표 머리 글자 굵기 700 → 600.
- 어드민 기본 문구의 가운뎃점 이음을 쉼표로(app-control 스위치 수정자, dashboard 적재 시각, payment 가격 확인 창, rewards 수여 결과).
- `Stat`: 그림자를 없애고, `SectionCard` 본문 안에서는 테두리 · 바탕 없는 칸이 된다(카드 안 카드 제거).
- `Stat` 숫자: 새 서체 토큰 `--numeric`(시스템 서체) · 굵기 700 → 600, 숫자는 `--text-strong`. `tone='warning'` 만 숫자를 경고 글자색(`--amber`)으로 칠하고, `accent` 는 검정 그대로다(상태 점 없음). `label` 은 `ReactNode`.
- 어드민 부품과 결제 수단 표시(`cardDisplay` · `adminMethodDisplay`)의 가운뎃점 이음을 쉼표 · 괄호 · 별도 칸으로. **호환 깨짐**: 이 문구를 글자로 찾는 테스트는 고쳐야 한다(「카카오페이, 토스 경유」, 「59,000원 (연간)」).
- 앱의 글자 화살표를 `backIcon` · `Icon`(`chevron-right` 추가)으로. 돌아가기 링크의 이름에서 「← 」 가 빠진다(**호환 깨짐**: e2e 선택자).
- `AdminAccountsTable` 줄 메뉴 이름 「○○ ⋯」 → `labels.adminRowMenu`(「○○ 더보기」 · `More for ○○`). **호환 깨짐**: 선택자, 그리고 `AuthLabels` 를 통째로 만드는 코드는 키를 더해야 한다.

### Added — `@skeleton/ui` 어드민 부품 (2026-12-22)

- `Icon` · `AdminShell` · `FilterBar` · `DescriptionList` · `DetailLayout`.
- `Table captionHidden`, `Button icon`, `PageHeader badge`(+ 돌아가기 꺾쇠), `Field labelHidden`.
- 촘촘한 높이는 `AdminShell` 안에서만: 마우스에서 단추 · 입력칸 32px(작은 단추 · ⋯ 는 28px), 터치에서 44px. 틀 밖의 기본 높이는 위 「단추 기본값」을 따른다.
- 바뀐 모양: `⋯` 는 SVG.
- `RowMenu` 기본 `⋯` 는 테두리 · 바탕 없는 32px 아이콘 단추(틀 안 28px, 터치는 누르는 영역만 44px)다. 위 줄의 `⋯` 높이를 대신한다. `trigger` 를 넣은 단추는 상자 모양 그대로이고 높이는 `--button-height` 를 따른다.
- Patterns 「Admin shell」(`apps/storybook/src/patterns/AdminShellPage.stories.tsx`).

### Changed — 어드민 재디자인 토큰 (2026-12-22)

- 새 의미 토큰 `border-field`(입력칸 경계 3:1) · `border-subtle`(표 가로줄), 새 부품 토큰 `button.height*` · `field.height` · `table.*` · `admin-shell.*`(`control-height*` 포함). `field.border` 는 `border-field` 를 가리킨다.
- `--shadow`(떠 있는 면) 가 더 작고 또렷해졌다.
- 브랜드 색 덮는 법을 `docs/design-tokens.md` 에 적었다(`--teal` 하나).

### Changed — 어드민 화면을 공용 부품으로 다시 배치 (2026-12-22)

- `ui` `Table`: 줄을 세로 가운데로 맞추고, 폰 폭(40rem 이하)에서는 줄마다 카드처럼 쌓아 열 이름을 함께 보여 준다.
- `auth`: 계정 · API 키 검색 줄을 `FilterBar` 로, 계정 표에 아바타, 역할 삭제는 줄 메뉴로. 아이디 찾기는 Enter 로 보낸다(「Find」 단추 없음). `locale` prop 추가.
- `job-queue` · `inquiry`: 목록은 `FilterBar`, 상세는 `PageHeader` + `DetailLayout` + `DescriptionList`. `back` prop 과 `detail.facts` 문구 추가.
- `payment`(admin): 결제 목록의 조건 줄을 `FilterBar` 로, 결제 한 건은 상세 틀로. `AdminOrderPanel` 에 `back` prop. 환불 · 이력 소제목이 h2 가 됐다.
- `rewards`(admin): 필터 줄을 `FilterBar` 로, 쿠폰 상세를 상세 틀로, 표 줄의 「회수」를 줄 메뉴로. 라벨 `couponDetail.details` 추가.
- `ui` `FilterBar`: `search` 에 `hint`(`aria-describedby` 로 연결) · `autoComplete` · `spellCheck`. 필터 줄 안 단추 높이를 칸 높이에 맞춤.
- `moderation`(admin): 대상 필터 줄을 `FilterBar` 로. `app-control`(admin): 입력 줄 정렬.
- `reviews` · `notifications` · `screening` · `workspace`(admin): 거르기 · 검색 줄을 `FilterBar` 로. 리뷰 큐의 「숨기기」는 줄의 ⋯ 메뉴 안으로. 공지 상세는 `PageHeader` 배지 + `DetailLayout` + `DescriptionList`. 필터 라벨은 화면에서 숨고 접근 이름으로 남는다 — 앱 테스트가 `getByLabelText` 로 찾던 곳은 `getByRole` 로 바꿔야 할 수 있다.
- `DetailLayout` 옆 칸의 `DescriptionList` 는 이름을 값 위에 쌓는다. 숨긴 필터의 「전체」 옵션은 무엇의 전체인지 적는다(「상태 전체」·`All statuses`) — 이 문구로 옵션을 찾는 앱 테스트는 바꿔야 한다.
- `PageHeader` 의 돌아가기 꺾쇠는 `backIcon` 을 켠 때만 그린다(「← …」 를 넘기던 화면에 화살표가 두 번 나오지 않게).
- 표 칸 위아래 여백 기본값은 `space-md` — 촘촘한 `space-sm` 은 `AdminShell` 안에서만. `Avatar` 에 `alt=""` 를 주면 머리글자도 장식으로 숨긴다.
- 토큰 범위 덮기: `component.<부품>.$extensions.skeleton.scope` → `tokens.css` 의 `[data-…]` 블록(`AdminShell` 의 촘촘 높이 · 강조 바탕이 이것을 쓴다). 부품 CSS 에서 `--변수` 를 선언하지 않는다.
- 틀 밖 터치 화면의 `FilterBar` 단추 높이 44px, 폰 메뉴를 연 채 창을 넓히면 서랍이 닫힌다, 틀 안 강조 바탕(10%) 위 글자 대비 여유.
- 어드민 상세(`AdminOrderPanel` · `AdminJobDetail` · `AdminInquiryDetail` · `AdminBroadcastDetail`)는 자기 머리(`PageHeader`, h1)를 그린다 — 앱은 머리를 덧대지 말고 `back` 을 넘긴다(`AdminBroadcastDetail` 에 `back` 추가). 아이디 찾기의 「찾기」 제출 단추는 그대로 둔다.
- 줄 ⋯ 메뉴의 읽히는 이름은 줄을 가리킨다(「○○ 더보기」). **라벨 호환 깨짐**: `reviews` `queue.hideFor` → `rowMenu`, `rewards` `badgeAwards.revokeFor` · `coupons.revoke` · `couponDetail.issuedList.revoke` → `rowMenu`, `coupons.revoking` 추가. 쿠폰 회수 중 표시, 잠긴 역할의 지우기 이유를 메뉴 항목에서 읽는다.
- `rewards`(admin) 초대 내역의 「표시」 필터 첫 옵션은 새 키 `referrals.allFlags`(「표시 전체」). 어드민 상세의 `back` 은 글자 링크로 넘긴다(꺾쇠가 테두리 단추 밖에 붙지 않게, 샘플이 그렇게 한다).
- 어드민 상세의 로딩 · 오류(쿠폰 상세는 없음 상태도) 화면에도 `back` 이 남는다. `ui` 에 `PageBack` 추가.
- `ui`: `CopyButton` 에 `aria-label`, `AdminShell` 에 함수형 `switcher`(`({ close }) => …`) · `AdminNavItem.external` · `externalLabel`, `FilterBar` 는 `search` 가 없으면 `role="search"` 를 붙이지 않는다, `Table` 칸의 긴 낱말은 칸 안에서 꺾이고 한국어는 낱말 단위로 줄을 바꾼다.
- `auth`(admin) 역할 줄 메뉴 이름이 `○○ ⋯` → `rowMenu`(`More for ○○` · 「○○ 더보기」). **호환 주의**: 옛 이름으로 단추를 찾던 앱 테스트는 바꿔야 하고, `AdminRolesLabels` 전체를 직접 채우는 앱은 `rowMenu` 를 더한다.

### Fixed — `@skeleton/ui/router` `useUnsavedGuard` 의 `allowLeave` (2026-12-22)

- `allowLeave()` 가 계속 켜져 있지 않다 — 화면(pathname)이 바뀌거나 `unsaved` 가 `false` 가 되면 풀린다. 탭 닫기 경고도 `allowLeave` 를 따른다.

### Fixed — `@skeleton/ui` `closeOnBack` 의 칸 거두기 (2026-12-22)

- 코드로 닫을 때 주소 · 라우터 key 가 쌓을 때와 다르면 `history.back()` 을 부르지 않는다(방금 옮긴 화면을 되돌리지 않는다).
- 아래 창만 닫고 다른 화면으로 옮긴 뒤 남은 대기 리스너가 새 화면의 창까지 닫던 것을 고쳤다.

### Changed — `@skeleton/video` 대기열의 `move(id, to)` 뜻이 바뀜 (깨지는 변경) (2026-12-22)

- **`to` 는 이제 재생 순서(`order`)가 아니라 보이는 목록(`list`) 안의 자리다.** 섞기 중에는 목록만 옮기고 트는 순서는 그대로다(전에는 트는 순서를 옮겼다). `order` 로 목록을 그리던 화면이 `move` 를 쓰면 `usePlayQueue().list` 로 그리도록 바꾼다.
- `add(item, "next")` 는 보이는 목록 자리를 옮기지 않는다(없던 곡만 끝에 붙는다). 트는 순서에서만 지금 곡 바로 뒤로 간다.
- 섞기 중 `add(item)` 한 곡은 트는 순서에서 지금 곡 뒤 아무 자리에 들어간다(전에는 맨 끝).

### Added — `@skeleton/video` 곡 사이 끊김 없는 재생 · 진행 막대 이어 그리기 (2026-12-22)

- `PlayQueueProvider` 가 `<audio>` 둘을 번갈아 쓴다. 곡이 끝나기 5초 전부터 다음 곡을 쉬는 쪽에 미리 받아 두었다가 바로 튼다. 설정은 필요 없다.
- `usePlayQueue()` 에 `list`(보이는 목록 순서) · `upNext` · `upPrev` 를 더했다.
- `QueueProgress` 는 재생 중 다음 값까지를 선형으로 이어 그린다.

### Added — `@skeleton/ui` `Dialog`·`Drawer` 의 `closeOnBack` (2026-12-22)

뒤로 가기가 페이지 대신 맨 위 창을 닫는다. 기본 끔.

### Added — `@skeleton/ui` `NumberStepper` · `FilterChip` · `ChoiceGroup variant="segmented"` (2026-12-22)

숫자 − 값 + (`decreaseLabel`/`increaseLabel`, 기본 영어), 목록 거르기 알약, 좁은 자리용 알약 모양 선택 묶음.

### Added — `@skeleton/legal` 동의 화면의 추가 필수 확인 줄 (2026-12-22)

`labels.extraRequired`(예: 나이 확인)를 주면 가입 동의 자리와 처음 동의 화면에 필수 체크 한 줄이 생긴다. 기본은 없음. 화면에서만 막고 서버에는 보내지 않는다.

### Added — `@skeleton/ui/router` `useUnsavedGuard` (2026-12-22)

저장 안 한 변경이 있으면 화면 안 이동을 막고(`blocker`) 탭 닫기 · 새로고침에는 브라우저 경고를 띄운다. `react-router-dom` 은 선택 peer 의존.

### Added — `@skeleton/auth/in-app-browser` 인앱 브라우저 바깥 열기 (2026-12-22)

카톡 · 라인은 바깥 브라우저 주소로, 안드로이드의 이름 있는 앱은 intent 로 넘기고, 못 여는 곳은 `'banner'`. `openInExternalBrowser(window, { appUaMark? })` 를 앱이 부를 때만 동작한다.

### Added — `useNewBuild` · `appBuild()` 새 웹 버전 감지 (2026-12-22)

`@skeleton/app-control/vite` 의 `appBuild()` 가 빌드 번호(`__APP_BUILD__`)와 `version.json` 을 내고, `@skeleton/app-control/deploy` 의 `useNewBuild` 가 화면이 다시 보일 때 · 주기마다 견준다. 기본 앱에는 연결하지 않았다.

### Added — `@skeleton/app-control/deploy` 옛 조각 파일 실패 시 새로고침 (2026-12-22)

- `installStaleChunkReload()`: 배포 뒤 열려 있던 탭이 사라진 조각을 부르면(`vite:preloadError`) 1분에 한 번만 새로고침한다. 돌려주는 `{ quiet(task), uninstall }`(`quiet` 는 미리 받기) · `reloadOnceForNewVersion` · `isChunkLoadError`. 다른 앱에서 검증. 앱이 부를 때만 동작한다.

### Added — 4xx 는 재시도하지 않는다 · 직전 `/me` 로 첫 칠 (2026-12-09)

- `@skeleton/api-client` `retryUnlessClientError` — 앱들(`starter` · `starter-ssr` · `sample` · `workbench`)의 쿼리 기본 `retry` 가 4xx 는 멈추고 그 밖은 3번까지. `@skeleton/auth` `createMeCache`(저장소 주입 · 입구별 키 · 빈 답 미저장) + `sample` 의 `useMyProfile` 이 직전 `/account/me` 로 먼저 그리고 새로 받는다(오류 · 로그아웃 · 401 · 계정 전환 때 비움).

### Added — 레포 스킬 `fast-first-paint` (2026-12-09)

- `.claude/skills/fast-first-paint/SKILL.md` — 첫 화면을 데이터 없이 틀부터 그리고(`Skeleton` 하나 공유), 구역마다 따로 채우고, 요청 · lazy 청크를 병렬로, 4xx 는 재시도 · 토스트 없이, 첫 묶음은 가볍게. 짝은 kotlin-skeleton 의 `cold-start`.
- `scripts/new-project.sh` 가 `.claude` 중 `skills/` 만 새 프로젝트로 가져간다.

### Added — `@skeleton/ui` IconToggle · FilePicker compact (2026-12-08)

- `IconToggle`(노브에 상태 그림이 얹힌 슬라이드 스위치, `tone="duo"` 로 낮/밤 쌍 — 글자 라벨이 없는 조작용)과 `FilePicker` 의 `compact`(큰 끌어놓기 상자 없이 버튼 하나, `title` 생략 가능)를 더한다.

### Changed — `@skeleton/inquiry/admin` 답장 확인 · 원문 보기 권한 (2026-12-07)

- 답장은 「보내기」 뒤 확인 창을 한 번 거친다(`labels.detail.reply.confirm`). `INQUIRY_PERMISSIONS.reveal`(`inquiry.reveal`) — `can` 이 거절하면 「보기」가 숨는다(기본 모두 허용). 상세는 `id` 가 바뀌면 원문 · 답장 초안 · 오류를 비운다. 정의 목록의 `dd` 에 짝 `dt`(`labels.detail.account`)를 맞췄다.

### Added — 문의 · 작업 큐 운영 화면 (2026-12-07)

- `@skeleton/inquiry/admin`: `AdminInquiries`(상태 필터 · 쪽) · `AdminInquiryDetail`(본문 · 이메일 「보기」 열람 · 답장 · 처리 표시, 이미 답이 있으면 409 안내) · `InquiryAdminApi`(주입) · `INQUIRY_PERMISSIONS` · `koInquiryAdminLabels`. inquiry 가 `@skeleton/time` 에 의존한다.
- 새 패키지 `@skeleton/job-queue`(`/admin`): `AdminJobs`(상태 · 종류 필터 · 쪽) · `AdminJobDetail`(DEAD 다시 시도, `canRetry`) · `JobAdminApi`(주입) · `koJobQueueLabels`. 백엔드 `job-queue-jdbc` 짝.
- `@skeleton/api-client` `ErrorCodes`: `INQUIRY_ALREADY_REPLIED` · `JOB_NOT_FOUND` · `JOB_NOT_RETRYABLE`.
- 문서: `capabilities.json` · `docs/ui-catalog.md` · 두 패키지 README.

### Added — `@skeleton/notifications/admin` 공지 쓰기 미리보기 (2026-12-07)

- `<AdminBroadcastEditor preview={{ appName, appIcon?, advertisingPrefix?, optOutText? }} />` — 쓰기 칸 옆에 폰 알림 카드(푸시 채널을 고른 경우)와 앱 안 알림함 한 줄을 입력대로 바로 보인다. 광고 종류면 제목 앞 표기와 수신거부 줄 포함. `preview` 를 안 주면 지금과 같다. `BroadcastPreview` 내보냄, 문구 키 `preview` 묶음 추가(`BroadcastAdminLabels` 를 통째로 만드는 앱은 채운다).

### Added — `@skeleton/notifications` 공지 편집기 `allowTest` (2026-12-04)

- `<AdminBroadcastEditor allowTest={false} />` 면 「나에게 테스트」 단추와 광고 테스트 안내를 숨긴다. 기본 `true`(지금과 같음).

### Added — `@skeleton/auth/admin` 「계정 만들기」 (2026-12-04)

- `createAdminAccountsApi(...).create({ email, password })`(`POST /admin/accounts` → 201 + 계정 요약, 권한 `account.create`) · `AdminAccounts` 의 `allowCreate`(기본 꺼짐 — 켜도 `can('account.create')` 일 때만 단추가 보인다) · `onCreated(account)`. 409 · 400 · 403 은 입력창 안에서 말한다. 새 문구 키 `adminCreate*` 5개(`AuthLabels` 를 통째로 만드는 앱은 채운다), `AdminAccountsApi` 에 `create` 가 더해졌다(가짜를 만드는 앱은 더한다).

### Added — `@skeleton/app-control/admin` 운영자 화면 · 회원 목록 줄 연결 (2026-12-04)

- `@skeleton/app-control` 선택 하위 경로 `/admin`: `createAppControlAdminApi(client, { basePath })`(기본 `/admin/app-control`, `state` · `setFlag` · `setMaintenance` · `setPlatform`) · `AppControlAdmin`(점검 모드 · 기능 스위치 켜고 끄기 · 플랫폼별 최소 버전, `can` 으로 잠금) · 훅 · ko/en 문구. 기본값 · 기존 내보내기는 그대로.
- `@skeleton/auth/admin`: `AdminAccounts` · `AdminAccountsTable` 에 선택 prop `rowHref(account)` — 주면 이메일(없으면 아이디 · id)이 그 주소의 링크가 된다. 안 주면 그대로.
- 문서: `capabilities.json` · `docs/ui-catalog.md` · `packages/app-control/README.md`.

### Added — `@skeleton/screening` 금칙어 검수 운영 화면 (2026-12-04)

- 새 패키지 `@skeleton/screening`(+ 선택 하위 경로 `/admin`): 백엔드 `modules/screening` 운영 컨트롤러 짝. `createScreeningAdminApi(client, { basePath })`(기본 `/admin/screening`, 어드민은 `/apps/{id}/…` 접두사 주입), `AdminScreeningTerms`(사전 · 더하기 · 빼기 · 길이 밖 400 안내), `AdminScreeningStats`(일별 표), `AdminScreeningRejections`(거절 기록 · 더 보기), 단추는 `can('screening.manage')` 로 숨김.
- 문서: `capabilities.json` 항목 · `docs/ui-catalog.md` · `docs/repo-map.md` · `README.md` 표.

### Added — `@skeleton/moderation` 신고 운영 화면 (2026-12-04)

- 새 패키지 `@skeleton/moderation`(+ 선택 하위 경로 `/admin`): 백엔드 `modules/moderation` 운영 컨트롤러 짝. `createModerationAdminApi(client, { basePath })`(기본 `/admin/moderation`, 어드민은 `/apps/{id}/…` 접두사 주입), `AdminModerationQueue`(인정 · 기각 · 더 보기), `AdminModerationTargets`(상태 거르기 · 가리기 · 풀기 · 되살릴 수 없으면 풀기 막힘), 단추는 `can('moderation.manage')` 로 숨김.
- `@skeleton/api-client` `ErrorCodes.MODERATION_NOT_RESTORABLE`(서버 `ModerationErrorCode.NOT_RESTORABLE`, 409).
- 문서: `capabilities.json` 항목 · `docs/ui-catalog.md` · `docs/repo-map.md` · `README.md` 표.

### Added — PreviewViewer `initialTouch` (2026-11-25)

- `PreviewViewer` 에 선택 prop `initialTouch` — 만지기를 고르기 전의 시작값(생략하면 지금처럼 꽉 찬 폰일 때만 켠 채). 본문을 스크롤해 읽는 화면은 `true` 로 열어 처음부터 안쪽이 스크롤된다(막이 휠을 틀 이동으로 먹지 않는다).

### Fixed — GA page_view 가 두 번 나가던 것 (2026-12-02)

- `@skeleton/marketing` `createAnalyticsLoader`: `gtag('config', id, { send_page_view: false })` 만으로는 GA 스트림 쪽 자동 설정(향상된 측정)이 page_view 를 한 번 더 보냈다(가리지 않은 주소 · 탭 제목 그대로). `js` · `config` 앞에 전역 `gtag('set', { send_page_view: false })` 를 둬 화면당 한 건만 나간다.

### Added — nginx 컨테이너 배포 레시피 (2026-12-01)

- `deploy/nginx/`(선택): SPA 앱 하나를 이미지 하나로 — `pnpm --filter <APP> build` 한 `dist/` 를 비루트 nginx(`nginx-unprivileged`)가 `$PORT`(기본 8080)에서 준다. 깊은 주소는 `index.html`, `/assets/` 는 1년 immutable, 그 밖은 `no-cache`. 없는 `/assets/` 파일의 404 에는 긴 캐시가 붙지 않는다. 같은 출처 `/api/v1/`(REST · SSE)와 `/ws/notifications`(STOMP WebSocket)만 — 엣지와 같은 범위 — 같은 처리로 `API_UPSTREAM` 에 넘기고(WebSocket 업그레이드 · SSE 버퍼링 끔, https 백엔드는 인증서 확인), 선택 엣지 비밀(`EDGE_SECRET` → `X-Origin-Auth`)을 싣는다. 브라우저가 보낸 비밀 · 클라이언트 주소(`CF-Connecting-IP`) · 나라(`CF-IPCountry`) 헤더는 덮어쓰고, 클라이언트 주소는 `X-Forwarded-For` 의 끝 값. `X-Forwarded-Host` 는 받은 Host, `X-Forwarded-Proto` 는 `FORWARDED_PROTO`(기본 `https`), `X-Forwarded-Port` 는 그 포트(443 · 80)로 다시 쓰고, 브라우저가 보낸 `Forwarded` · `X-Forwarded-Prefix` · `X-Real-IP` 는 지운다. 헤더 이름은 환경변수로 바꾼다(백엔드 쪽 설정은 kotlin-skeleton 의 `skeleton.web.client-ip.*`). `env.envsh` 가 시작 전에 빠진 · 잘못된 설정(경로 붙은 주소 · 잘못된 포트 · 겹치거나 예약된 헤더 이름 · 설정을 깨는 글자)을 막는다. 기존 Pages 워크플로 · 빌드는 그대로.
- 문서: `deploy/nginx/README.md` · `docs/new-project-recipe.md` 8절 · README 「백엔드 연결」 · `docs/repo-map.md`.

### Added — 업로더 WebP 줄여 올리기 (2026-11-25)

- `@skeleton/storage` `createUploader({ webp })`: 정지 이미지를 브라우저에서 WebP 로 줄여 올리는 옵션(`{ maxWidth?: 1600, maxHeight?: 1600, quality?: 82 }`). **기본 꺼짐** — 없으면 지금과 같다. EXIF 회전 반영 · 키우지 않음 · 검증(rules) 전에 변환. GIF · 움직이는 이미지 · 비이미지 · 결과가 더 큰 경우 · 어떤 실패든 원본을 올린다. 인코더 `@jsquash/webp`(wasm)는 동적 import 라 켠 업로드가 처음 변환할 때만 받는다(새 의존).

### Added — dev 서버 검색 색인 금지 (2026-11-22)

- 견본 앱(sample · starter · workbench)의 `vite.config.ts` `server.headers` 와 서버 렌더 스타터 앱의 dev 서버(`server/main.ts`)가 `X-Robots-Tag: noindex, nofollow` 를 단다 — 터널로 연 dev 주소가 검색에 잡히지 않게. 이미 잡힌 주소는 robots.txt `Disallow` 가 아니라 이 헤더로 뺀다(`packages/seo/README.md`).

### Added — 드로어 · 캐러셀 · 움직임 기본 훅

- `@skeleton/ui` `Drawer`: 옆(`right` 기본 · `left`)이나 아래(`bottom`)에서 밀려 나오는 판. `Dialog` 에 `placement` 를 더하고 그 위에 얇게 얹었다(포커스 가두기 · Esc · 닫기 버튼 · 스크롤 잠금은 같은 구현). 판은 덮개를 눌러도 닫힌다(가운데 창은 그대로). 모양은 `--overlay-*` 부품 토큰, 열고 닫을 때 transform 으로 밀려 들어오고 나가며(들어오기 0.25초 ease-out · 나가기 0.2초 ease-in, `@starting-style` + 이산 전환) 움직임 줄이기면 바로. 새 토큰 없음.
- `@skeleton/ui` `Carousel`: CSS scroll-snap 기반 옆으로 넘기는 줄(스와이프는 네이티브 스크롤). 이전/다음 단추(테두리 상자, 처음 · 끝은 `aria-disabled`) · ←/→ 키 · 「n / 전체」 위치 · WAI-ARIA APG carousel(`aria-roledescription` · 슬라이드 `aria-label`). 자동 재생 없음, 한 번에 한 슬라이드 폭. 단추는 button 부품 토큰.
- `@skeleton/ui` 움직임 훅(`motion/`): `useReveal({ index, staggerMs })`(들어올 때 한 번 나타나기 · 차례 지연 `index × staggerMs`, 모양은 `base.css` 의 `[data-reveal]` 0.3초 ease-out) · `useCountUp(target, { durationMs, from, decimals, startOnView })` · `startViewTransition(update)`(API 가 없거나 움직임 줄이기면 `update` 만) · `usePrefersReducedMotion()` · `prefersReducedMotion()`. 모두 움직임 줄이기면 바로 끝 모양이고 서버 · 자바스크립트 전에는 처음부터 보인다. `revealControl` 도 같은 `prefersReducedMotion()` 을 쓴다.
- 새 개발 의존: 루트 devDependencies 에 `jsdom`(훅 단위 테스트 `// @vitest-environment jsdom`).
- 문서: `docs/ui-catalog.md` · `packages/ui/README.md` · `docs/ui-motion-terms.md` 「이 레포」 칸 · `capabilities.json`.

### Added — 부품(component) 토큰 층

부품 모양(모서리 · 바탕 · 테두리 · 그림자 · 흐림 · 채움)을 `tokens.json` 값으로 바꾸는 손잡이. 기본값은 지금 쓰던 의미 토큰을 그대로 잇는 것이라 **화면은 바뀌지 않는다**(부품 CSS 27개의 모든 값이 기본값으로 풀면 이전과 같다).

- `@skeleton/tokens`: 세 번째 층 `component.<부품>.<이름>` → `--<부품>-<이름>`. `$type` 필수, 원시 참조 · 색 날값(`#…` · 색 함수 · 이름 색) 금지, 색은 의미 · 부품 토큰 참조(또는 `none` · `transparent`), 색 아닌 값(모서리 · 흐림)은 날값도 된다. 테마 값 없음. 생성물의 부품 블록은 `:root` 와 모든 `[data-theme]` 컨테이너에 선언된다. 문서 표에 「Component · …」 절이 생긴다.
- 부품 토큰 52개, 계열 13묶음: `button` · `field` · `card` · `overlay` · `shell` · `progress` · `choice` · `switch` · `badge` · `alert` · `tooltip` · `avatar` · `skeleton`.
- `@skeleton/ui`: 부품 CSS 27개가 부품 토큰을 읽는다. 흐림 손잡이(`--button-backdrop` · `--card-backdrop` · `--overlay-backdrop` · `--shell-backdrop`, 기본 `none`)로 `backdrop-filter` 가 생겼다. `--progress-fill` 은 그라디언트도 받는다. 글자색 손잡이 `--button-primary-fg` · `--tooltip-fg`.
- 바뀌는 상속: 부품 토큰은 `:root` · `[data-theme]` 에서 풀린다. 화면 CSS 가 `data-theme` 없이 의미 토큰을 덮던 구역(`.promo { --surface: … }`)은 그 안의 부품에 더는 닿지 않는다 — 구역 테마는 `data-theme` 로 둔다. 부품 토큰은 `tokens.json` 에서 바꾼다.
- 테스트: 토큰 층 셋 · 부품 토큰 규칙 · 생성기 오류 · 유리 면 값이 생성되는지(`tokens.build.test.ts`), 모든 부품 토큰이 부품 CSS 에서 쓰이는지 · 주 버튼 바탕을 칠하면 글자 손잡이도 · 보조 바탕을 칠하면 흐림도 읽는지(루트 `tests/componentTokens.test.ts`), 부품 토큰 바탕 · 글자 짝 AA(`tests/contrast.test.ts`). `tests/affordance.css.test.ts` 의 ChoiceGroup 검사는 부품 토큰 이름으로.

### Added — 미리보기

- `@skeleton/preview`(새 패키지, 실험적): 기기 틀(폰 · 태블릿 세로/가로 · PC) 안 미리보기. `PreviewStage`(무대 — 맞추기 · PC 실제 크기 가로 밀기 · 펴기 · 큰 견본 `maxScale`) · `PreviewViewer`(방문자처럼 크게 보기 — 넓은 결 막대 · 좁은 결 알약/판 · 배율 패드 · 만지기 · 다시 재생 · 새 창, 앱 보기 조건은 `extra`) · `DevicePicker` · `deviceViewport` · `outerSize` · ko/en 문구. 화면은 두 갈래 — iframe 다리(`PreviewFrameBridge`, 앱이 자기 메시지 규약으로 구현)와 같은 번들의 컴포넌트를 바로 그리는 `content`.
- `@skeleton/ui`: `Dialog` 에 `fullScreen`(화면 전체를 덮고 제목 줄 · × 가 없다 — 이름은 보이지 않는 제목).
- `@skeleton/tokens`: 기기 틀 토큰 `--device-bezel` · `--device-base`(색, 라이트/다크)와 `--device-{phone,tablet,desktop}-radius` · `--device-*-screen-radius`(모서리).

### Added — 소리 출력 장치 고르기

- `@skeleton/video`: `usePlayQueue()` 에 `canChooseOutput`(`setSinkId` 지원 여부 - 없으면 메뉴를 숨긴다) · `outputDevice` · `outputDevices` · `setOutputDevice` · `loadOutputDevices`(메뉴 열 때, 이름이 비면 마이크 권한 한 번) · `soundOnFrame`(유튜브 틀 소리는 못 바꾼다). 대기열 `<audio>` · 화면 `<video>` 가 같은 장치로 나오고 새로 붙는 요소에도 다시 걸린다. 고른 장치는 `PlayQueueProvider` 의 `outputDeviceKey` 를 줄 때만 기억·감시한다(안 주면 지금과 같다). 장치가 거절하면 기본으로 돌아가고, 잠깐 빠진 장치는 저장값을 둔 채 다시 나타나면 다시 건다.

### Added — 웹 보상형 광고

- `@skeleton/ads`(새 패키지, 실험적): 웹 보상형 광고(Google Ad Manager GPT rewarded)의 동의 → 재생 → 보상 흐름. `createWebRewardedApi`(`/ads/web-rewarded` 세션 열기 · 보상 요청, `basePath`) · `createRewardedAd`(React 없는 컨트롤러 — 보기는 사용자 손짓 안에서만, 보상 요청은 세션당 한 번, 끝난 뒤 저절로 다시 시작하지 않는다, 하루 상한이면 슬롯을 만들지 않는다) · `useRewardedAd` · `RewardedAdPrompt`(동의 창) · `loadGoogletag`(스크립트 한 번 · 재시도) · `createFakeGoogletag`(로컬 · 시험 · 스토리용, 미디어가 없어 소리가 나지 않는다). README 에 구글 정책 체크(패키지가 지키는 것 / 앱이 지킬 것). 백엔드 `modules/ads-web-rewarded` 짝.
- `@skeleton/api-client`: `ErrorCodes.ADS_WEB_REWARDED_DAILY_LIMIT`(`ADS_WEB_REWARDED.DAILY_LIMIT`).

### Changed

- `@skeleton/storage`: `StoredImage` 의 움짤 영상이 실패하면(`onError`) `display` `<img>` 로 바꿔 그리고, `IntersectionObserver` 가 있으면 화면 밖에서 멈춘다.

### Changed — 소리는 대기열 하나로 · 영상은 음소거로 붙인다 · 자막

- `@skeleton/video`(깨지는 변경): 소리 판이 있는 곡은 영상 모드에서도 소리를 대기열 `<audio>` 가 내고 `VideoPlayer` 의 `<video>` 는 음소거로 그 위에 붙는다(소리 판 없는 곡 · 유튜브는 지금처럼 화면의 재생기가 소리를 낸다). 그래서:
  - `VideoPlayerProps` 에서 `joinSignal` · `preferredMode` · `preferSignal` 이 빠지고 `queueMode`(`playerProps` 가 채운다)가 생겼다.
  - `usePlayQueue()` 에서 `audioStart` · `preferSignal` 이 빠졌다.
  - `AudioHost` 에서 `wake` · `start` · `stop` 이 빠지고 **필수** `setPreferred` 가 생겼다. `status()` 는 모드와 무관하게 대기열이 이 곡의 소리를 쥐고 있으면 값을 돌려준다. `AudioHost` 를 직접 만드는 앱은 고쳐야 한다.
  - `VideoPlayerLabels` 에 **필수** `pictureFailed` · `retry` · `tapToWatch` 가 더해졌다(`defaultVideoPlayerLabels` · `koVideoPlayerLabels` 를 펼치면 된다).
- `@skeleton/video`: `usePlayQueue()` 에 `captions` · `canCaptions` · `setCaptions`(유튜브 자막, 기본 끔) · `retitle(id, title, artist?)` · `update(item)`. 영상이 끝내 붙지 못하면 안내(`pictureFailed`)와 다시 시도(`retry`), 브라우저가 음소거 영상을 막으면 `tapToWatch` 를 보인다.

### Added — 진행 막대 · 음량 · 전체 화면 · 알약 전환 (2026-11-16)

- `@skeleton/video`: `QueueProgress` · `useQueueProgress`(지금 시각 / 길이 + 끌어서 옮기기, 노래 · 영상 · 유튜브 공통) · `usePlayQueue` 에 `currentIndex` · `volume` · `muted` · `setVolume` · `setMuted` · `canSetVolume`(아이폰은 false) · `fullscreen` · `canFullscreen` · `toggleFullscreen`. 음량은 `<storageKey>.volume` 에 따로 저장된다. `QueueStage` · `VideoPlayer` 의 `controls`(기본 켬)로 영상 · 유튜브 자체 조작줄을 끄면 앱 조작줄만 쓸 수 있고, 유튜브에는 같은 모양의 전체 화면 칩이 뜬다. `PlayQueueLabels.seek` 추가.
- `@skeleton/video` `VideoPlayer`: 「영상 / 노래」 전환이 큰 단추 둘에서 작은 알약(접근성 이름은 그대로)으로 바뀌었다. `AudioHost` 에 `registerOutput` · `fullscreen` 이 더해졌다(직접 `AudioHost` 를 만드는 앱은 채워야 한다).

### Changed — 앱 조작줄용 옵션 (2026-11-16)

- `@skeleton/video`(깨지는 변경): `VideoPlayerLabels.qualityHeight` 와 `AudioHost.quality`(`register(target)` 가 `{ reportHeight, release }` 핸들을 돌려준다)가 **필수 필드**로 더해졌다 - 문구 객체나 `AudioHost` 를 직접 만드는 앱은 채워야 한다(`defaultVideoPlayerLabels` · `koVideoPlayerLabels` 를 펼치면 된다). `qualityLabel` · `heightOfSize` · `QualityOption`(`pending` 포함) · `QualityChoice` 를 내보낸다.
- `@skeleton/video`: 화질 — `usePlayQueue` 에 `qualityOptions`(`{ value, height }[]`) · `quality` · `setQuality` · `playingHeight`, 이름은 실제 높이(`자동 (1080p)` · `1080p` · `720p`, 높이를 모르면 `원본`; `labels.qualityHeight` 추가), `PlayerSource` 에 `w` · `h` · `compatHeight`, `controls={false}` 면 화질 칩도 숨는다. 코덱을 모르면 「원본」도 화질 목록에 낸다. 버그 수정: hls.js 가 스트림을 붙이며 끊은 `play()`(`AbortError`)를 「틀 수 없다」로 보고해 영상 전환 · 화질 변경 · 영상 먼저 시작이 멈춘 채 남던 것.
- `@skeleton/video`: `controls={false}` 면 무대 위 전체 화면 칩도 빠진다(`VideoPlayer` · `YoutubeStage`; 유튜브 칩은 없어졌고 `YoutubeStage` 의 `labels` prop 도 뺐다). 대상 등록(`canFullscreen` · `toggleFullscreen`)은 그대로. `QueueStage` · `VideoPlayer` 에 `modeToggle`(기본 켬) 추가, `ModePill` 공개, `usePlayQueue().canAudio` 추가, `setPreferred` 가 재생 중인 `VideoPlayer` 를 실제로 전환한다(`preferredMode` prop). 유튜브 `playerVars` 에 `iv_load_policy=3` 추가(`rel=0` 은 이미 있다).

### Added — 재생 대기열 · 작은 재생기 (2026-11-16)

- `@skeleton/video`: `PlayQueueProvider`(앱 최상단) · `usePlayQueue` · `MiniPlayer` — 목록 · 현재 곡 · 이전/다음 · 끝나면 다음 · 반복(하나/전체) · 셔플 · 「다음 곡」 목록(추가 · 빼기 · 순서 바꾸기), 상태는 이 기기에 저장(앱이 키를 정함)하고 새로 고침 뒤 복원한다. 노래 모드는 Provider 가 쥔 `<audio>` 하나를 곡마다 다시 써서 화면이 꺼진 채로도 다음 곡으로 넘어간다. `VideoPlayer` 는 `audioHost`(`usePlayQueue().playerProps`)로 그 요소를 빌려 쓴다. 지금 틀 수 없는 곡(소리 판 없는 영상 · 화면이 꺼진 때의 유튜브)은 건너뛰고, 건너뛸 곡뿐이면 멈춘다. 문구 `defaultPlayQueueLabels` · `koPlayQueueLabels`(`VideoPlayerLabels` 는 그대로).
- `@skeleton/video`: 유튜브 항목(`kind: "youtube"`) — `QueueStage` · `YoutubeStage`(IFrame Player API, 영상으로만). API 스크립트는 유튜브 항목이 처음 나올 때만 불러오고, 노래 모드이거나 화면이 꺼진 채 차례가 오면 건너뛰며, 끝 · 오류(모든 `onError` 코드 · 스크립트 로드 실패)는 묻지 않고 다음 곡으로 간다. 건너뛸 곡뿐이면 멈춘다.
- `@skeleton/video`(대기열 보강): 사용자의 영상/노래 선택이 대기열 선호로 남아 곡이 바뀌어도 유지된다(`preferred` · `setPreferred`). 큰 화면의 재생기가 대기열이 이미 소리로 틀고 있는 곡을 이어받고(`audioHost.status()`), 소리 판 없는 영상 차례에는 `autoStart` · `startSignal` 로 저절로 틀며 실패(`onFailed`)는 다음 곡으로 간다. 시작 손짓에서 대기열 `<audio>` 를 깨워 두고 `play()` 거절은 「틀고 있지 않음」으로 바로잡는다. 엔진이 붙은 곡 id 를 기억해 지워진 곡을 이어 틀지 않는다. 잠금화면은 재생기 · 대기열 중 나중에 묶은 쪽이 남는다. 유튜브 플레이어는 준비된 뒤에야 조작하고(준비 15초 무응답 · 손짓 없는 자동 재생 차단은 틀고 있지 않음으로 보고) 저장값의 중복 id 를 거른다. 순수 함수(`reduceQueue` 등)는 공개 export 에서 뺐다(타입 · `PlayQueueProvider` · `usePlayQueue` · `MiniPlayer` · `QueueStage` 만).
- `@skeleton/video`(대기열 마무리): 큰 화면이 hls.js 로 틀던 소리를 이어받을 때 인스턴스를 걷지 않는다 · 이미 그려진 재생기가 대기열이 새로 시작한 소리를 이어받는다(`joinSignal`) · 영상 모드의 큰 화면이 작은 재생기 · 잠금화면의 재생/일시정지를 따른다(`followPlaying`) · 시작하자마자 못 틀어 멈춘 뒤 `playing: true` 로 덮어쓰지 않는다 · 유튜브 오류가 먼저 오면 준비 감시를 끈다.
- `@skeleton/video`(hls.js 기기 수정): `PlayerSource.codec?`(원본 단 코덱 문자열, `VideoPlayback.codec` 과 같은 모양)를 받는다 - 모르면 이 기기가 원본을 틀 수 있는지 판별하지 않고 일단 틀어 보며(주소 묶음만 준 앱이 크롬에서 「영상 준비 중」 · 영상 전환 불가가 되던 것), 실패하면 기존대로 다음 걸음. 대기열의 `<audio>` 는 hls.js 가 스트림을 붙이면서 먼저 건 `play()` 가 지워져 멈춘 채 `playing: true` 로 남던 것을 메타데이터가 오면 다시 건다(손짓으로 곡을 골라 큰 화면으로 넘어간 크롬에서 재생이 안 되던 문제). 네이티브 HLS 가 아닌 기기에서는 요소를 재생 목록 주소로 깨우지 않는다.

### Added — 영상 / 노래 전환 · 잠금화면 · 전체 화면 (2026-11-16)

- `@skeleton/video` `VideoPlayer`: 재생 허가에 소리 판(`audio`)이 있으면 「영상 / 노래」 전환(같은 시각 · 같은 재생 상태로 잇고, 노래 모드는 영상 조각을 받지 않는다 · 소리 판 실패 시 안내 한 줄과 함께 영상으로), `initialMode`, `title`, `autoAudioWhenHidden`(기본 꺼짐 — 화면이 꺼지면 같은 시각의 소리 판으로, 아이폰 시뮬레이터 실측 방식), Media Session(재생 · 일시정지 · 이동, `onPrevious`/`onNext` 가 있으면 이전/다음만 · 없으면 ±10초), 전체 화면 단추(틀 `requestFullscreen` · 아이폰 `webkitEnterFullscreen`, 노래 모드에선 숨김), `onEnded` · `onModeChange` · `onPlayingChange`.
- `@skeleton/video`: 입력을 `PlayerSource = { src, audio?, poster?, compat?, hls? }`(`source` prop)로도 받는다 — 서버 허가 없이 같은 출처 주소를 트는 앱용. `playerSourceOf(grant)`. `VideoPlayback.audio?: string | null`. `attachSource` 가 `<audio>` 에도 붙는다.
- 공개 타입은 `PlayerSource`(DOM 의 `MediaSource` 와 이름이 겹치지 않게) · `playerSourceOf`.
- 문구(`VideoPlayerLabels`)에 `playNoLength` · `mode` · `modeVideo` · `modeAudio` · `audioFailed` · `fullscreen` 이 늘었다 · `playAudio` · `exitFullscreen`(영어 · 한국어). 문구 객체를 통째로 직접 채운 앱은 이 키를 더해야 한다(`{ ...defaultVideoPlayerLabels, … }` 쓰는 앱은 그대로).

### Added — 재배포 없이 끄고 켜기: 점검 화면 · 스위치 읽기 · 새 버전 안내 (2026-11-16)

- `@skeleton/app-control`(백엔드 `modules/app-control` 짝): `createAppControlApi`(`GET /app/config`) · `useAppConfig`(창에 돌아오면 다시 읽고 점검 중엔 주기적으로, 모듈이 없는 백엔드의 404 는 다시 묻지 않는다) · `useFeature`(클라이언트에 보이는 스위치) · `appStateOf`(점검 > 강제 > 권장) · `AppControlGate`(점검 화면 · 닫을 수 없는 새로고침 화면 · 닫을 수 있는 띠). 버전은 숫자 칸으로 비교한다(`1.10` > `1.9`).
- `@skeleton/app-control`: 어느 호출이든 `503 APP_CONTROL.MAINTENANCE` 를 받으면 게이트가 설정을 바로 다시 읽는다(`watchMaintenance` · `isMaintenanceError`), `AppControlGate` 에 `bypass`(운영자 화면은 점검 화면 밖), 스토리(점검 · 강제 · 권장 · 닫기 · bypass) + `docs/ui-catalog.md` 줄. 배포 스크립트 예시는 `PATCH`(PUT 은 통째 덮어쓰기).

### Added — 사용자 기기의 오류를 서버로 보내는 보고처 (2026-11-16)

- `@skeleton/api-client`: `ErrorReporter` 인터페이스 + `createErrorReporter`(백엔드 `alert` 모듈의 `POST /api/v1/client-errors` 로 — 마지막 API 요청의 traceId · 화면 경로 · 앱 버전 · 접힌 횟수를 싣는다) + `installGlobalErrorReporting`(`window` 의 `error` · `unhandledrejection`, 페이지를 떠날 때 `flush`) + `noopErrorReporter`. 같은 오류는 60초 창 안에서 첫 건만 보내고 반복은 접는다(`count`), 페이지당 20건 상한, 전송 실패 · 오프라인은 삼키고 버린다(큐 없음). `ApiClient.lastTraceId()` 가 늘었다(호환: 메서드 추가). 나중에 Sentry 로 바꿀 때는 같은 인터페이스를 구현한 객체를 꽂는다.
- `@skeleton/ui` `ErrorBoundary`: 선택 prop `reporter` — 잡은 렌더 오류를 컴포넌트 스택과 함께 보고처로(던져도 fallback 은 그대로 뜬다).
- `apps/starter`: `createAppErrorReporter`(`VITE_ERROR_REPORT=true` 일 때만 켜짐 — 백엔드 `skeleton.alert.client-errors.enabled=true` 와 함께, 둘 다 기본 꺼짐 · `VITE_APP_RELEASE` 앱 버전)를 `main.tsx` 에서 `ErrorBoundary` 와 전역 핸들러에 연결했다.

### Added — 앱에서 「웹 결제」로 넘어온 사람의 착지 (2026-11-09)

- `@skeleton/marketing`: GA `page_location` 에서 떼는 이름에 `handoff` 를 더했다(앱 → 웹 결제 로그인 코드).
- `@skeleton/auth`: `WebHandoffGate` · `WebHandoffLanding` · `createWebHandoffApi` · `readHandoffCode`. 앱이 연 웹 결제 주소의 `#handoff=<코드>` 를 **조각에서만** 읽어 주소창 · 히스토리에서 바로 지우고, 백엔드 `POST /auth/web-handoff/redeem` 으로 한 번 바꿔 세션을 연 뒤 결제 화면을 보인다(로그인 가드 바깥에 둔다). 만료 · 이미 쓴 코드(410)는 「쓸 수 없는 링크예요」 + 로그인 링크(그 링크로 나가면 문이 열린다), 그 밖의 실패는 안내 줄. 이미 로그인한 브라우저는 계정을 바꾸기 전에 확인을 묻고(`onSignOut`), 코드는 라우터로 위치에서 지우며, 2단계 계정은 `twoFactorTo` 로 보낸다. 문구 `webHandoff*`(영어 · 한국어). `AuthApi` 는 늘리지 않았다(`createWebHandoffApi` 가 따로).
- 견본 앱: `layouts/AppFrame.tsx` 가 모든 라우트 바깥에서 문지기를 건다. 카탈로그 패턴 `web-handoff-landing`.

### Added — 포인트 이력 종류 RESTORE (2026-11-06)

- `@skeleton/rewards`: `PointEntryKind` 에 `'RESTORE'`(사용 취소로 되돌린 포인트, + 금액) - 백엔드 point 의 새 이력 종류. 문구 `kinds.RESTORE`('환원' / 'Restored')를 사용자 · 관리자 라벨 양쪽에 더했다. `PointLabels`/`AdminPointsLabels` 를 직접 채운 앱은 이 키를 더해야 한다.

### Added — 프로필 사진 (2026-11-06)

- `@skeleton/auth`: `AccountMe.avatarKey` · `avatar`, `ProfilePatch.avatarKey`(문자열 = 설정, `null` = 지움), `api.avatarAddress()`, `AccountSettings`/`createAuthRoutes({ settings })` 의 `profilePicture`(`ProfilePicturePicker`) - 프로필 대화상자에 사진 칸. 서버가 사진 기능을 켠 앱(`me` 에 `avatarKey` 키가 있음)에서만 나타난다. 고르는 칸은 앱이 꽂는다(이 패키지는 `@skeleton/storage` 를 모른다 - 게시판의 `attachmentPicker` 방식). 문구 `profilePicture` · `profilePicturePending`.
- `@skeleton/author-profile`: 프로필마다 따로인 사진 - `AuthorProfile.avatarKey` · `avatar`, `api.setAvatar(id, key | null)` · `api.avatarAddress(id)`, `useSetAuthorProfileAvatar`, `AuthorProfileManager` 의 `picturePicker`(줄마다 「사진」 단추, 올리거나 지우면 바로 저장), 문구 `pictureAction` · `picture` · `pictureLabel` · `picturePending`. `AuthorProfileApi` 구현을 직접 둔 앱은 두 메서드를 더해야 한다.
- 견본 앱: 계정 설정 · 닉네임 관리에 한 장짜리 `ImageUploadField` 를 꽂았다(백엔드 kotlin-skeleton ea54d15f 의 `avatarKey` 계약).

### Added — 견본 앱의 노트 영상 (2026-11-04)

- 견본: 노트 상세의 「영상」 탭(`NoteVideoPanel`) - `VideoUploadField`(목적 `note`, 비공개) 로 올리고 `VideoPlayer` 로 튼다. 노트를 고치는 본문은 `noteInputOf` 한 곳에서 만든다(`videoId` · 첨부를 늘 싣는다 - 빠지면 PUT 이 영상을 떼어 서버가 지운다). e2e `video.e2e.ts`(합성 HEVC 세로 영상 → 올리기 → 원본 단 재생 가능 → 호환 · 사다리 → 마스터 자동 재생 → 다른 계정 404).
- `@skeleton/video` 고침: `VideoPlayer` 가 Chromium 계열에서 네이티브 HLS 를 믿어 재생이 `MEDIA_ERR_SRC_NOT_SUPPORTED` 로 실패하던 것 - 네이티브는 Safari 만 믿고(`nativeHlsIsReliable`) 나머지는 MSE + hls.js 로 튼다(e2e 에서 발견).
- `@skeleton/video`: `VideoUploadField` 에 `include`(보이고 세는 줄 고르기)와 `onUploaded`(올리기 직후 앱이 영상을 자기 데이터에 붙이기) 가 더해졌다.

### Added — 움짤 표시본을 영상으로 · 영상 포스터 바꿔 끼우기 (2026-11-04)

- `@skeleton/storage`: 변환본(`ImageVariant`)에 `contentType` 이 더해졌고, `StoredImage` 는 `display.alternates` 에 `video/mp4` 가 있으면 소리 없는 반복 `<video>`(`autoplay loop muted playsinline`, 포스터 = `thumb`)로 그린다. 영상 판정은 `videoUrlOf` 한 곳. 스토리 `AnimatedAsVideo`.
- `@skeleton/video`: `api.setPoster(id, key)`(`PUT /videos/{id}/poster`, 화면 부품 없음).

### Added — 영상 `@skeleton/video` 0.1.0 (2026-11-04)

백엔드 짝: kotlin-skeleton `video` + `video-jdbc` 모듈(`/api/v1/videos`, 저장소는 `storage`). 서버가 아직 없어 설계서(video-design §5)의 API 표대로 만들고 가짜 API 로 시험했다 - 목록 응답 모양(`VideoItem`)은 서버가 나오면 맞춘다.

- `@skeleton/video`(새 패키지): `createVideoApi`(시작 · 조각 주소 · 조각 목록 · 완료 · 삭제 · 목록 · 재생 요청) · `uploadVideo`(mp4 · mov 만, 조각을 3개씩 병렬로 직접 올리고 실패한 조각만 새 주소로 다시, `resume` 이면 `{영상 번호, uploadId, 조각 크기}` 를 파일 지문으로 `localStorage` 에 두고 같은 파일을 다시 고르면 빠진 조각만) · `useVideos`(만드는 중이면 3초 폴링) · `VideoUploadField`(올리는 중 % → 준비 중 n% → 재생 가능 → 「다른 기기용 판 준비 중」 → 끝, 실패 사유 코드 → 문구, 올리다 만 줄 안내(자리를 막지 않고 이어 올림), 네트워크로 멈춘 줄의 다시 시도 · 지우기, 앱 저장이 실패한 영상의 다시 붙이기 · 지우기, 지우기 · 취소; 이어 올리기 지문에 공개 여부 포함) · `VideoPlayer`(포스터 + 재생 단추, 마스터 → 원본 단 → 호환 단, 틀지 못하면 같은 시각에서 다음 걸음, 화질 칩 자동 / 720p / 원본, 네이티브 HLS 가 없으면 hls.js light 를 누를 때 지연 로드, 비공개 토큰이 끝나면 새 재생 허가로 같은 시각에서 이어 보기, 내려받기 없음) · ko/en 문구 · 스토리(`play`).
- **새 의존**: `hls.js` 1.7.3 고정(이 패키지의 dependency - 영상을 안 쓰는 앱은 받지 않는다).
- 움짤(GIF) 표시와 견본 앱 조립 · e2e 는 다음 조각이다.

### Added — 견본 앱의 예약 화면 (2026-11-04)

- 견본: `/booking`(내 예약) · `/booking/:poolId`(자리 고르기 - 풀에 대기실이 달려 있으면 `WaitingRoomGate` 안의 `SeatBooking`, 결제 시작 뒤 `BookingPayment` 가 주문 `itemType: "booking"` 으로 결제창을 연다) · `/admin/booking`(권한 `booking.read`, `AdminBookingPools`). 상단 메뉴 「예약」 · 운영 메뉴 「예약 관리」. 풀 목록을 주는 공개 API 는 없어 풀 주소는 운영자가 건넨다.
- e2e: `e2e/booking.e2e.ts` 한 여정(대기실 → 입장 → 찍기 · 놓기 · 다시 잡기 → 결제 시작).

### 콜드스타트로 로그인이 풀리는 문제 (2026-11-02)

- `createSessionRefresher`: 일시 오류(네트워크 · 타임아웃 · 408 · 429 · 5xx · `AUTH.*` 코드가 없는 401)는 로그아웃하지 않고 **같은 토큰으로** 일시 오류가 이어지는 동안 계속 재시도한다(2·4·8·16·30초, 그 뒤 30초 고정 - 불변식: 간격 ≤ 서버 `reuse-grace` ÷ 2, 권장 grace 60초 ↔ 30초라 서버 기동이 얼마나 걸려도 회전 뒤 다음 재시도는 유예 안이다; 숨은 탭은 멈췄다가 보이면 즉시 재개). 대기는 탭 락 밖에서 하고 시도마다 락을 다시 잡는다. **코드 없는 401 이 연달아 5번이면 로그아웃**(앞단이 백엔드 오류 본문을 그대로 넘겨야 한다). `AUTH.*` 의 401 은 확정(`REFRESH_INVALID` 는 `expired`). `createAuthApi.refresh` 는 요청 제한 45초.
- `createApiClient` 의 `onError(error, { authVerdict })` - 갱신 호출 자신 · 복구 중 실패는 `false`; `createUnauthorizedHandler` 는 `false` 면 자격을 지우지 않는다.
- `AuthStatus` 에 `reconnecting` - 쓸 수 있는 갱신 자격이 있을 때만. `restore()` 는 첫 시도가 일시 오류이거나 3초 넘게 걸리면 바로 돌아오고 같은 시도가 뒤에서 이어진다(성공 → 로그인, 확정 로그아웃 → 비로그인). 일시 오류 · 회전 한도일 때만 15초에서 두 배씩(최대 30초) 스스로 다시 시도하고, 그 밖의 실패(400 · 403 · 404 등)는 예전처럼 비로그인.
- `RequireAuth` · `RequireRole` · `RequirePermission` 은 `reconnecting` 이면 로그인으로 보내지 않고 `reconnecting` prop(기본 영어 「Reconnecting…」)을 그린다.

### Added — `@skeleton/notifications/admin` 공지 운영 화면 + 푸시 클릭 열람 보고 R1 (2026-11-02)

`@skeleton/notifications` 1.3.0. 새 하위 경로 `@skeleton/notifications/admin`. 백엔드 짝: kotlin-skeleton `notification-broadcast`(+ `-jdbc`, `/api/v1/admin/broadcasts`, 권한 `notification-broadcast.read` · `.send`). 견본 앱 라우트 · 메뉴 · e2e 는 다음 조각. 받는 사람 화면은 바뀌지 않는다.

- `createBroadcastAdminApi` · 훅(`useBroadcasts` · `useBroadcast`(보내는 중이면 10초마다 다시 읽음) · `useBroadcastMutations` · `useBroadcastOptions` · `useAudienceCount`) · `AdminBroadcasts`(목록) · `AdminBroadcastEditor`(쓰기 — 푸시 불가 종류는 푸시 칸 잠김, 광고 종류 안내, 예약 야간 경고, 나에게 테스트, **보내기는 대상 수 · 채널 · 시각을 다시 보여 주는 확인 창을 거친다**) · `AdminBroadcastDetail`(통계 — 알림함 읽음 · 푸시 넣음/성공/실패/보내지 않음/클릭, 예약 풀기 · 취소 · 이어 보내기 · 지우기, 확인 창) · ko/en 문구(`koBroadcastAdminLabels`). 단추는 `can(key)` 로 숨긴다. 스토리 + `play`.
- `@skeleton/api-client` 오류 코드: `BROADCAST_*` 아홉 개 · `PUSH_INVALID_OPEN_TOKEN`.
- `@skeleton/push` 서비스 워커: 푸시 페이로드에 `open` 토큰이 있으면 알림 `data` 에 `id` · `open` 을 두었다가 `notificationclick` 에서 창 열기와 나란히 `POST /api/v1/push/opened { id, open }`(`keepalive`, 인증 없음 — 토큰이 인증)을 보낸다. 토큰이 없으면 아무것도 보내지 않고, 보고가 실패해도 창은 열린다.

### Fixed — 광고 동의 · 공용 브라우저 리뷰 지적 (2026-10-31)

- `@skeleton/legal`: `SignUpConsents` · `ConsentSettings` 에 `excludeTypes`(기본 없음 = 지금 동작 그대로) — 다른 화면이 동의문을 보여 주고 따로 받는 문서(견본의 `marketing-night`)가 가입 「전체 동의」 · 설정 스위치로 바로 기록되지 않게. 견본은 `marketing-night` 만 뺀다.
- `@skeleton/push`: 광고 수신 철회가 남은 야간 동의도 함께 철회한다 · `unregisterPush` 는 `DELETE` 가 실패해도 브라우저 구독을 거두고 `usePushSync` 는 이 계정이 켜지 않은 구독을 거둔다 · `@skeleton/legal` 은 선택 peer 가 아니라 `dependencies`(스펙 §11.7 의 「선택 peer」에서 바뀜).
- 견본: 아이디 · 이메일 막 · 약관 막의 로그아웃도 푸시 해지를 먼저 한다.

### Added — `@skeleton/push` 광고성 푸시 수신 동의 R3 (2026-10-31)

`@skeleton/push` 1.1.0. 새 하위 경로 `@skeleton/push/advertising`(`@skeleton/legal` 은 `dependencies` — 소스가 import 하고 stamp 가 peer 를 닫아 가져가 선택으로 둘 수 없다). 백엔드 짝: kotlin-skeleton `notification-push-legal`(`GET /api/v1/push/advertising`, 동의 · 철회 · 재확인은 `legal` 경로).

- `AdvertisingSettings`: 광고 수신 · 야간(21~08시) 수신을 따로, 처음엔 꺼짐(미리 체크 없음). 동의는 동의문을 읽고 체크를 직접 켠 뒤에만 기록(`source: push-settings`, 재확인은 `reconfirm`). 야간은 광고 동의 없이는 잠김(호출도 막음). 서버 읽기가 실패하면 켠 것으로 보이지 않음. 재확인 띠(D-n · 만료) · 철회 확인 대화상자. 광고 경로가 없는 백엔드(404)에서는 아무것도 그리지 않음.
- `createPushApi().getAdvertising()` · `useAdvertising` · `useAgreeAdvertising` · `useWithdrawAdvertising` · `agreementRequest` · ko/en `labels`(`koAdvertisingLabels`). 스토리 + `play` 9개.

### Added — `@skeleton/push` (웹 푸시) R1 (2026-10-31)

새 패키지 1.0.0. 백엔드 짝: kotlin-skeleton `notification-push` · `-jdbc` · `notification-webpush`(경로 `/api/v1/push`, 계약은 백엔드 설계 문서 §5). 견본 앱 조립 · e2e 와 광고 동의 화면(`@skeleton/push/advertising`)은 다음 조각. 문구는 모두 `labels` prop(기본 영어, `koPushLabels`).

- `createPushApi`(설정 · 기기 · 등록 · 지우기 · 시험 알림 · 종류별 푸시 `preferences`) · `getInstallationId` · `pushSupport`(`supported` / `needs-install` / `unsupported`).
- `usePush`(**권한은 `enable()` 클릭 안에서만** 묻고 → 구독 → 서버 등록, 켬 표시는 계정별) · `usePushSync`(로그인 뒤 · 창이 보일 때 — 권한은 묻지 않고, 키가 바뀌면 재구독, 권한이 거절로 바뀌면 `DELETE`) · `unregisterPush`(앱의 로그아웃이 토큰을 지우기 전에, 실패해도 던지지 않음).
- `PushPrompt`(앱 안 띠 · 「나중에」 14일) · `PushSettings`(이 기기 스위치 · 거절됨 / 홈 화면 추가 필요 / 미지원 안내 · 시험 알림 · 내 다른 기기 표 · 종류별 푸시 스위치, 「모든 채널 끄기」인 종류는 잠김). 스토리 + `play`.
- `@skeleton/push/vite` 의 `pushServiceWorker({ fileName, icon })`: 의존 없는 서비스 워커를 빌드 뿌리에 내고 개발 서버도 같은 주소로 내준다. 워커는 푸시를 늘 띄우고, 알림 클릭의 `link` 는 앱 안 경로(`/` 로 시작, `//` · `\` · 제어 문자 없음)일 때만 따라간다.
- `@skeleton/api-client`: `ErrorCodes.PUSH_TEST_TOO_SOON`.

### Added — `@skeleton/storage` 1.2.0 업로드 검사 · 이미지 부품 R1 (2026-11-02)

백엔드 짝: kotlin-skeleton `storage` 의 `POST /api/v1/storage/complete` · `/guest/complete`, `storage-image` 의 `POST /api/v1/storage/images`(서버가 아직 없어도 §5 계약대로 가짜 API 로 시험한다).

- `storageEndpoints()` 에 `complete` · `guestComplete` · `images`, `createStorageApi` 가 `complete?(key)` · `images?(keys)` 를 낸다.
- `createUploader({ complete: true })` — PUT(멀티파트면 조각 합치기) 뒤에 완료를 부르고 `UploadResult.inspection`(`contentType` · `sizeBytes` · `image`)을 싣는다. **기본 `false`** — 옛 서버와 짝일 때 그대로다. 서버가 거절하면(400 `STORAGE.FILE_REJECTED`) 새 `UploadRejectedError`(`errors` 코드 목록 — `StorageValidationError` 와 같은 모양, 객체는 서버가 이미 지웠다).
- `useFilePreview(file)`(고른 즉시 로컬 미리보기, 바뀌거나 사라지면 `revoke`) · `ImageUploadField`(`FilePicker` 위: 여러 장 · 진행률 · 거절 문구 · 「처리 중」 · 지우기, 이미 붙은 키는 `api.images` 의 썸네일) · `StoredImage`(`srcset` · `width` · `height` · `loading="lazy"`) · `koImageUploadLabels`.
- `validateFile` 코드 목록에 서버 쪽 `CONTENT_MISMATCH` · `UNRECOGNIZED_CONTENT` · `IMAGE_TOO_LARGE` · `INSPECTION_REJECTED`(완료 단계에서 오는 코드)를 문서로 더했다.
- `StoredImage` 는 `alternates`(WebP 등)가 있으면 `<picture><source type srcset sizes>` + `<img>` 폴백. `@skeleton/board` 의 `PostDetail` · `Comment` 타입에 `attachmentImages`(`AttachmentImage`) · `attachmentsPending` 을 더했다(서버가 이미지 모듈을 켠 경우에만 온다).
- 견본 앱: 업로더 `complete: true`(회원 · 비회원 경로), `PicturePicker` 가 `ImageUploadField`, 게시판 사진이 `StoredImage`(`attachmentImages` · 변환 중이면 「처리 중」 뒤 다시 읽기), 리뷰 사진은 목록 `?variant=thumb` · 눌러서 크게 볼 때 `display`. 새 e2e `files.e2e.ts`.
- **의존 변화**: `@skeleton/ui` 가 devDependency 에서 dependency 로(새 부품이 `FilePicker` · `Progress` · `Button` 을 쓴다).

### Added — 좌석 예약 `@skeleton/booking` (2026-11-03)

백엔드 짝: kotlin-skeleton `booking` + `booking-jdbc` 모듈(`/api/v1/booking/**`, 운영 `/api/v1/admin/booking/pools`).

- `@skeleton/booking`(새 패키지): `createBookingApi` · `SeatBooking`(배치도 + 내 보류 한 벌) · `SeatMap`(구역 → 열 → 번호, 세 상태) · `useSeatFeed`(`@skeleton/realtime` 의 SSE 위에서 사건 + 스냅샷을 자리별 `v` 로 맞춘다, 다시 붙으면 스냅샷, 서버 시계로 `heldUntil` 에 스스로 열림) · `useSeatHold`(잡기 / 놓기 / 결제 시작 / 나가기 - 요청은 한 줄, 같은 자리 중복 누름은 버리고, `409 SEAT_TAKEN` 자리는 바로 선택 불가) · `HoldPanel`(남은 시간 · 금액 · `renderPayment` 자리) · `MyBookings` · `@skeleton/booking/admin` 의 `AdminBookingPools`(풀 · 자리 범위로 넣기 · 배치도에서 막기 / 풀기 · 판매 멈춤 / 닫기 · 현황) · ko/en 문구.
- 결제는 `checkout`(금액 박기 + 자리 고정, 멱등)까지만 - 주문 · 결제창은 앱이 `renderPayment` 로 꽂는다(`@skeleton/payment` 와 서로 import 하지 않는다). 새로고침 · 탭 닫기에는 자리를 놓지 않는다.
- 의존: `@skeleton/realtime` · `@skeleton/waiting-room`(입장권 헤더).

### Added — 대기열 `@skeleton/waiting-room` (2026-11-03)

백엔드 짝: kotlin-skeleton `waiting-room` + `waiting-room-jdbc` 모듈(`POST /api/v1/waiting-rooms/{id}/tickets` · `GET …/status`, 운영 `/api/v1/admin/waiting-rooms`). 서버가 아직 없어 설계서(booking-design §5)의 API 표대로 만들었다 - 응답 모양은 서버가 나오면 맞춘다.

- `@skeleton/waiting-room`(새 패키지): `createWaitingRoomApi` · `useWaitingRoom`(순번표를 방별 `sessionStorage` 에 두고, 서버가 정한 `pollAfterSeconds` 로 묻고, `enter()` 가 입장권을 기다렸다 돌려준다) · `WaitingRoomGate`(페이지 앞 문 - 입장 시간이 끝나도 children 은 그대로 두고 입장권만 거둔다) · `WaitingScreen`(오픈 카운트다운 · 내 앞에 N명 · 예상 시간 · 진행 막대) · `createEntryHeaders`(`X-Entry-Token`) · ko/en 문구 · `@skeleton/waiting-room/admin` 의 `AdminWaitingRoom`(분당 입장 수 · 멈춤 / 다시 시작 · 닫기 · 5초 갱신 현황). 로그인한 사람만 줄을 선다(익명 없음). 입장권은 저장하지 않는다.
- `apps/sample` 조립은 아직 없다(예약 화면과 함께 다음 조각).

### Added — 문의 · 의견 받기 `@skeleton/inquiry` (2026-11-01)

백엔드 짝: kotlin-skeleton `inquiry` + `inquiry-jdbc` 모듈(`POST /api/v1/inquiries` - 로그인 없이도, 운영 `GET /api/v1/admin/inquiries` · `PUT …/{id}/status`).

- `@skeleton/inquiry`(새 패키지): `createInquiryApi`(`/inquiries`) · `useInquiryForm`(상태 · 검증 · 전송, 문구를 모른다, 틀린 곳은 한 번 보내 보려 한 뒤부터) · `ContactForm`(종류 · 내용 10~2000자 · 답장 이메일 · 앱이 꽂는 사람 확인 `captcha` · 고지 자리 `beforeSubmit`) · `FaqList`(네이티브 `<details>` 접기 목록 - 질문 · 답은 앱이) · ko/en 문구. 사람 확인 위젯은 포함하지 않는다(board 의 `renderCaptcha` 와 같은 결 - 앱이 `@skeleton/captcha-turnstile` 을 꽂는다).
- `@skeleton/api-client`: 오류 코드 `INQUIRY_INVALID` · `INQUIRY_CAPTCHA_FAILED` · `INQUIRY_TOO_MANY` · `INQUIRY_NOT_FOUND`.
- `apps/sample`: 도움말 `/help`(FAQ 4문항 + 문의 폼 - 로그인하면 이메일이 채워지고 사람 확인이 없다, `VITE_TURNSTILE_SITE_KEY` 가 있고 로그인하지 않았을 때만 Turnstile) + 꼬리말 「도움말」 링크(`/help`). `captcha-turnstile` 을 `--with-sample` 에 더했다.

### Added — 2단계 인증 R-A2: 등록 필수 문 · 운영자 해제 · 견본 조립 (2026-11-02)

백엔드 짝: kotlin-skeleton `auth-mfa` 의 필수 문(`required-for`: 등록 전 계정의 허용 목록 밖 호출은 `403 MFA.ENROLLMENT_REQUIRED`)과 운영 해제(`GET /admin/mfa/accounts/{id}` · `POST …/{id}/reset {reason}`, 권한 `mfa.reset`).

- `@skeleton/auth`: `MfaEnrollmentRequiredGate` · `MfaEnrollmentRequiredScreen` · `createMfaEnrollmentRequiredController`(403 을 붙잡았다가 켜면 같은 호출을 다시 보낸다 - 이메일 필수 막과 같은 상태 기계) · `isMfaEnrollmentRequiredError`. 켜기 마법사는 설정의 것(`EnrollDialog`)을 꺼내 재사용하고, 필수 문에서는 열자마자 **본인 확인 없이(`{}`) 시작해 본다** - 방금 로그인한 계정은 서버가 증거 없이 받는다(소셜 전용 계정도 지나간다). 서버가 증거를 요구하면(`ACCOUNT.REAUTH_REQUIRED`) 평소처럼 비밀번호 · 메일 코드를 묻고, 소셜 전용 계정은 제공자 동의 왕복이 있는 계정 설정으로 보낸다(`onProviderReauth`). `createAuthRoutes({ mfaEnrollmentRequired })` 를 주면 계정 설정에서 켠 순간 막이 걷힌다(`AccountSettings.onTwoFactorChanged`).
- `@skeleton/auth/admin`: `AdminAccounts` 에 `mfaReset`(기본 꺼짐) - 줄 메뉴 「2단계 해제」(`can('mfa.reset')`, 사유 필수, 자기 자신 `MFA.SELF_RESET` · 권한 상승 `MFA.ESCALATION` · 꺼짐 `MFA.NOT_ENABLED` 는 창 안에서 이유를 말한다). `AdminAccountsApi.resetMfa(id, reason)`.
- 견본(`apps/sample`): 설정 `twoFactor: createMfaApi`, 「API 키」 구역은 계정 설정의 함수형 `preferenceRows` 로 옮겨 소셜 전용 계정의 제공자 왕복을 잇는다(`/settings` 에는 링크 카드), `MfaGate`(가장 바깥 막), 운영 계정 표의 「2단계 해제」. e2e `mfa.e2e.ts`(흐름 ① ~ ④) - 인증 앱은 시험 도우미(`totp.ts`, Node `crypto`)가 계산하고, 운영 계정(admin · moderator)은 전역 준비가 한 번 등록해 비밀을 파일에 보관한다(`adminMfa.ts`).

### Added — 2단계 인증(TOTP) 화면 R-A1 (2026-10-31)

백엔드 짝: kotlin-skeleton `auth-mfa` 모듈(`POST /auth/mfa/verify` · `GET /auth/mfa` · `POST /auth/mfa/totp/enrollment[/confirm]` · `POST /auth/mfa/recovery-codes` · `POST /auth/mfa/disable`, 오류 `AUTH.MFA_REQUIRED` · `MFA.*`).

- `@skeleton/auth`: `mfaRequiredOf(error)`(탈퇴 대기의 `deletionPendingOf` 와 같은 꼴) · `TwoFactorChallengeScreen`(6자리 `CodeEntry` + 「복구 코드로 들어가기」, 남은 시도 · 만료 · 한도 안내) · `createAuthRoutes` 의 `/login/two-factor`(`paths.twoFactor`) · `session.mfaLogin` / `authApi.mfaVerify` · 계정 설정 새 칸 `twoFactor`(`TwoFactorSection`: 상태 · 켜기 마법사 · 복구 코드 다시 만들기 · 인증 앱 바꾸기 · 끄기) · `createMfaApi`. 비밀번호 로그인 · 링크 · 소셜 콜백 · 탈퇴 취소가 모두 같은 화면으로 넘기고 `mfaToken` 은 라우터 state 에만 둔다.
- 백엔드 계약 맞춤: 탈퇴 대기 + 2단계 켜짐은 로그인 -> `MFA_REQUIRED` -> `verify` 가 `ACCOUNT_DELETION_PENDING` -> 취소(2단계 다시 안 묻는다)이고, `TwoFactorChallengeScreen` 이 `onCancelDeletion` 으로 이어 받는다. QR `size` 는 4칸 여백 포함(viewBox `0 0 size size`). `MFA.ENROLLMENT_EXPIRED` · `MFA.NOT_ENABLED` 문구.
- 소셜 전용 계정의 제공자 왕복 다시 인증: `ProviderAction` 에 `mfa-enable|change|regenerate|disable` · `api-key-create`, `TwoFactorSection` / `ApiKeysSection` 의 `onProviderReauth` · `resume` · `onResumeSpent`, `AccountSettings` 의 `preferenceRows` 함수형(`ProviderRoundTrip`). 모든 `AuthApi` 가짜(시험)에 `mfaVerify` 가 필요하다.
- `@skeleton/ui` `Dialog` 에 `dismissible`(기본 true) - `false` 면 × 도 Esc 도 없다(복구 코드를 저장했다고 하기 전에는 닫히지 않는 창).
- 문구는 `AuthLabels` 에 합쳐졌다(`TwoFactorLabels`, ko/en). 등록 필수 문 화면 · 운영자 해제 줄 메뉴 · 견본 조립은 다음 조각(R-A2).

### Added — API 키 화면 R-B1/R-B2 (2026-10-31)

백엔드 짝: kotlin-skeleton `api-key` 모듈(`GET/POST /api/v1/api-keys` · `GET /api-keys/scopes` · `DELETE /api-keys/{id}`, 운영 `GET /api/v1/admin/api-keys` · `POST …/{id}/revoke`, 권한 `api-key.read` · `api-key.revoke`).

- `@skeleton/auth/api-keys`(새 하위 경로): `ApiKeysSection`(목록 · 만들기 대화상자: 이름 · 범위 · 만료 · 다시 인증 → 토큰은 한 번만, 복사 · 회수 확인) · `createApiKeysApi` · `koApiKeysLabels`. `@skeleton/auth/admin`: `AdminApiKeys`(전체 표 · 주인/상태 필터 · 커서 · 사유 필수 회수, 회수 사유 표시) · `createAdminApiKeysApi` · `koAdminApiKeysLabels`.
- **의존 변화**: 이 두 하위 경로는 `@tanstack/react-query` 를 import 한다(선택 peer — 쓰는 앱만 필요). 발급 뮤테이션은 `gcTime: 0`(토큰 · 비밀번호가 캐시에 남지 않는다), 오류는 `meta.quietStatuses` 로 앱의 전역 토스트와 겹치지 않게 한다. 비밀번호도 이메일도 없는 계정은 키를 만들 수 없다(안내만).
- 견본 앱: 설정에 API 키 카드(범위 `notes.read` / `notes.write` 이름, 수명 상한 365일), 운영 메뉴 「API 키」(`/admin/api-keys`, `api-key.read`).
- e2e `apiKeys.e2e.ts`: 키를 브라우저 밖에서 쓴다(GET 200 · POST 403 · `/account/me` 403) → 화면 회수 뒤 401, 운영자 사유 회수 → 「운영자가 회수」.

### Added — 샘플 앱 초대 · 추천 보상 조립 R3 (2026-10-31)

- 샘플: 보상 화면(`/rewards`)에 초대 이벤트가 있으면 `InviteCard` 아래 `ReferralCodeForm`(받을 수 있을 때만) · `InviteList`, 운영 메뉴 「친구 초대」(`/admin/referrals`, 권한 `campaign.manage`) → `AdminReferrals`.
- 새 e2e `referrals.e2e.ts`: 링크 복사 → 새 문맥에서 가입(메일 코드) → 쿠폰 「응원 30%」 · 현황 「가입함」 → 첫 응원 결제(같은 기계라 확인 중) → 운영자가 「같은 네트워크」 표시를 보고 승인 → 500포인트 · 알림 · 「보상 지급」. 견본 백엔드의 새 씨앗이 필요하다(이미 만든 로컬 DB 는 `docker compose down -v`).

### Added — `@skeleton/rewards/admin` 초대 내역 운영 R2 (2026-10-31)

백엔드 짝: kotlin-skeleton `campaign` 의 `GET /admin/referrals` · `POST /admin/referrals/{inviteeId}/approve` · `/cancel {reason}`(권한 `campaign.manage`).

- `AdminReferrals`(상태 · 표시 걸러 보기, 「같은 네트워크」 배지, 줄 메뉴 승인 · 초대 취소(사유 필수), 이름 없으면 계정 id) · `RewardsAdminApi.listReferrals` · `approveReferral` · `cancelReferral` · `useAdminReferrals` · `useReferralMutations`. 오류 코드 `CAMPAIGN.REFERRAL_NOT_PENDING` · `REFERRAL_NOT_CANCELABLE` 문구.
- `AdminCampaigns` 초대 폼에 칸 셋: 신호 이름(`qualifyEvent`, 시점이 SIGNAL 일 때만) · 보류 일수(`holdDays` 0~90) · 같은 네트워크 확인(`reviewSameNetwork`). 신호 이름은 SIGNAL 이 아니면 저장 때 빠진다.

### Added — `@skeleton/rewards` 초대 현황 · 코드 직접 입력 R1 (2026-10-31)

백엔드 짝: kotlin-skeleton `campaign` 의 `GET /referrals/me`(새 칸 `canClaim` · `claimUntil`) · `GET /referrals/me/invitees` · `POST /referrals/claim`(거절 이유 `data.reason`).

- `InviteList`(초대 현황 — 가린 이름 · 상태 배지 넷 · 보상 예정일 · 더 보기, 이름이 null 이면 「친구 n」) · `ReferralCodeForm`(`canClaim` 일 때만 그림, 거절 이유별 문구) · `createCampaignApi().myInvitees(cursor?, size?)` · `useInvitees` · `referralRejection`. `InviteCard` 는 그대로.
- `ReferralMe` 에 선택 칸 `canClaim` · `claimUntil`(구버전 서버는 없음), 타입 `Invitee` · `InviteeStatus` · `ReferralRejection`. 문구 ko/en `invite.list` · `invite.claim`. 스토리 + `play`, `ssrFixtures`, `ui-catalog`, `capabilities.json` 갱신.

### Added — 견본 앱에 워크스페이스(팀) 조립 R3 (2026-10-30)

백엔드 짝: kotlin-skeleton `apps/sample` 의 팀 노트(`X-Workspace-Id` 가 있으면 그 팀의 노트, 없으면 예전 그대로 내 노트).

- `apps/sample/src/workspace/`: `WorkspaceLayout`(라우트 `/w/:slug/…` 를 `WorkspaceProvider` 로 감싼다 · 옛 slug 는 새 slug 로 replace) · `WorkspaceSettingsPage`(`WorkspaceSettings` + `WorkspaceInvitations`) · `WorkspacesHomePage`(`/workspaces` 첫 화면 — 「마지막에 쓴 팀」으로 보낸다 · 팀이 없으면 만들기 폼) · `InvitePage`(`/invite`, 로그인 없이) · `TeamSwitcher`(머리줄) · `AdminWorkspacesPage`(`/admin/workspaces`, `workspace.read`).
- `api/client.ts`: 앱 클라이언트는 `extraHeaders`(`createAppApiClient`)로 팀 헤더를 합치고, 워크스페이스 자기 관리 호출은 헤더 없는 `workspaceClient` 로 한다.
- 노트 화면(`NotesPage` · `NoteDetailPage` · `NoteFormPage`)이 팀 안에서도 그대로 쓰인다 — 주소 뿌리는 `useNotesBase()`, 캐시 키는 팀 id 로 갈린다(`notesKeys`), 팀 노트에는 첨부 탭이 없다.
- `capabilities.json`: `app-sample` 의 `backend.modules` 가 gradle 닫힘과 같아졌다(`workspace` · `workspace-jdbc` 와 앞서 빠져 있던 배지 · 캠페인 · 카탈로그 · 쿠폰 · 대시보드 · 포인트 · 보상), `needs`/`autoIncludes` 에 `workspace`, `workspace` · `workspace-admin` 의 `alsoVia: ["--with-sample"]`.
- e2e `workspace.e2e.ts` 한 여정(만들기 → 초대 메일 → 가입 · 수락 → 같은 팀 노트 → 두 탭 → slug 바꾸기 → 로그인 복귀 → 추방), `e2e/mail.ts` 링크 종류에 `invite`.

### Added — `@skeleton/workspace` R2: 초대 · 수락 · 운영 목록 (2026-10-30)

백엔드 짝: kotlin-skeleton `workspace` 의 초대(`/api/v1/workspaces/{id}/invitations`, 공개 `/api/v1/workspace-invitations/preview` · `/accept`)와 운영(`/api/v1/admin/workspaces`, 권한 `workspace.read`).

- `createWorkspaceApi` 에 `invitations` · `invite` · `resendInvitation` · `revokeInvitation` · `previewInvitation`(로그인 없이, 토큰은 본문) · `acceptInvitation`, 훅(`useWorkspaceInvitations` · `useInviteMembers` · `useResendInvitation` · `useRevokeInvitation` · `useInvitationPreview` · `useAcceptInvitation`).
- `WorkspaceInvitations`(여러 주소 입력 · 한 번에 20개 · 주소 형식 · 결과 invited / alreadyInvited / seatLimited · 좌석 `n / 상한` · 기다리는 표: 만료 표시 · 재발송(429 `RESEND_TOO_SOON` 안내) · 취소) — 소유자는 관리자로도 초대하고 관리자는 멤버로만, 멤버에게는 안내 한 줄.
- `AcceptInvitation`(`/invite`) — 토큰은 읽자마자 주소창에서 지우고(`history.replaceState`) 이 탭 저장소(`sessionStorage`)에 둔다. 로그인 전 「로그인 · 가입 후 수락」, 돌아오면 이어서 「초대 수락」 → `onAccepted(workspace)` 로 앱이 `/w/<slug>` 로 이동. `INVITATION_INVALID`(`EXPIRED` · `USED` · `INVALID`) · `INVITATION_EMAIL_MISMATCH` · `EMAIL_UNVERIFIED` · `ALREADY_MEMBER` · `SEAT_LIMIT` 를 문장으로 푼다. `@skeleton/auth` 를 import 하지 않아 `takeInvitationToken` 이 같은 일을 한다.
- `@skeleton/workspace/admin`(새 하위 경로): `createWorkspaceAdminApi` · `AdminWorkspaces`(목록 · 검색 · 커서 · 상세 — 읽기만, `can('workspace.read')`) · `WORKSPACE_PERMISSIONS`.
- `@skeleton/api-client`: `ErrorCodes.WORKSPACE_INVITATION_INVALID` · `INVITATION_EMAIL_MISMATCH` · `EMAIL_UNVERIFIED` · `ALREADY_MEMBER` · `SEAT_LIMIT` · `RESEND_TOO_SOON` · `TOO_MANY_PENDING`.

### Added — `@skeleton/workspace` (워크스페이스 · 팀) R1 (2026-10-30)

새 패키지. 백엔드 짝: kotlin-skeleton `workspace` · `workspace-jdbc`(경로 `/api/v1/workspaces`). 이 조각은 사용자 화면의 앞부분 — 초대 · 수락 · 운영 화면은 R2(위). 라우터를 모른다(앱이 slug 와 이동 콜백을 넘긴다), 문구는 모두 `labels` prop(기본 영어, `koWorkspaceLabels`).

- **팀은 주소에서 읽는다**: `WorkspaceProvider`(`/w/<slug>` 의 slug → `GET /workspaces/by-slug/{slug}`, 풀린 뒤에만 자식을 그린다 · 404 는 「찾을 수 없음」 · 옛 slug 는 풀리고 `onCanonicalSlug` 로 앱이 주소를 replace) · `useWorkspace()` · `createCurrentWorkspace` + `createWorkspaceHeaders`(풀린 id 를 `X-Workspace-Id` 로 — 앱이 `getAuthHeaders` 와 합친다). 「마지막에 쓴 팀」(`createLastWorkspaceMemory` · `pickLandingSlug` · `forgetLastWorkspace`)은 첫 화면으로 보낼 때만 쓴다.
- `createWorkspaceApi`(목록 · 만들기 · 상세 · by-slug · `PATCH` 이름 / slug · 멤버 · 역할 · 추방 · 탈퇴 · 이전) · TanStack Query 훅.
- `WorkspaceSwitcher`(머리줄 팀 고르기 + 새 워크스페이스) · `CreateWorkspaceForm`(이름 + 주소 이름 제안) · `WorkspaceSettings`(이름 · 주소 이름 · 멤버 표: 역할 고르기 · 내보내기 · 소유권 이전 대화상자 · 탈퇴) — 단추는 내 역할로 숨긴다(검사는 서버).
- `@skeleton/api-client`: `ErrorCodes.WORKSPACE_NOT_FOUND` · `FORBIDDEN` · `REQUIRED` · `SLUG_TAKEN` · `OWNER_CANNOT_LEAVE` · `MEMBER_NOT_FOUND`.

### Added — 전문 검색 화면 `@skeleton/search` + 견본 머리말 검색창 (2026-10-30)

백엔드 짝: kotlin-skeleton `search` · `search-jdbc`(경로 `/api/v1/search`, 설계 `docs/superpowers/specs/2026-10-30-review-search-design.md` §B5 · §B6). 운영 재색인 화면은 다음 판.

- 새 패키지 `@skeleton/search`: `createSearchApi` · `useSearch`(입력 늦춤 300ms · 2글자 미만은 묻지 않음 · 이전 쪽 유지) · `isSearchable`(서버와 같은 판정) · `SearchBox`(`role="search"` + `Input` + 제출 단추) · `SearchResults`(종류 칩 · 「결과 N개」 · 제목 링크 + 발췌 · `Pagination` · 빈/로딩/오류 · 「2글자 이상」 안내) · `Highlight`(서버의 `[시작,끝)` UTF-16 위치를 `<mark>` 로, 문자열은 글자로만 - 서로게이트 쌍 · 결합 문자 한가운데는 넓혀 가르지 않는다) · ko/en 문구, 스토리 3개(play).
- 종류 이름과 링크는 앱이 `describe(type) → { label, href(id) }` 로 준다(패키지는 노트 · 상품을 모른다), 링크는 `renderLink` 로 라우터 링크로.
- 견본 앱: 로그인한 사람의 머리말 검색창(`HeaderSearch`, 이름은 노트 목록의 「검색」칸과 겹치지 않게 「전체 찾기」) → `/search?q=`(`SearchPage`, 노트 → `/notes/:id`, 상품 → `/products/:code`) · `e2e/search.e2e.ts`(§7 여정 ①~⑤, 아직 실행하지 않음).

### Added — 리뷰 운영 화면 `@skeleton/reviews/admin` + 견본 상품 화면 (2026-10-30)

- `@skeleton/reviews/admin`(선택 하위 경로): `createReviewsAdminApi` · 훅 · `AdminReviewQueue`(신고됨/숨김/전체 큐 · 사유 칩 · 숨기기(사유 필수) · 문제없음 · 되살리기 · 답글, 단추는 `can(key)`) · `ReviewReplyEditor`(운영자 답글 리뷰당 하나) · ko/en 문구, 스토리 play. 권한 `review.moderate` · `review.reply`.
- `@skeleton/marketing` `PricingTable`: 선택 prop `renderPlanExtra(plan)` - 카드의 행동 버튼 아래에 앱이 링크 등을 덧붙인다(안 쓰면 그대로).
- 견본 앱: 공개 상품 화면 `/products/:code`(카탈로그 공개 읽기 + `ReviewSummary` · `ReviewList` · `ReviewForm`, 사진 칸은 게시판과 같은 `PicturePicker`, 사진 보기는 앱이 토큰으로 받아 그린다) · 랜딩 가격표 카드의 「리뷰 보기」 링크 · 운영 메뉴/화면 `/admin/reviews` · `e2e/reviews.e2e.ts`(§7 여정, 아직 실행하지 않음).

### Added — 리뷰 · 평점 사용자 화면 `@skeleton/reviews` (2026-10-30)

백엔드 짝: kotlin-skeleton `review` · `review-jdbc`(경로 `/api/v1/reviews`, 설계 `docs/superpowers/specs/2026-10-30-review-search-design.md` §A5). 운영 화면은 아래 「리뷰 운영 화면」.

- 새 패키지 `@skeleton/reviews`: `createReviewsApi`(설정 · 요약 · 일괄 요약 · 목록 · 쓰기(멱등 키) · 고치기 · 지우기 · 도움돼요 · 신고 · 내 리뷰 · `photoPath`) · 훅(`useReviewSummary` · `useReviews` · `useCreateReview` · `useSetHelpful`(응답의 서버 집계를 캐시에 그대로 꽂는다) …) · `useReviewFilters`(조건이 바뀌면 첫 쪽).
- 부품: `RatingStars`(읽는 이름 「5점 만점에 4.3점」) · `RatingInput`(라디오 묶음 · 화살표 키) · `ReviewSummary`(분포 막대를 누르면 그 별점으로 거름) · `ReviewList`(정렬 · 거르기 칩 · 쪽 이동 · 빈 상태) · `ReviewItem`(구매 인증 배지 · 도움돼요 · ⋯ 신고 창 · 수정/삭제 · 숨겨짐 안내 · 사진 칸 · 운영자 답글) · `ReviewForm`(사진 칸은 `renderPhotos`) · `writeBlockedMessage`, ko/en 문구, 스토리 7개(play).

### Added — 배지 · 업적 (2026-10-29)

백엔드 짝: kotlin-skeleton `badge` · `badge-jdbc`(경로 `/api/v1/badges`, 운영 `/api/v1/admin/badges` · `/badge-awards`, 권한 `badge.manage`)와 `campaign` 의 `achievement` 종류.

- `@skeleton/rewards/badge`(새 하위 경로): `createBadgeApi`(`createRewardsApi` 에 섞이지 않는 따로 선 갈래) · `useMyBadges` · `useSetBadgeVisible` · `useProfileBadges`, `BadgeShelf`(받은 것 + 「프로필에 보이기」 스위치 · 아직인 것 흐리게 · 숨은 업적 「?」), `BadgeTile`(그림은 주소만 - 없으면 이름 첫 글자 원, `renderImage` 로 바꾼다), `ProfileBadges`(**로그인 없이** 읽는 공개 줄 - 이름 · 설명 · 그림만, 없으면 아무것도 안 그림). 공개 경로는 서버 모듈 기본이 꺼짐이라 앱이 `skeleton.badge.http.allow-anonymous-read: true` 로 켠다. 필명(`author-profile`) 화면에는 붙이지 않는다(주소에 계정 id 가 담긴다).
- `@skeleton/rewards/admin`: `AdminBadges`(목록 · 보유자 수 · 만들기/고치기 · 보관/되살리기 · 수동 수여), `AdminBadgeAwards`(수여 · 회수 내역 · 회수는 사유 필수), `RewardListEditor` 의 종류 `badge`(`badges` 를 주면 보인다), `AdminCampaigns` 의 종류 `achievement`(수치 이름 + 기준값 단계마다 보상, 저장 전에 로컬 검사), `REWARDS_PERMISSIONS.badge`, `ErrorCodes.BADGE_CODE_TAKEN` · `BADGE_ARCHIVED`.
- 샘플: `/rewards/badges`, 공개 `/profile/:accountId`, 설정의 「내 공개 배지」, 운영 `/admin/badges` · `/admin/badge-awards`, 새 e2e `badges.e2e.ts`(노트 → 첫 노트 · 공개 줄 · 수동 수여 · 사유 있는 회수).

### Changed — 쿠폰 발급 내역의 계정 칸 (2026-10-29)

백엔드 짝: kotlin-skeleton `coupon` 의 발급 내역 `accountLabel`.

- `@skeleton/rewards/admin`: `IssuedCoupon.accountLabel`(선택) - `AdminCouponDefinition` 발급 내역 표의 계정 칸이 계정 id 대신 이메일(없으면 아이디)을 보이고, 이름이 없으면 id 를 그대로 보인다(`renderAccountLink` 의 링크 글자도 같다). 「깎아 준 금액」 칸의 빈 문구를 줄바꿈 없는 짧은 말로(`noDiscount`: 「없음」 · `None`).

### Added — Paddle 구독도 플랜 바꾸기 (올리기만) (2026-10-29)

백엔드 짝: kotlin-skeleton `payment` 의 결제사 관리 구독 플랜 변경.

- `@skeleton/payment`: `PaymentLedgerErrorCodes.PLAN_CHANGE_DOWNGRADE_UNSUPPORTED`(409). `ChangePlanDialog` 가 미리보기 · 변경 오류를 가려 말한다 - 올리기만 받는 결제사의 내리기(`labels.subscription.changeDialog.previewDowngradeUnsupported`), 바꿀 수 없음(`errors.notAllowed`), 결제사에 가격이 없는 플랜(`previewUnavailable`). 이야기 `ProviderUpgrade`.
- 샘플: `SubscriptionPage` 가 Paddle 구독(`providerManaged`)에도 「플랜 바꾸기」를 연다(올리기 후보만, 중도 해지는 그대로). 가짜 Paddle 이 `PATCH /subscriptions/{id}[/preview]`(`prorated_immediately`)와 변경 거래 · `subscription.updated` 웹훅을 흉내 내고, `paddle.e2e.ts` 에 Paddle 올리기 시나리오.

### Added — 운영 상품 · 가격 화면 (2026-10-29)

백엔드 짝: kotlin-skeleton `catalog`(운영 경로 `/admin/catalog`, 권한 `catalog.manage`).

- `@skeleton/payment/admin`: `createCatalogAdminApi` · `useAdminCatalogProducts` · `useCatalogProviders` · `useCatalogAdminMutations` · 부품 `AdminCatalogTable` · `AdminProductEditor` · `AdminPriceList`(행사가 줄의 「행사 기간 바꾸기」 `onChangeSale`) · `AddPriceDialog` · `SaleEndDialog` · `StopPriceDialog`(문구는 `labels.admin.catalog`, ko · en), `CATALOG_PERMISSIONS`. `adminAccessProblem` 은 `CATALOG.NOT_FOUND` 404 를 「꺼짐」으로 읽지 않는다.
- `@skeleton/api-client`: `ErrorCodes.CATALOG_CODE_TAKEN` · `CATALOG_LEVEL_TAKEN` · `CATALOG_PRICE_OVERLAP` · `CATALOG_PRICE_INVALID` · `CATALOG_NOT_FOUND`.
- 샘플: 운영 메뉴 「상품 · 가격」(`catalog.manage`), `/admin/catalog` · `/admin/catalog/:code`, e2e `catalog.e2e.ts`(행사가 → 랜딩 → 구독 → 판매 중지 · 미국 방문자 USD). `journey.e2e.ts` 의 연 결제 토글 단계는 가격표가 있을 때만 돈다.

### Added — 플랜 바꾸기 넓히기: 주기 늘리기 · 내리기 예약 (2026-10-29)

백엔드 짝: kotlin-skeleton `payment` 의 갈아타기 넓히기(계약 C-CHG).

- `ChangePlanDialog`: 같은 통화의 다른 플랜을 모두 보인다. `current`(등급 · 주기 · 통화)를 주면 선택지가 「바로 바꿔요」/「다음 결제일부터 바꿔요」로 묶인다. 서버 미리보기 `timing: 'NEXT_RENEWAL'` 이면 결제 금액 대신 바뀌는 날(`effectiveAt`)을 보이고 확인은 「변경 예약」(`expectedCharge` 0). 제목 「플랜을 바꿀까요?」, 확인 「이 플랜으로 바꾸기」로 문구가 바뀌었다.
- `MySubscriptionCard`: 예약된 변경(`scheduledChange`) 칸 + 테두리 「예약 거두기」(`onCancelScheduledChange`). 「플랜 올리기」 단추는 「플랜 바꾸기」가 됐다(`labels.subscription.mine.changePlan`).
- `ChangePlanDialog`: 서버 미리보기의 `credit`(깎아 주는 남은 몫)이 있으면 「남은 이용분 ○○원을 빼고」, 새 주기인데 깎아 주지 않으면 「전액을 결제하고」(같은 주기 윗등급을 전액 재시작으로 받는 설정 포함). `formatTime` prop. 이미 예약이 있으면(`scheduledChange` prop) 새 변경이 그 예약을 지우거나 덮는다고 한 줄 말한다.
- 새 부품 `CancelScheduledChangeDialog`, 훅 `useCancelScheduledChange`, `createSubscriptionApi().cancelScheduledChange(id)`(`DELETE …/scheduled-change`), 도우미 `planChangeTiming` · `changeChoices`, 타입 `ScheduledChange` · `PlanChangeTiming`, `PlanChangePreview.timing` · `effectiveAt`, `Subscription.scheduledChange`.
- 한국어 문구 규칙(「취소」 안 씀)에 따라 단추는 「예약 취소」가 아니라 「예약 거두기」(환불 요청의 「요청 거두기」와 같은 낱말).

#### Changed — 업그레이드 시 할 일

- 문구 `labels.subscription.changeDialog.title` · `confirm` · `restart` 와 `mine.changePlan` 이 바뀌었다 - 글자를 직접 단언하는 시험이 있으면 고친다. `PaymentSubscriptionApi` 를 직접 만든 가짜는 `cancelScheduledChange` 를 더해야 타입이 맞는다.

### Changed — 카탈로그 리뷰 반영 (2026-10-29)

- `AddPriceDialog`: 「이 가격을 대신함 (선택)」 - 같은 주기 · 통화의 판매 중 가격을 고르면 `replaces` 로 보내 옛 가격 중지와 새 가격 추가를 한 번에 한다(`prices` · `locale` prop). 칸 오류 `replaces` 를 그 칸 아래에 보인다.
- `@skeleton/time`: `formatEnd(iso, { zone, locale })` - 끝은 열린 구간이라 자정 정각이면 전날 날짜만, 아니면 날짜 + 시각. 행사 끝 안내(`SubscriptionPlanList` · `PricingTable`)가 쓴다.
- 샘플 랜딩: 상품의 짧은 주기 가격이 월, 긴 주기 가격이 연이다(로컬 시드의 3분 · 36분 주기도 가격표에 나온다). 가격표가 없으면 푸터의 「요금제」 링크도 없다.
- 앱 API 클라이언트가 화면 언어를 `Accept-Language` 로 보내고, 언어를 바꾸면 `['payment', …]` 쿼리를 다시 읽는다(플랜 · 구독 이름이 서버에서 요청 언어로 온다).
- 운영 화면: 행사가를 켜고 시작을 비우면 지금부터로 채워 보낸다(시작 · 끝이 모두 없으면 상시 가격이 된다). 구독 상품은 등급 필수, 상품 · 가격 코드는 백엔드와 같은 모양(밑줄 허용 · 64자). 상품을 고칠 때 화면에 없는 언어의 글을 지우지 않는다. 가격 상태 「상품 판매 중지」, 결제사 링크는 그 결제사가 파는 통화 표(Paddle = USD)에만 · 끊기 전에 확인. 입력 오류가 칸 이름 없이 오면 `detail` 을 띠에 보인다.
- `PaymentConfig.currency`, 취소선 정가 앞의 낭독 전용 「정가」, 주기 단추는 가격 코드가 바뀌어도 고른 주기를 유지.

### Added — 상품 · 가격 카탈로그 읽기: 가격표 · 구독 화면이 DB 의 표를 읽는다 (2026-10-29)

백엔드 짝: kotlin-skeleton `catalog`(공개 읽기 `GET /catalog/products`) · `payment` 의 플랜 목록 칸 두 개(`productCode` · `regularAmount`).

- `@skeleton/payment`: `createCatalogApi(client, { basePath? })` · `useCatalogProducts(api, kind?, { meta? })` · 타입 `Catalog` · `CatalogProduct` · `CatalogPrice`, 통화 최소 단위 ↔ 기본 단위 `toMajorUnits` / `toMinorUnits`(자릿수는 `Intl`), `groupPlans` · `periodMinutes` · `regularAmountOf` · `periodUnitText`.
- `SubscriptionPlanList`: 같은 `productCode` 의 플랜을 카드 한 장으로 묶고(월 · 연은 카드 안 주기 단추), 행사 중(`regularAmount` 가 지금 금액보다 큼)이면 정가 취소선 + `saleEndsAtOf` 로 「○월 ○일까지」. `productCode` 가 없는 옛 서버는 지금처럼 플랜 하나가 카드 하나. 새 문구 `labels.subscription.plans.{intervalCaption, monthly, yearly, saleUntil}`.
- `@skeleton/marketing`: `PricingPlan.price` 의 주기는 `null` 일 수 있다(그 주기 화면에서는 카드를 숨기고, 연 가격이 하나도 없으면 월 · 연 토글이 없다). 행사가 `compareAt`(취소선) · `saleEndsAt`(+ `timeZone` prop) · `labels.saleUntil`. 새 도우미 `plansForInterval` · `hasYearlyPlans` · `regularMonthlyEquivalent` · `isFree`.
- 샘플: 랜딩 가격표는 사전의 무료 카드 + 공개 카탈로그(통화는 서버가 방문 나라로 정한 `currency`, 화면 언어는 서식만 · 읽는 중 · 실패 · 팔 상품 없음이면 가격표 자리를 그리지 않음). 구독 화면은 Paddle 미리보기 금액을 쓰지 않고 서버 표의 금액을 쓰며, 플랜 이름은 서버 이름이다.

#### Changed — 업그레이드 시 할 일

- 샘플의 `landing/pricingData.ts`(`pricingFor`) · `subscription/planName.ts` 와 사전 키 `landing.plan.pro.*` · `landing.plan.team.*` · `subscription.plan.*` 를 지웠다 - 가격 · 이름은 카탈로그에서 온다. 새 키 `landing.pricing.{saleUntil, cta, features.<상품코드>.<n>}`.
- `PricingPlan.price` 타입이 `{ monthly: number | null; yearly: number | null } | null` 로 넓어졌다 - `price.monthly` 를 숫자로 읽던 코드는 `null` 을 다뤄야 한다.

### Added — 알림센터 보강: 안 읽은 수 전용 조회 · 링크 · 묶음 · 종류별 끄기 (2026-10-28)

백엔드 짝: kotlin-skeleton `notification` · `notification-jdbc` · `notification-sse`(같은 묶음). `@skeleton/notifications` 1.1.0 → 1.2.0.

- `createNotificationsApi`: `unreadCount()`(`GET …/unread-count`) · `preferences()`(`GET …/preferences`) · `setPreference(type, muted)`(`PUT …/preferences/{type}`). `unreadCountQuery` 는 전용 엔드포인트를 쓴다(아래 「업그레이드 시 할 일」).
- 타입: `NotificationItem.link` · `.collapsedCount`, `NotificationEvent.link` · `.collapseKey`, `NotificationPreference`. 링크는 앱 안 경로(`/` 로 시작, `//` 아님)만 인정하고 클라이언트도 다시 확인한다.
- `NotificationList` · `NotificationBell`: `onOpen`(링크 있는 줄의 제목이 밑줄 링크, 누르면 읽음 + 대화상자 닫기 + 이동은 앱이) · `describe`(제목 · 내용을 앱이 다시 정함) · `collapsedLabel`(묶인 줄의 수 배지). 실시간 `ingest` 는 `collapseKey` 가 있으면 안 읽은 수를 +1 하지 않고 다시 읽는다.
- 새 부품 `NotificationPreferences` + 훅 `usePreferences` · `useSetPreference` - 서버가 알려 준 종류마다 스위치(즉시 저장).
- `NotificationPreferences`: 불러오기 실패는 오류 띠 + 다시 시도 단추(`errorMessage` · `retryLabel`), 저장 실패는 목록 위 한 줄(`saveErrorMessage`), 저장 중인 줄마다 `busy`(여러 줄을 잇달아 눌러도). `NotificationBell` 이 `describe` · `collapsedLabel` 을 직접 받는다(`listProps` 로도 계속 된다).
- 링크 확인: 백슬래시 · 제어 문자(C0 · DEL · C1)를 어디서든 거절하고, 정규화한 경로가 `//` 로 시작해도(`/a/..//x`) 거절한다.
- 샘플: 종과 대시보드 「읽지 않은 알림」 카드의 줄을 누르면 읽음 + 해당 화면으로 이동, 설정에 「알림」 카드(노트 수정 · 댓글 · 답글 · 보상, 불러오기 · 저장 실패 문구 포함), 실시간 연결이 45초 유휴 감시(백엔드 심장박동 15초).

#### Changed — 업그레이드 시 할 일

- `unreadCountQuery` 가 `GET …/unread-count` 를 요구한다(예전엔 `unreadOnly&size=1` 의 `totalElements`) - 백엔드를 같이 올리지 않으면 종의 안 읽은 수가 404 가 된다.
- `NotificationsApi` 를 직접 만든 가짜(테스트 · 스토리)는 `unreadCount` · `preferences` · `setPreference` 를 더해야 타입이 맞는다. `NotificationItem` 리터럴은 `link` · `collapsedCount` 를 더한다.

### Added — 쿠폰 운영 보강 (2026-10-29)

- `@skeleton/rewards/admin`: `AdminCouponDefinition`(정의 한 건 — 현황 카드 · 발급 내역 표 · 회수) · `AccountSearch`(이메일 · 로그인 아이디로 찾아 고르기 — 계정 id 직접 입력 칸 대신) · 쿠폰 만들기에 발행 기간(`issueStartsAt` · `issueEndsAt`, 밖이면 `COUPON.ISSUE_CLOSED`)과 사용 시작(`validFrom`). `createRewardsAdminApi` 에 `couponStats` · `listDefinitionCoupons`.
- `AdminPoints` 의 계정 id 입력 칸은 `searchAccounts`(선택 prop)로 바뀌었다 - 앱은 `account.read` 가 있을 때만 준다. 쿠폰 「계정에 주기」도 검색해서 골라 담는다. 쿠폰 응원 · 구독 선택지는 사용 시작(서버 시계) 전 쿠폰을 뺀다.
- 사용자 쿠폰함: 사용 시작 전 쿠폰은 「○월 ○일부터 쓸 수 있어요」.
- 샘플: `/admin/coupons/:id` · `/admin/accounts/:id`(읽기), 운영 메뉴를 「운영」 드롭다운 하나로 묶음(운영자의 상단 메뉴가 알림 · 로그아웃 · 언어 단추를 덮던 것), e2e `rewards.e2e.ts` 에 현황 숫자 시나리오.
- `@skeleton/ui` `AppShell`: 내비 링크가 많으면 액션을 덮지 않고 내비 안에서 다음 줄로 감긴다(640px 아래의 가로 스크롤 띠는 그대로).

### Added — 이벤트 · 보상 (출석 · 친구초대 · 쿠폰 · 포인트) · 결제 할인 · 역할 위계 (2026-10-28)

백엔드 짝: kotlin-skeleton `campaign` · `coupon` · `point` · `reward`(+ `*-jdbc`), `payment` 의 할인 · 0원 · 결제 면제, `authz` 의 역할 위계. 모두 붙인 만큼만 열린다 - 안 붙인 앱의 결제 · 권한 화면은 그대로.

- 새 패키지 `@skeleton/rewards`(capability `rewards`, 하위 경로 `/campaign` · `/coupon` · `/point` · `/admin`): `createRewardsApi`(C-R) · 훅 · `AttendanceCard` · `InviteCard` + `useReferralCapture`(링크 `?ref=` 30일 보관 → 로그인 뒤 한 번 claim, 서버가 답했으면 맞든 틀리든 지움) · `CouponWallet` · `RedeemCodeForm` · `CouponPicker`(결제 패키지를 import 하지 않는다 - 앱이 `discounts` 와 견적을 잇는다) · `stageSummary`(「첫 1회 무료, 이후 3회 50%」) · `PointBalance` · `PointHistory`, ko/en 문구.
- `@skeleton/rewards/admin`(capability `rewards-admin`): `AdminCampaigns` · `AdminCouponDefinitions` + `StageEditor` · `AdminPoints` · `AdminRewardGrants`, `createRewardsAdminApi`(C-ADM), `can(key)` 로 단추 숨김. 권한 `campaign.manage` · `coupon.manage` · `point.manage` · `reward.operate`.
- `@skeleton/payment`(칸을 더하기만): `Order` 의 `originalAmount` · `discountAmount` · `discounts[]` · `settlement`(`PROVIDER` · `FREE` · `EXEMPT`), `CreateOrderInput.discounts` · `StartSubscriptionInput.discounts`, `quote`(장부 · 얇은 호출) · `useQuote`, `checkoutToOpen`(무료 · 면제 주문은 결제창 없이 결과로), `SettlementBadge`(「무료(쿠폰)」 · 「결제 면제」), 금액 줄(상품 금액 · 할인 · 결제 금액), `MySubscriptionCard` 「다음 결제 n원(할인 m회 남음)」, 운영 목록 「결제 방식 → 결제 면제」 필터, 면제 · 무료 주문의 환불 · 결제사 맞추기 숨김, `discountErrorMessage`. 주문 · 구독 시작의 `Idempotency-Key` 의도에 쿠폰이 들어간다(다른 쿠폰으로 다시 눌러도 처음 주문을 되돌려 받지 않는다).
- `@skeleton/auth/admin`: 역할 위계(`includes`) - 포함할 역할 고르기(순환 후보는 이유와 함께 잠김), 물려받은 권한은 체크 · 잠금 · 「CS에서 물려받음」, 표의 「포함하는 역할」 열, `AUTHZ.ROLE_CYCLE` · `INCLUDE_UNKNOWN` · `ROLE_INCLUDED` 문장.
- `@skeleton/api-client` `ErrorCodes`: `CAMPAIGN_*` · `COUPON_CODE_*` · `POINT_INSUFFICIENT` · `PAYMENT_DISCOUNT_*` · `PAYMENT_NOTHING_TO_REFUND` · `AUTHZ_ROLE_CYCLE` · `AUTHZ_INCLUDE_UNKNOWN` · `AUTHZ_ROLE_INCLUDED`.
- 샘플: `/rewards`(출석 · 초대 · 포인트) · `/rewards/coupons`(쿠폰함) · 응원하기와 구독 시작에 쿠폰 고르기(응원하기는 견적으로 할인 뒤 금액 미리보기) · `main.tsx` 의 초대 코드 보관 · 운영 `/admin/campaigns` · `/admin/coupons` · `/admin/points` · `/admin/reward-grants`. e2e `rewards.e2e.ts`(출석 · 쿠폰 결제 · 무료 이용권 · 이벤트 끄기 · 결제 면제)와 `authzRoles.e2e.ts` 의 위계 걸음 - 백엔드를 합친 뒤에 돌린다.

### Fixed — Dialog 의 닫기 알림 (2026-10-28)

- `@skeleton/ui` `Dialog`: × · Esc · 바깥(`open={false}`)에서 닫기는 정리용 `onClose` 가 **정확히 한 번** 불린다(× 로 닫을 때는 버튼이 알렸으니 뒤따르는 닫기는 건너뛴다). 바깥에서 닫을 때는 창을 닫고 포커스를 돌려준 뒤 마지막에 부른다. 예전에는 브라우저의 늦은 `close` 이벤트가 불렀는데, 그 사이 부모가 다시 열려고 `open` 을 켰다면 그 이벤트의 `onClose()` 가 새 열기를 되돌려 창이 다시 열리지 않는 드문 경합이 있었다(환불 창이 닫힌 사이 승인이 오류로 끝나 다시 열리는 스토리가 가끔 실패). 시점만 이벤트에서 닫는 순간으로 옮겼다. 바닥글 취소 버튼이 `onClose` 를 직접 부르는 `ConfirmDialog` 등은 별개다(기존과 같음). 중간 커밋 66300d6(늦은 이벤트를 아예 삼켜 정리가 끊김)은 6ce0f78 이 대체했다.
- `@skeleton/payment` 스토리: 모름이 된 환불의 유예(실제 100ms · 400ms 창)를 보는 두 스토리는 멈춘 시계 위에서 돈다 - 부하가 큰 기계에서 창을 놓쳐 가끔 실패하던 것.

### Changed — 검사를 푸시용 빠른 것과 하루 한 번 전체로 나눔 (2026-10-26)

- CI: 같은 ref 의 앞선 실행은 취소(`concurrency`). `sample-e2e` 는 핵심 5개 파일(journey · board · account · payment · authzRoles)만 돈다 — `pnpm e2e:sample e2e/<파일>` 처럼 파일 경로를 인자로 주면 그 파일만 돈다. 새 `nightly.yml`(매일 한국 새벽 + 수동)이 e2e 18개 전부(+ 재동의 필터를 켠 `legal.e2e.ts` 한 번 더)와 `test-new-project.sh --full` 을 돈다. 찍은 프로젝트에는 따라가지 않는다.
- `scripts/test-new-project.sh --core`: 서로 겹치지 않는 조합(기본 · packages · ssr-without-storybook · 레시피 셋)만 — `new-project.yml`(push/PR)이 쓴다. 3·5·6·7 은 레시피가 품는다. `--full` 은 그대로 열 조합.
- 테스트: ui Badge · Spinner · Stat · Progress · Skeleton 의 서버 렌더 테스트를 스토리 play 로 일원화(스토리에 없던 단정은 옮김), `tokens.wiring` 의 docs 표 검사와 `capabilities.skeleton` 의 실제 카탈로그 검사 3개는 CI 의 `tokens:check` · `capabilities:check` 가 같은 함수를 불러 삭제, affordance CSS 테스트 7파일을 `tests/affordance.css.test.ts`(+ 참조 앱의 `apps/sample/src/components/affordance.test.ts`)로 통합.

### Added — 관리자 대시보드 (2026-10-26)

백엔드 짝: kotlin-skeleton `dashboard`(+ `dashboard-jdbc` · `dashboard-cloudflare` · `dashboard-ga`), `/api/v1/admin/dashboard`, 권한 `dashboard.read`.

- 새 패키지 `@skeleton/dashboard`(capability `admin-dashboard`): `createDashboardApi`(개요 · 순위 전체 보기 · 실시간 · 화면 설정) · `useDashboard`(60초 갱신, 탭이 숨으면 멈춤) · `useDashboardZone`(「오늘」 · 7일 · 30일을 서버 시간대로) · `useRanking` · `useRealtime` · `useDashboardLayout`, 화면 `DashboardView`(기간 · 직전 기간 비교 → 숫자 타일 + 누르면 바뀌는 SVG 추이 그래프 → 탭 달린 순위 카드 → 퍼널 → 앱 통계) 와 부품 `MetricTiles` · `MetricChart` · `RankingCard` · `FunnelBars` · `TrendChart` · `RealtimeBadge`(「지금 N명」) · `EditableCard`. 차트 라이브러리 없음. 출처가 없으면 그 타일 · 탭만 「키를 넣으면 보입니다」 안내, 오늘 분은 Cloudflare 「약 n분 전 기준」 · GA 「GA 는 어제까지(n시 적재)」. 문구는 영어 기본 + `koDashboardLabels`.
- 편집 모드: 타일 · 카드 끄기, 카드 순서(▲▼ · 끌어서), 「완료」로 저장 - 서버(계정별), 저장소가 없으면 브라우저.
- `@skeleton/api-client` `ErrorCodes` 에 `DASHBOARD_*` 넷.
- `@skeleton/marketing`: `createAnalyticsLoader({ consent, gaMeasurementId?, cfBeaconToken? })` - GA(gtag)는 동의 범주 `analytics` 가 켜진 뒤에만(끄면 `analytics_storage: denied`), Cloudflare 비콘은 쿠키 없이 토큰이 있으면. `start()` 를 부를 때만 움직인다.
- 샘플: `/admin/dashboard`(`dashboard.read`)와 관리자 메뉴 첫 항목, `main.tsx` 가 `VITE_GA_MEASUREMENT_ID` · `VITE_CF_BEACON_TOKEN` 으로 분석 로더를 시작한다. e2e `dashboard.e2e.ts` + 가짜 Cloudflare · GA(`E2E_FAKE_ANALYTICS=0` 이면 끈다) - 백엔드를 합친 뒤에 돌린다.

### Added — 권한으로 화면 가리기 (2026-10-24)

백엔드 짝: kotlin-skeleton 의 권한(역할 → 권한 매핑, `GET /auth/me` 의 `permissions`). 하드코딩한 `ADMIN` 은 화면에서 사라진다. `RequireRole` · JWT `roles` 는 그대로 남는다.

- `@skeleton/auth`: `AuthPrincipal.permissions: string[] | null`(전권은 `['*']`, `null` = 아직 모른다) · `hasPermission(list, key | keys)` · `usePermission(key)` · `useCan()` · `<RequirePermission permission | anyOf forbidden pending redirectTo>`(로그인 안 함 → 로그인, 권한 없음 → 「접근 차단」 안내 - 세션은 그대로) · `WirePrincipal`.
- `AuthApi.me()` · `AuthTokenResponse.principal` 의 타입이 `WirePrincipal`(권한이 선택)이 됐다. `AuthPrincipal` 을 직접 만들어 쓰던 테스트 · 스토리는 `permissions`(`[]` 또는 `null`)를 더해야 한다.
- `@skeleton/auth/admin`: `AdminAccounts` · `AdminAccountsTable` 의 `can` prop(정지 · 해제 · 복구 = `account.manage`, 역할 부여/회수 = `account.roles`), `rowActions(account, roles, can?)`. 메뉴가 비는 줄은 ⋯ 를 그리지 않는다. `can` 을 안 주면 전과 같다.
- `@skeleton/payment/admin`: `AdminOrderPanel` · `RefundRequestTable` · `WebhookEventTable` 의 `can` prop - 환불 · 요청 승인/거절 = `payment.refund`, 결제사와 맞추기 · 닫기 · 웹훅 다시 처리 = `payment.operate`. `PAYMENT_PERMISSIONS` · `CanFn` 내보내기. `can` 을 안 주면 전과 같다.
- `@skeleton/auth/admin`: `AdminRoles`(역할 목록 · 만들기 · 권한 고르기 · 고치기 · 지우기, 전권 행 잠금, `AUTHZ.*` 오류 문장) · `createAdminRolesApi` · `roleErrorMessage` · `defaultAdminRolesLabels` / `koAdminRolesLabels` / `mergeRolesLabels`. 백엔드 `authz` 모듈(`skeleton.authz.admin.enabled=true`)과 `authz.roles` 권한이 필요하다. `@skeleton/api-client` `ErrorCodes` 에 `AUTHZ_*` 일곱 · `ACCOUNT_ROLE_UNKNOWN` · `ACCOUNT_ROLE_ESCALATION`, `AuthLabels` 에 **새 필수 문구 키** `errorRoleUnknown` · `errorRoleEscalation`.
- 샘플: `/admin/roles`(`authz.roles`)와 메뉴 한 줄, 계정 화면의 줄 수 있는 역할이 서버의 `GET /admin/accounts/assignable-roles`(`AdminAccountsApi.assignableRoles()`, 역할 모듈이 없는 서버도 답한다)에서 온다(하드코딩 `ADMIN` · `MODERATOR` 제거 - `noHardcodedRoles.test.ts` 예외 없음). 403 · 404 면 역할 부여 메뉴가 비어 있다. e2e `authzRoles.e2e.ts`(CS 만들기 → 부여 → 환불 승인은 되고 맞추기는 403 → 회수 즉시 403)는 써 두었지만 kotlin 을 합친 뒤에 돌린다.
- 권한이 화면에 반영되는 시점: 로그인 · 갱신 응답의 principal 이 `permissions` 를 싣고(백엔드 계약) 그 값을 쓴다. 안 싣는 옛 서버는 세션이 `/auth/me` 로 읽는다. 아직 모르는 동안 `principal.permissions` 는 `null`(권한 없음 `[]` 과 다르다)이고 `RequirePermission` 은 아무것도 그리지 않는다(`pending` prop). 토큰이 갱신되면(갱신기 · 다른 탭이 저장소에 직접 쓴다) 같은 계정의 이전 권한을 이어 쓰며 `/auth/me` 로 확인해서, 메뉴가 사라지지 않는다. `/auth/me` 가 실패하면 몇 번 다시 묻고 멈춘다. 운영자가 권한을 바꾸면 다음 갱신 · 새로고침 때 바뀌고, 그 전에 누른 호출은 서버가 403 을 주어 「접근 차단」 안내가 뜬다(즉시 푸시는 없다). **`AuthPrincipal.permissions` 의 타입이 `string[] | null`**.
- 권한 상승을 화면에서 미리 거른다: `AdminAccounts` · `AdminAccountsTable` 의 `assignableRoles` 가 `{ name, permissions }`(`AssignableRole`)도 받고, `callerPermissions`(= `principal.permissions`)를 주면 역할 부여 · 회수는 그 역할의 권한이 호출자 권한 안일 때만(전권 역할은 `*` 일 때만), 정지 · 해제 · 복구는 대상 계정의 모든 역할이 호출자 권한 안일 때만 메뉴에 나온다(`rowActions(account, roles, can, caller)`). 이름만 주면(`string`) 전과 같다. `ACCOUNT.ROLE_ESCALATION` 문구는 회수 · 계정 명령도 아우른다.
- `AdminRoles` 의 `callerPermissions`(= `principal.permissions`): 주면 내게 없는 권한의 체크 상자는 켜기도 끄기도 못 하게 잠기고(이유 표시), 그런 권한을 가진 역할의 지우기 단추도 잠긴다(서버의 권한 상승 규칙과 같다). `AdminRole.description` 은 `string | null`.
- 권한을 받으려다 포기하면(`AuthState.permissionsFailed`) `RequirePermission` 이 빈 화면 대신 「권한을 불러오지 못했어요 · 다시 시도」(`failed` · `labels` prop)를 보이고, 단추가 `retryPermissions()`(새 세션 메서드 · `useAuth()` 에도 있다)로 다시 묻는다. **새 필수 문구 키** `AuthLabels.permissionsLoadFailed` · `permissionsRetry`.
- 샘플: 줄 수 있는 역할 목록은 `account.roles` 가 있을 때만 묻고(`assignableRolesKey`), 기본 역할(`USER`, 권한 없음)도 목록에 들어온다.
- 샘플: `/admin/payments` 는 `payment.read`, `/admin/accounts` 는 `account.read` 로 라우트를 가리고 메뉴도 항목마다 그 권한이 있을 때만 그린다(`ADMIN` 문자열 없음 - `noHardcodedRoles.test.ts` 가 지킨다).

### Added — 카카오페이 · 네이버페이 정기 결제 (2026-10-20)

- `billingAuth.kind` `KAKAOPAY_BILLING_REDIRECT` · `NAVERPAY_BILLING_REDIRECT`: `openBillingAuth` 가 SDK 없이 서버가 예약한 주소(카카오페이 PC · 모바일 / 네이버페이 등록창)로 구매자를 보낸다(`navigate` · `isMobile` 주입). `readBillingReturn` 이 `kind` 로 갈라 카카오페이(`result` · `pg_token`) · 네이버페이(`resultCode` · `reserveId` · `tempReceiptId`)의 돌아온 주소를 읽는다 - 성공은 `{ ok: true, providerPayload }`(그대로 `activate` 로), 닫음은 `CANCELED`. `useActivateSubscription` 변수가 `{ id, providerPayload }` 도 받는다(`{ id, authKey }` 는 그대로).
- `PaymentConfig.subscriptionChoices`(구독 시작 때 고를 수 있는 결제사) · `StartSubscriptionInput.provider` / `returnOrigin` · `Subscription.easyPayBrand` · `ActivationPayload`. 같은 플랜을 다른 결제 수단으로 다시 시작하면 다른 의도라 멱등 키가 바뀐다. 「내 구독」 카드는 카카오페이 · 네이버페이면 앱 이름을 보인다.
- 샘플: 구독하기에 「결제 방법」 고르기(`subscriptionChoices` 가 둘 이상일 때), 돌아오기 화면이 세 결제사의 값을 받는다. e2e 의 가짜 카카오페이 · 네이버페이에 정기 경로 · 가짜 등록창이 더해졌다.
- 운영자: 막힌 구독 결제 닫기(`CloseSubscriptionChargeDialog`)는 서버가 `409 ORDER_CLOSE_NEEDS_CONFIRMATION` 을 주면(주문 번호로 결제를 물을 수 없는 카카오페이의 결제 키 없는 주문) 「결제사 화면에서 직접 확인했어요」 칸을 받고 `onConfirm(true)` 로 알린다(`closeSubscriptionCharge(id, { confirmedAtProvider })`). 새 검토 사유 `SUBSCRIPTION_TOKEN_MISSING`. **새 필수 문구 키**: `closeChargeDialog.errors.needsConfirmation` · `closeChargeDialog.confirmedAtProvider` · `reviewReason.SUBSCRIPTION_TOKEN_MISSING`. `onConfirm` 은 이제 인자 하나(boolean)를 받는다.
- **주의**: `BillingAuth.clientKey` 는 이미 `string | null` 이었고, 카카오페이 · 네이버페이 구독은 `null` 이다(`billingAuth.attributes` 의 주소가 그 몫).

### Added — Paddle 환불 · 구독 결제 환불의 「구독도 해지」 선택 · 환불 못 하는 결제사 (2026-10-20)

- `@skeleton/payment/admin`: 구독 결제(`SUBSCRIPTION_INITIAL` · `SUBSCRIPTION_RENEWAL`)의 환불 창(`AdminRefundDialog` 직접 · 승인)에 「전액 환불되면 구독도 해지」 체크(기본 켜짐, 끄면 `endSubscription: false` 가 본문에 실린다 - 선택이 의도의 일부라 멱등 키가 바뀐다). `OperatorRefundInput.endSubscription` · `approveRefund(id, amount?, endSubscription?)` · `useApproveRefund` 변수 `{ id, amount?, endSubscription? }`. 켜 둔 채면 지금과 같은 요청이 나간다.
- 서버가 `refundBlock`(`UNSUPPORTED` · `PROVIDER_OFF` · `MODE_MISMATCH`)을 알리면 「환불하기」 · 「요청대로 환불하기」(`AdminOrderPanel` · `RefundRequestTable`)가 `aria-disabled` 로 막히고 이유가 옆에 적힌다(거절은 그대로). `AdminOrder.refundBlock` · `AdminRefund.refundBlock` · `AdminRefund.keepSubscription` · `AdminRefund.orderKind`(모두 선택 - 옛 서버는 칸이 없다). `409 PAYMENT.REFUND_UNSUPPORTED` 는 `RefundProblem` 의 `unsupported`(`PaymentLedgerErrorCodes.REFUND_UNSUPPORTED`).
- **새 필수 문구 키**(`labels` 를 통째로 만들어 주는 앱은 채워야 한다): `PaymentAdminLabels.refundBlock`, `refundDialog.endSubscription`, `refundDialog.errors.unsupported`. 환불 줄 문구: `PROVIDER_PENDING` 은 「결제사의 환불 결과를 기다리고 있어요 …」로 바뀌었고(결제사 무관한 말) `PROVIDER_REJECTED`(결제사가 거절 - 다시 환불할 수 있다)가 더해졌다.
- `@skeleton/payment`: **차지백**(Paddle) - `RefundStatus` 에 `REVERSED`(이뤄졌던 환불이 분쟁에서 이겨 되돌려짐, 「환불 되돌려짐」), `RefundReasonCode` 에 `CHARGEBACK`(「카드사 이의 제기(차지백)」), 이력 종류 `CHARGEBACK_REVERSED`. **새 필수 문구 키**: `refundStatus.REVERSED` · `refundReason.CHARGEBACK` · `PaymentAdminLabels.eventTypes.CHARGEBACK_REVERSED` (+ 환불 줄 문구 `PROVIDER_REJECTED`). 모르는 값은 중립 글자로 그리는 규칙은 그대로다.
- 샘플 e2e: 가짜 Paddle 에 환불(`GET /transactions/{id}` · `POST /adjustments` - 기본은 검토 중, `{ decide }` 로 결정 · `adjustment.created/updated` 웹훅)이 더해졌고 `paddle.e2e.ts` 가 구독 결제 환불을 끝까지 돈다(검토 중 → 승인 웹훅 → 구독 유지 / 구독도 해지 → Paddle 에 즉시 해지). 차지백도 가짜 Paddle 이 만든다(`{ chargeback }` · `{ winDispute }`) - 차지백 줄 → 구독 끝 + 해지 → 분쟁에서 이김 → 환불 되돌림(주문 `PAID`, 구독은 그대로 끝남).

### Fixed — 다이얼로그 · e2e (2026-10-19)

- `@skeleton/ui` `Dialog`: 닫자마자 다시 열면 앞선 닫기의 늦은 `close` 이벤트가 새로 열린 창을 닫을 수 있었다(부하가 크면 열림 직후 창이 사라지는 스토리 실패로 보였다). 지금 열려 있으면 그 이벤트를 `onClose` 로 올리지 않는다. `ConfirmDialog` 의 확인 문구 비우기는 닫힘 이벤트 대신 `open` 이 켜지는 순간으로 옮겼다.
- 샘플 e2e: `boardGuest` 가 끝나면 글 주인(USER)의 알림을 읽음으로 돌린다(손님 댓글이 남긴 알림이 뒤 파일 `journey` 의 「안 읽은 알림 없음」을 깼다). `journey` 는 시작할 때 스스로 알림을 비운다. e2e 백엔드의 로그인 시도 한도(계정 · IP)를 올린다(CI 의 kakaopay 로그인 429 는 재현하지 못했다 - 파일이 늘어 10분 창의 한도에 닿았다는 추정).

### Changed — 결제 돌아오기 · 표시 (2026-10-19)

- `CreateOrderInput.returnOrigin`(선택): 주문을 만들 때 결제를 시작한 화면의 origin 을 서버에 알린다. 샘플 `startCheer` 는 `window.location.origin` 을 보낸다(서버 허용 목록에 있을 때만 쓰인다).
- `Order.easyPayBrand`(선택, 옛 서버는 칸이 없다): 간편결제의 브랜드 코드(`KAKAOPAY` · `NAVERPAY` · `TOSSPAY` …). `cardDisplay` 가 「카카오페이 · 신한카드 ····374\*」처럼 앱 이름 뒤에 카드를 붙이고, `adminMethodDisplay`(새) 가 운영자 화면에 「카카오페이 · 토스 경유」 · 「… · 직접」처럼 경로를 붙인다. 샘플의 `Cheer.easyPayBrand` 도 같다.
- **새 필수 문구 키**(`labels` 를 통째로 만들어 주는 앱은 채워야 한다 - 안 채우면 타입 검사가 깨진다): `PaymentLabels.easyPayBrands`, `PaymentAdminLabels.routes`.
- 운영자 결제 한 건의 이력(`PaymentEventList`)이 **최신 것이 위**로 바뀌었다(서버는 오래된 것부터 준다).

### Added — 게시판: 비회원 쓰기 · 승인 대기 · 고친 내용 승인 · 댓글 사진 (2026-10-17)

- `@skeleton/board`: 공개 영역이 켜진 서버의 `attachmentUrls`(글 · 댓글, 공개된 항목만) · `boardApi.postAttachmentAccess` / `commentAttachmentAccess`(승인 전 · 판 사진의 5분 서명 주소) · `AttachmentAccess` 타입. `PostDetail` 이 `renderAttachment` 를 주면 글의 사진도 그린다. 견본의 `BoardPicture` 가 공개 주소가 있으면 그것으로, 없으면 서명 주소로 그리고, 로그인하지 않은 사람에게는 반응 단추를 숨긴다. e2e `boardGuest` 에 「승인 전 비공개 → 승인하면 공개 → 가리면 사라짐」 단계.
- 견본: 비회원 사진 - 로그인하지 않은 사람도 `storage.web.guest`(서버가 켠 경우)로 이미지를 올려 댓글에 붙인다(`createStorageApi(client, { presign: '/storage/guest/presign' })`, 10 MB · 이미지 넷, 미리보기는 못 받아 「사진을 붙였어요」 줄). `Picture` 가 내려받기 실패를 삼킨다. e2e `boardGuest` 에 비회원 사진 단계.
- `@skeleton/board`: 비회원 칸(`GuestFields`, 이름 + 비밀번호 + 캡차 자리, 비밀은 헤더로만), `(guest)` 표시, 승인 대기 표시 · 승인/가리기, 글 주인의 댓글 관리(`canManageComments`), 고친 내용 비교 + 승인/거절(`pendingRevision`), 댓글 사진(`attachmentPicker` · `renderAttachment`), 새 API/훅(`updateBoard` · `decide…Revision` · `listPendingComments` · `listCommentRevisions` · `usePendingComments` …), `useOwnGuestIds`. 서버가 켜지 않으면 새 키가 없고 화면은 같다. `ErrorCodes.BOARD_CAPTCHA_FAILED`(`@skeleton/api-client`).
- 참조 앱(`apps/sample`): `/board` 가 로그인 없이 열린다(서버 `allow-anonymous-read`) - 비회원 글 · 댓글, 운영자의 대기 목록, 로그인한 사람의 댓글 사진. 새 e2e `boardGuest.e2e.ts`.

### Added — 네이버페이 직접 연동 (단건 결제 · 취소 · 환불) — 토스 계약 없이

- `checkout.kind === 'NAVERPAY_REDIRECT'`: 서버가 결제를 이미 예약했다(금액 · 주문 번호는 장부의 값 - 구매자가 못 바꾼다). `openCheckout` 이 SDK 없이 구매자를 서버가 준 결제창 주소(`attributes.windowUrl`, http(s) 절대 주소만 - 아니면 던진다)로 보낸다(`navigate` 로 바꿀 수 있다). 간편결제 단추가 따로 없어 `easyPay` 를 주면 던진다. `checkoutCanOpen` 이 이 결제창도 가른다(공개 키가 `null` 인 것이 정상).
- `readNaverPayReturn(search)`: 서버 설정의 돌아올 주소로 붙어 온 `?kind=NAVERPAY_REDIRECT&order=…&resultCode=Success&paymentId=…` / `resultCode=UserCancel` / 그 밖의 `resultCode` 를 읽는다(금액은 주소에 없다). 승인은 토스처럼 `confirmOrder(id, { providerPaymentId: paymentId, amount })`. 백엔드 `payment-naverpay`. 견본 `PaymentReturnPage` 는 읽은 주문의 금액과 결제 번호로 승인을 한 번 보내고, `CheerPage` 의 「결제 방법」 고르기에 네이버페이가 나온다. e2e: 가짜 네이버페이 `apps/sample/e2e/fakeNaverPay.ts` + `naverpay.e2e.ts`. 인증값이 가맹 심사 뒤에야 나와 진짜 네이버페이로는 돌려 보지 못했다.

### Added — 카카오페이 직접 연동 (단건 결제 · 취소 · 환불) — 토스 계약 없이

- `checkout.kind === 'KAKAOPAY_REDIRECT'`: `openCheckout` 이 SDK 없이 구매자를 서버가 준 결제창 주소(`attributes.pcUrl` · `mobileUrl`, http(s) 절대 주소만 - 아니면 던진다)로 보낸다(`navigate` · `isMobile` 로 바꿀 수 있다). 카카오페이에는 간편결제 단추가 따로 없어 `easyPay` 를 주면 던진다. `checkoutCanOpen(checkout)`: 열 수 있는 결제창인가(토스 · Paddle = 공개 키, 카카오페이 = 결제창 주소 - 공개 키가 `null` 인 것이 정상이다).
- `readKakaoPayReturn(search)`: 서버 설정의 돌아올 주소로 붙어 온 `?provider=kakaopay&order=…&result=success|cancel|fail&pg_token=…` 을 읽는다(금액도 결제 번호도 주소에 없다). `ConfirmOrderInput` 에 `approvalToken`(= `pg_token`)이 생기고 `providerPaymentId` 는 선택이다(서버가 주문에 박아 둔 거래 번호를 쓴다). 백엔드 `payment-kakaopay`.
- `PaymentConfig.choices`(같은 나라에서 열린 결제사 - 둘 이상이면 화면이 「결제 방법」을 고르게 한다) · `CreateOrderInput.provider`(고른 결제사 - 서버는 `choices` 안에서만 받는다). 같은 항목에 다른 결제사를 고르면 다른 의도라 `Idempotency-Key` 도 다르다. 견본 `CheerPage` 가 쓰고(토스 + 카카오페이가 둘 다 켜진 서버에서만 고르기가 보인다), 돌아온 화면(`PaymentReturnPage`)은 읽은 주문의 금액과 토큰으로 승인을 한 번 보낸다. e2e: 가짜 카카오페이 `apps/sample/e2e/fakeKakaoPay.ts` + `kakaopay.e2e.ts`.

### Added — 간편결제 단추 (토스 결제창 안 네이버페이 · 카카오페이 · 토스페이)

- `EasyPayButtons`(카드 단추 옆 테두리 단추 하나씩, 막힘은 `ariaDisabled` + `describedBy`, 누른 단추에만 스피너) · `easyPaysFor(config, provider)` · `EASY_PAY_CODES` · 라벨 `easyPay`(ko/en) · `PaymentConfig.easyPays`(백엔드 `GET /config`, 결제사 id → 코드 목록).
- `openCheckout(checkout, { easyPay })`: 토스 SDK 에 `card: { flowMode: 'DIRECT', easyPay }` 로 그 앱을 바로 연다. 그 주문의 `checkout.attributes.easyPays` 에 없는 코드(그리고 Paddle 결제창)는 SDK 를 불러오기 전에 던진다.
- 단건 결제 전용 - 자동결제(`openBillingAuth`) 카드 등록 창엔 간편결제가 없어 구독 화면에는 내지 않는다. 서버 목록이 비면 화면은 예전 그대로. 견본 `CheerPage` 가 쓴다. 백엔드: `skeleton.payment-toss.easy-pays`.

### Fixed — Paddle 결제 직후 화면이 옛 구독에서 멈추던 것

- `useMySubscription(api, { subscriptionId })` — 방금 시작한 구독의 id 가 보이고 `PENDING` 을 벗어날 때까지 되묻는다. 같은 계정의 옛 `ENDED` 구독이 먼저 읽혀도 답으로 치지 않는다(해지 후 재구독 · 같은 계정으로 연달아 도는 e2e 에서 화면이 「없음」에 멈추던 구멍). 견본 `SubscriptionReturnPage` 가 반환 주소의 구독 id 를 넘긴다. `untilActive: true` 만 쓰던 호출은 그대로. 토스 구독(`activate` 응답 · id 일치)과 단건 주문(`orderQuery` 가 id 로 조회)은 이미 같은 구멍이 없다.

### Added — 한 서버에 프로젝트 여럿 (개발 · 정적 빌드 · 서버 렌더)

백엔드가 요청 Host 로 프로젝트를 고르는 구성(`docs/multi-project.md`)에 맞췄다. 설정이 없으면 지금과 같다.

- 개발: `apps/sample/devProxy.ts` — `<이름>.localhost` 로 열면 그 Host 가 `/api/v1` 프록시를 지나 백엔드까지 그대로(+ `X-Forwarded-Host`). `localhost` · IP · 터널은 예전 그대로.
- 정적: `vite build --mode <프로젝트>` 가 `.env.<프로젝트>` 로 프로젝트별 산출물을 낸다. API 의 https 공개 주소가 프로젝트 자신의 값으로 없으면 빌드가 멈춘다(`projectBuild.ts`). Pages 설정은 문서에.
- 서버 렌더: `apps/starter-ssr` 에 `PROJECTS_FILE` — 한 Node 서버가 Host 로 프로젝트별 번들을 골라 그린다(목록 밖 Host 421 · `/healthz` 는 Host 무관 · `/assets` Host 별 · 백엔드 호출에 `X-Forwarded-Host`). 프로젝트 빌드는 `pnpm --filter starter-ssr build:project <이름>`. 루트 `tests/ssr.safety.test.ts` 에 프로젝트·요청 사이 누출 검사.

### Changed — 결제사 · 나라는 서버가 정한다

- `PaymentConfig` 에 `country` · `provider` · `cancelPolicy`(`PaymentCancelPolicy`). `StartSubscriptionInput` · `CreateOrderInput` 에서 `country` · `provider` 를 뺐다(서버가 접속 나라로 정하고 본문 값은 읽지 않는다). 운영자 라벨에 `BUYER_COUNTRY_KR`.
- 견본 앱: 「나라 고르기」 칸과 `chooseProvider`/`VITE_PAYMENT_PROVIDER` 를 없애고 `CountryPolicyNotice`(결제 국가 + 그 나라의 해지·환불 규칙 두세 줄 + 환불 정책 링크, 보여 주기 전용)로 바꿨다. e2e 는 컨텍스트의 `CF-IPCountry` 헤더로 나라를 정한다. `capabilities.json` 에 `payment-paddle` 을 맞췄다.

### Added — 운영자의 막힌 구독 결제 닫기(`@skeleton/payment/admin`)

백엔드 `POST /admin/payments/orders/{id}/close`(HTTP 계약)에 맞췄다.

- `closeSubscriptionCharge` · `useCloseSubscriptionCharge`, `AdminOrderPanel` 의 `onCloseCharge`(확인 중으로 남은 구독 결제에만 「결제 안 됨으로 닫기」), `CloseSubscriptionChargeDialog`. 주문의 `kind` 에 `SUBSCRIPTION_CHANGE`.

### Added — 환불 요청을 운영자가 금액 고쳐 승인(`@skeleton/payment/admin`)

백엔드 `POST /admin/payments/refunds/{id}/approve` 의 선택 본문 `{amount}`(HTTP 계약)에 맞췄다. 금액을 고치지 않으면 지금과 같다(본문 없이 요청 금액 그대로).

- `approveRefund(id, amount?)` · `useApproveRefund` 변수 `{ id, amount }`(문자열 id 도 그대로 받는다) · 환불 줄의 `requestedAmount`.
- `AdminRefundDialog` 승인 모드에 금액 칸(요청 금액에서 시작, 상한 = 요청 금액과 환불 가능액 중 작은 쪽) — `onConfirm(amount?)`. 환불 줄 옆에 금액이 다르면 「요청 5,000원」(`requestedAmountNote`): 운영자 목록 · 한 건 · 내 결제 상세.

### Added — 구독 플랜 올리기(`@skeleton/payment` · `apps/sample`)

백엔드 `skeleton.payment.subscription.plan-change.enabled=true`(HTTP 계약 §12.2)에 맞췄다.

- `createSubscriptionApi` 에 `changePreview`(지금 결제될 금액) · `changePlan`(`Idempotency-Key`, 긴 제한 시간), 훅 `usePlanChangePreview` · `useChangeSubscriptionPlan`(결과를 모르면 같은 키로 다시, 확정된 거절 뒤에는 새 키), 구독의 `pendingPlanCode`(결제 확인 중이면 `useMySubscription` 이 되묻는다), 오류 코드 `PLAN_CHANGE_NOT_ALLOWED` · `PLAN_CHANGE_CHARGE_CHANGED` · `ORDER_NOT_CLOSABLE`.
- `ChangePlanDialog`(플랜 고르기 → 지금 결제될 금액 미리보기 → 확인) 와 `MySubscriptionCard` 의 `onChangePlan`(채운 「플랜 올리기」, 해지 예약은 테두리로 물러난다). 문구는 `labels.subscription.changeDialog`(ko · en). 견본 「내 구독」이 윗등급 플랜이 있을 때 연다.

### Added — 구독(자동결제) 화면과 호출(`@skeleton/payment` · `apps/sample`)

백엔드 `skeleton.payment.subscription.enabled=true`(HTTP 계약 §12)에 맞췄다. 꺼진 서버에서는 경로가 없으니 이 부분을 쓰지 않으면 아무것도 바뀌지 않는다. 쓰는 법은 `packages/payment/README.md` 의 「구독」.

- **호출 · 훅** — `createSubscriptionApi`(플랜 · 시작(`Idempotency-Key`) · 첫 결제 `activate`(승인과 같은 긴 제한 시간) · 내 구독 · 해지) · `useSubscriptionPlans` · `useMySubscription`(첫 결제를 확인하는 `PENDING` 동안만 `useOrder` 와 같은 간격으로 되묻는다) · `useStartSubscription` · `useActivateSubscription`(결과를 모르면 알아서 다시 보낸다) · `useCancelSubscription`. 변경은 `paymentKeys.all` 을 무효화한다(`start` 는 제외). `openBillingAuth`(토스 카드 등록 창 · SDK 로더는 `openCheckout` 과 같다; `TossPaymentsFactory` 에 `requestBillingAuth`) · `readBillingReturn`.
- **오류 코드 4개** — `SUBSCRIPTION_NOT_FOUND` · `ALREADY_SUBSCRIBED` · `SUBSCRIPTION_NOT_ACTIVATABLE` · `SUBSCRIPTION_NOT_CANCELABLE` (`PAYMENT_LEDGER_ERROR_CODES` 가 열여섯에서 스물). `Order.kind` 에 `SUBSCRIPTION_INITIAL` · `SUBSCRIPTION_RENEWAL`.
- **화면 부품** — `SubscriptionPlanList` · `SubscriptionStatusBadge` · `MySubscriptionCard` · `CancelSubscriptionDialog`, 도우미 `priceEveryDisplay`. 문구는 `PaymentLabels.subscription`(ko · en) 한 묶음이 늘었다 - 앱이 `PaymentLabels` 를 통째로 만들어 넘기던 곳은 이 키가 필요하다. 스토리 `Packages/payment/SubscriptionPlanList` · `MySubscriptionCard` · `CancelSubscriptionDialog`.
- **sample** — 메뉴 「구독」(`/subscription`, 내 구독) · `/subscribe`(플랜 카드 → 카드 등록 창) · `/subscriptions/return`(돌아온 `authKey` 로 첫 결제를 한 번만 보내고 `PaymentResult` 로 보인다). 플랜 이름은 코드로 된 번역(`subscription.plan.basic` 등)이 있으면 그것을, 없으면 서버 이름을 쓴다. 설정 화면은 그대로다.

### Changed — 설정은 카드 3장 · 항목 한 줄씩(`@skeleton/auth` · `@skeleton/ui` · `@skeleton/legal` · `apps/sample`)

- **설정(`/account`)이 카드 9장에서 3장(계정 · 로그인 · 보안 · 환경)이 되고, 카드 안은 항목 한 줄씩이다**(이름 · 현재 값 · 오른쪽 테두리 단추; 375 · 320px 에서는 이름이 위, 값과 단추가 아래 줄). 긴 설명은 그 항목의 대화상자 안으로 옮겼고, 로그인 수단 · 로그인한 기기 · 약관 동의는 목록이 줄에 펼쳐져 있지 않고 「관리」 · 「보기」가 여는 대화상자 안에 있다. 구역 칩과 `#email` 같은 해시는 그 항목이 든 카드로 간다. 제공자 왕복 뒤 재개(연결 · 해제)는 로그인 수단 대화상자를 다시 열어 결과를 그 안에 보인다.
- **새 부품**: `@skeleton/ui` 의 `SettingsGroup`(카드 한 장) · `SettingsRow`(한 줄 — `role="group"` 에 이름, 줄의 대화상자는 `dialogs` 로 줄 안에 둔다). 구역 부품(`ProfileSection` · `PasswordSection` · `EmailSection` · `ContactEmailSection` · `SignInMethodsSection` · `SessionsSection` · `DeleteAccountSection` · `LoginIdSection` · `NeedsEmailCard`)의 이름은 그대로고 `row` prop 이 줄만 그리게 한다(없으면 제목 있는 카드 한 장에 그 줄 하나). `SessionsSection` · `SignInMethodsSection` · `ProfileSection` 의 `initiallyOpen`(서버 렌더 시험 · 스토리용).
- **`AccountSettings` 의 `preferenceRows`**(`createAuthRoutes({ settings })` 도 받는다) — 「환경」 카드에 더할 줄. 견본 앱은 `after`(설정 아래에 이어 붙임) 대신 `<ConsentSettings row />` 를 여기에 건다. `@skeleton/legal` 의 `ConsentSettings` 는 `row` 이면 「약관 동의」 줄 + 「보기」 대화상자.
- **`AuthLabels` 키 10개 추가**: `groupAccount` · `groupSecurity` · `groupPreferences` · `rowChange` · `rowManage` · `rowView` · `rowRegister` · `rowNone` · `sessionsCount`.

### Changed — 설정의 입력은 대화상자로(`@skeleton/auth` · `@skeleton/ui` · `apps/sample`)

- **설정 구역은 현재 값 + 단추만 보이고, 입력 양식은 모달 대화상자로 뜬다**(프로필 · 계정 이메일 · 연락받을 이메일 · 비밀번호 · 계정 삭제). 세션 로그아웃 · 연락받을 이메일 지우기에는 확인 단계가 생겼다. 제공자 왕복에서 돌아오면 그 구역으로 스크롤하고 같은 대화상자가 그 단계로 다시 열린다. 새로고침 뒤 대기 중인 이메일 변경은 구역의 「인증번호 입력 이어 하기」 단추로 보인다(팝업이 저절로 뜨지 않는다).
- **`AuthLabels` 키 11개 추가**(앱이 문구를 덮어쓴 경우 확인): `profileEdit` · `dialogClose` · `passwordHasValue` · `passwordHasNone` · `emailContinueCode` · `contactEmailRemoveTitle` · `contactEmailRemoveBody` · `sessionsRevokeTitle` · `sessionsRevokeBody` · `sessionsRevokeOthersTitle` · `sessionsRevokeOthersBody`.
- **새 prop**: `EmailSection` 의 `initiallyOpen` · `resumeFailure`, `PasswordSection` 의 `initiallyOpen`, `SignInMethodsSection` 의 `failure`.
- **`AppShell` 이 고정 머리의 실제 높이를 문서의 `scroll-padding-top` 으로 쓴다** — 구역 칩 · 앵커로 가도 제목이 머리 밑에 깔리지 않는다.
- **로그인 수단 구역은 이메일 없는 계정에게도 열린다**(백엔드 `feat/link-without-email` 이 먼저 배포돼야 한다 — 소셜 연결 · 해제를 쓰기 때 방식의 허용 목록에 더했다).
- **제공자 재확인(1시간 뒤 첫 이메일 등록)에서 돌아오면 떠나기 전의 같은 주소로 와 막이 다시 열리고 인증번호 요청까지 이어 간다**(`8760ad0`).
- 견본 앱: 운영자(`ADMIN`) 계정에게만 상단 메뉴에 「결제 관리」 「계정 관리」가 보인다.

### Added — 로그인 아이디(서버가 켠 앱만) · 이메일을 「쓰기 때」 받기(`@skeleton/auth` · `@skeleton/auth/admin` · `apps/sample`)

백엔드(kotlin-skeleton, `docs/account-http-contract.md` 의 **FINAL-7** — 로그인 아이디 L1~L13, 쓰기 때 이메일 E7~E12)에 맞췄다. 둘 다 앱의 선택이라 **기본은 꺼짐**이고, 켜졌는지는 응답이 말한다: `GET /auth/methods` 의 `loginId: { minLength, maxLength }` 키(발견) · `me.loginId`(`null` = 정해야 한다, 키 없음 = 꺼진 서버) · `me.emailRequired` / `me.emailRequiredToWrite`. **키가 없으면 모든 화면이 예전과 같다**(앱이 환경변수로 따로 맞추는 값은 없다). 쓰는 법은 `packages/auth/README.md` 의 「로그인 아이디」 · 「이메일을 받는 시점」 · 「막 셋을 붙이는 법」.

- **아이디 칸과 실시간 확인** — `LoginIdField`(라벨 · 안내 · 글자 + 아이콘 상태 줄 `aria-live`) · `useLoginIdAvailability`(입력이 멈춘 0.4초 뒤, 형식이 맞을 때만 `POST /account/login-id/availability`; 늦게 온 답은 버리고 같은 값은 다시 묻지 않는다; 429 · 네트워크는 「지금은 확인할 수 없어요」이지 거절이 아니다) · 규칙 함수 `loginIdProblem` · `normalizeLoginId` · `DEFAULT_LOGIN_ID_RULES` · `loginIdFieldError` · `loginIdProblemText` · `loginIdServerError` · `LOGIN_ID_CHECK_DELAY_MS`.
- **가입** — `SignUpScreen` 이 아이디 칸을 이메일 다음에 그린다(`SignUpScreen` 의 `loginId` prop — `createAuthRoutes` 가 발견으로 채운다). 서버의 400(`errors[].field=loginId`) · `409 ACCOUNT.LOGIN_ID_TAKEN` 은 칸 옆 오류. 인증번호 단계에서 아이디가 그 사이 나갔으면(409 — 시도는 닫히지 않는다) `LoginIdRetry` 가 그 자리에서 아이디만 다시 받는다(같은 `signUpId` · 같은 코드). `accountApi.verifySignUpCode(…, { loginId })`.
- **로그인** — 칸 라벨이 「아이디 또는 이메일」(`type="text"`)이 되고 `@` 가 있으면 `email`, 없으면 `username` 으로 보낸다(`signInCredentials` 한 군데, `identifierProblem`). 링크 로그인 모드에서 `@` 가 없으면 「이메일을 입력해 주세요」. 비밀번호 찾기 옆 「아이디 찾기」 링크.
- **아이디 찾기** — 새 경로 **`/forgot-id`**(`paths.forgotLoginId`, 발견을 쓰는 라우트에서만) · `ForgotLoginIdScreen`(비밀번호 찾기와 같은 틀 · 같은 캡차 자리, 늘 「있다면 보냈다」) · `accountApi.forgotLoginId`.
- **아이디 정하기 막** — `createLoginIdRequiredController` · `isLoginIdRequiredError` · `<LoginIdGate>` · `LoginIdRequiredScreen` · `loginIdSubmitOutcome`(아이디 없는 계정 `me.loginId === null` 또는 403 `ACCOUNT.LOGIN_ID_REQUIRED` → 아래를 `inert` 로 두고 덮는다; 내면 「정한 뒤에는 바꿀 수 없어요」 **확인 대화상자**; 409 는 칸 옆 오류; 다른 탭에서 이미 정했으면(`LOGIN_ID_ALREADY_SET`) 접는다; 주소 없는 계정에는 「이미 계정이 있나요?」 버리기 길; 로그아웃 · 계정 설정 길). `accountApi.checkLoginId` · `setLoginId`. 이메일 막과 같은 상태 기계(`gateController`)를 쓴다. 막의 순서는 서버와 같은 **아이디 → 이메일 → 약관**이고, 안쪽 막은 바깥 막이 `isReady()` 이고 `idle` 일 때만 서버에 묻는다(안 그러면 두 막이 함께 열려 안쪽 화면이 `inert` 아래에서 첫 포커스를 잃는다). 막은 라우터 밖이라 `onOpenSettings` 에 바깥 핸들을 꽂거나 기본 `<a href>` 전체 이동. `/account` 에서는 `standAside`. `chainForbiddenRecovery(loginIdRequired.recover, emailRequired.recover, reconsent.recover)`.
- **설정의 아이디 줄** — 세 모습: 정한 아이디(값 + 「바꿀 수 없어요」, 고치는 입력 없음) · 아직 안 정함(같은 칸 · 같은 확인으로 정한다; 이때 `/account` 는 아이디 정하기 · 이메일 · 계정 삭제만 연다 — `createAuthRoutes({ loginIdRequired })` 가 정한 뒤 막을 접는다) · 소셜로만 온 계정의 안내(「비밀번호를 만들면 아이디나 이메일로도 로그인할 수 있어요」 + 비밀번호 구역 또는 이메일 구역 단추). `AccountSettings` 의 `loginIdRules` · `onLoginIdChosen`.
- **관리자 표**(`@skeleton/auth/admin`) — 응답에 `loginId` 키가 있으면 「아이디」 열(안 정했으면 `-`)과 「아이디로 찾기」 칸. 찾기는 **정확히 일치만**이고 Enter 나 「찾기」 단추를 눌렀을 때만 질의한다(입력 중에는 서버에 가지 않는다). 결과가 비어도 칸은 남는다. `AdminAccountsTable` 의 `showLoginId` · `query` · `onQueryChange`, 타입 `AdminAccountsQueryState`.
- **이메일을 받는 시점(쓰기 때)** — `me.emailRequiredToWrite === true` 면 주소 없는 계정도 읽기는 되고 쓰기의 `403 ACCOUNT.EMAIL_REQUIRED` 가 등록 화면을 연다(쓰기용 제목 · 테두리 단추 「나중에 하기」 · `onLater` 와 `labels.emailRequiredDeclined` · 제공자 재확인으로 떠나기 전 「쓰던 내용은 사라져요」). 등록 뒤 붙잡은 호출은 같은 본문으로 한 번 다시 나간다(`Idempotency-Key` 를 넘긴 호출은 같은 키). `useEmailBeforeWrite(controller)` → `{ needed, ensure() }`(`ensure()` 는 boolean — 필요하면 등록 화면을 열고 `false`, 등록 뒤 사용자가 다시 누른다) · 댓글 칸 위의 막지 않는 띠 `<EmailWriteNotice controller />` · `emailWhenOf` · `stillNeedsAddress`. 쓰기 때 서버에서 주소 없는 계정의 설정은 서버가 403 으로 막는 구역(비밀번호 · 연락받을 이메일 · 로그인 수단)을 「이메일을 등록한 뒤에 할 수 있어요.」(`settingsNeedsEmail`) + 단추로 접는다.
- **막 사이의 순서와 모달** — `EmailRequiredGate` 의 `deferCheck`(바깥 막이 확인 중이거나 열려 있는 동안 로그인 직후의 `me` 를 미룬다 · 풀리면 한 번 묻는다 · 계정이 없으면 묻지 않는다 - `ReconsentGate` 와 같은 prop. 아이디 막의 「로그아웃」 뒤에 토큰 없는 `me` 가 나가 세션 종료 토스트가 뜨던 것을 없앴다) · 두 막이 `me` 에서 읽은 계정별 상태(아이디 · 제공자 · 버리기 길 · 대기 중 인증번호)는 계정 id 와 함께 두어 계정이 바뀌면 비운다 · 패키지 `AccountPage` 의 버리기는 로그아웃이 **끝난 뒤에** 로그인 화면으로 이동한다(`RequireAuth` 의 「돌아올 곳」 state 가 연결 의도를 덮지 않게) · 네이티브 모달 안에서 막힌 쓰기의 이메일 화면이 모달 밑에 깔리는 일을 막으려 **모달을 열기 전에 `ensure()`**: 게시판 `BoardComments` 의 `beforeDelete`, `AuthorProfileManager` 의 `beforeRemove` 가 새 선택 prop 이고 sample 의 닉네임 대화상자(띠 · 선택기 · 쓰기 전 확인) · 노트 · 글 삭제 확인 창이 쓴다(규칙은 `packages/auth/README.md`). 관리자 표의 「아이디로 찾기」 초안은 밖에서 질의가 바뀌면 따라간다.
- **새 문구 키**(`AuthLabels` — 영어 기본 · `koAuthLabels`): 아이디 칸 `loginId` · `loginIdHint(min,max)` · `problemLoginIdMissing` · `problemLoginIdSize` · `problemLoginIdChars` · `problemLoginIdSymbols` · `problemLoginIdDigitsOnly` · `loginIdChecking` · `loginIdAvailable` · `loginIdSavedAs(id)` · `errorLoginIdTaken` · `loginIdCheckUnknown` · `loginIdRetryHint`; 로그인 `signInIdentifier` · `problemIdentifierMissing`; 찾기 `forgotLoginIdLink` · `forgotLoginIdTitle` · `forgotLoginIdSubtitle` · `forgotLoginIdSubmit` · `forgotLoginIdSentBody(email)`; 막 `loginIdRequiredTitle` · `loginIdRequiredBody` · `loginIdRequiredSubmit` · `loginIdConfirmTitle(id)` · `loginIdConfirmBody` · `loginIdConfirm` · `loginIdConfirmBack`; 설정 `settingsLoginIdFixed` · `settingsLoginIdNoPassword(provider)` · `settingsLoginIdSetPassword` · `settingsLoginIdAddEmail` · `settingsEmailToWrite`; 쓰기 때 `emailRequiredWriteTitle` · `emailRequiredWriteBody` · `emailRequiredLater` · `emailRequiredWriteNotice` · `emailRequiredWriteNoticeAction` · `emailRequiredDeclined` · `emailRequiredReauthLosesDraft(provider)` · `emailRequiredDiscardConfirmLoginId(id)`; 관리자 `adminSearchLoginId` · `adminFindLoginId`; **스펙 밖에서 더한 것** `loginIdRequiredSettings`(막의 「계정 설정」 링크) · `adminSearchLoginId` · `adminFindLoginId` · `settingsNeedsEmail`(쓰기 때 서버에서 이메일이 먼저인 구역) · `loginIdRequiredDiscardBody(provider?)`(아이디 화면의 「이미 계정이 있나요?」 안내 - 아직 주소를 받기 전이라 주소를 전제하지 않는다. 이메일 화면의 `emailRequiredDiscardBody` 「이 주소로 …」는 값 그대로).
- **오류 코드 · 타입** — `ErrorCodes.ACCOUNT_LOGIN_ID_REQUIRED` · `ACCOUNT_LOGIN_ID_TAKEN` · `ACCOUNT_LOGIN_ID_ALREADY_SET`; `LoginIdAvailability` · `LoginIdRules` · `SignInCredentials` · `SignUpLoginId`; `AccountMe.loginId?` · `emailRequiredToWrite?`; `AuthMethodsWire.loginId?`.
- **스토리 · 가짜** — `Patterns/Auth/Login id field` · `Login id required` 와 `Sign up` · `Sign in` · `Mail link landings`(아이디 찾기) · `Email required`(쓰기 때 모습) · `Account settings`(아이디 줄 세 모습 · 쓰기 때 접힘) · `Admin accounts`(열 · 찾기)의 새 스토리. 가짜 `createFakeAccountApi({ loginId: { value, taken, takenOnConfirm, minLength, maxLength }, emailRequiredToWrite })`.
- **sample** — 앱 맨 위 `LoginIdGate`(+`api/loginIdRequired.ts` · `auth/gateShared.ts`) → `EmailGate` → `LegalGate` 순서, 글쓰기 단추 · 댓글 칸이 `useEmailBeforeWrite` · `EmailWriteNotice`, e2e `loginId.e2e.ts`(양식 가입 → 아이디로 로그인 → 이메일을 바꿔도 같은 아이디 → 아이디 찾기 메일 → 소셜 첫 로그인의 막 · 확인 · 새로고침 · 버리기 → 값 스캔) 와 `emailRequired.e2e.ts` 를 쓰기 때 여정으로 다시 썼고, 증거 스크립트 `walkthrough.loginId.shots.ts` · `walkthrough.email.shots.ts`.

**한 묶음으로 내보낸다**: 쓰기 때 서버(`required-when: WRITE`)에 이 프론트 이전 판을 붙이면 `emailRequired` 가 늘 `false` 라 이메일 막이 뜨자마자 접힌다(스펙 §9.4). 백엔드와 프론트는 같이 올린다.

### Changed — 아이디 · 쓰기 때 이메일 묶음에서 업그레이드하는 앱이 알아야 할 것(`@skeleton/auth` · `apps/sample`)

키가 없는 서버(아이디를 안 쓰고 이메일은 로그인 직후/안 받음)에서 바뀌는 마크업은 아래 h2 하나뿐이다.

- **`SignInScreen` 의 `onPasswordSignIn` 인자 타입**이 합집합 `SignInCredentials`(`{ email, password }` | `{ username, password }`)가 됐다 — 예전 모양은 그대로 들어오지만 **인자를 `{ email: string; password: string }` 으로 직접 적은 앱은 타입 오류**다(`SignInCredentials` 로 받거나 `auth.login(credentials)` 에 그대로 넘긴다). `username` 은 아이디를 켠 화면에서 `@` 없는 입력에만 간다.
- **`AuthPaths` 에 필수 키 `forgotLoginId`**(`/forgot-id`) — `createAuthRoutes({ paths: { … } })` 에 일부만 주는 앱은 그대로(기본값이 채운다). **완전한 `AuthPaths` 객체를 직접 만드는 앱**만 키를 더한다.
- `AuthLabels` 에 키가 늘었다(위 목록) — `AuthLabels` 전체를 직접 번역하는 앱은 컴파일 오류가 나므로 키를 더한다(`mergeLabels` 로 일부만 주는 앱은 영어 기본으로 채워진다). `AccountApi` 인터페이스에 `checkLoginId` · `setLoginId` · `forgotLoginId` 가 늘어, 가짜 `AccountApi` 를 손으로 구현한 테스트는 세 메서드를 더한다.
- **관리자 표의 빈 상태 제목이 h3 → h2**(쪽 제목 `h1` 바로 아래라 수준을 맞췄다) — 키가 없는 서버에서 바뀌는 **유일한 마크업**.
- **「쓰기 때」 서버에서 이메일 막은 로그인 직후가 아니라 쓰기의 403 / 쓰기 전 확인(`useEmailBeforeWrite`)에서 열린다.** 열려 있는 동안의 「다른 탭에서 등록」 판정이 `emailRequired` 가 아니라 **주소 유무**로 바뀌었다(`stillNeedsAddress` — 요구하는 키가 하나도 없는 응답은 예전처럼 접는다). 로그인 직후 서버의 동작은 그대로다.
- **`apps/sample`**: 이메일 화면이 **로그인 직후에서 쓰기 때로** 바뀌었다(백엔드 샘플이 `required-when: WRITE` 로 돈다 — 소셜 계정이 읽는 화면을 전부 돌아도 막이 안 뜨고 글쓰기 · 댓글에서 뜬다), 앱 맨 위에 **아이디 게이트**가 늘었고, e2e 가 올리는 백엔드는 아이디 정하기 · 실시간 확인의 IP 한도만 올려 띄운다(한 IP 에서 계정을 수십 개 만든다 — `globalSetup.ts`).
- **지원하지 않는 조합**: `methods` 를 환경변수 등으로 덮어써 발견을 끈 앱(`VITE_AUTH_METHODS`)은 아이디 화면(가입 칸 · 로그인 라벨 · `/forgot-id`)이 켜지지 않는다. 그런 앱을 아이디를 켠 서버에 붙이면 가입 본문에 `loginId` 가 없어 400 이다 — 아이디를 켠 서버에 붙이는 앱은 발견을 쓴다.

**알려진 한계 (이 묶음 전부터)**

- **캡차를 켠 앱**: 제출이 실패한 뒤 캡차 토큰을 새로 받지 않는다 — `SignUpScreen` 은 `renderCaptcha({ onToken })` 으로 토큰을 받아 쥐기만 하고 실패 뒤에 비우지도 위젯을 `reset()` 하지도 않으며, 슬롯에 실패를 알리는 길도 없다. 토큰은 한 번만 쓰이므로(`useTurnstileToken` 의 설명) 같은 화면에서 다시 내면 이미 쓴 토큰이 간다. 실패한 가입을 다시 시도하려면 위젯을 다시 그리게(화면을 다시 열게) 해야 한다. 이 묶음이 만든 문제는 아니다. `ForgotLoginIdScreen` · `ForgotPasswordScreen` 도 같은 슬롯 모양이다.
- 계정이 바뀐 **직후** 늦게 도착한 이전 계정의 403 은 새 계정의 막을 열 수 있다(`setAccount` 는 바뀐 때 열려 있던 화면 · 붙잡은 호출만 접는다 — 이미 있던 이메일 막과 같은 동작). 열린 막은 서버에 다시 묻는 순간 접힌다.
- 제공자 재확인으로 페이지를 떠나면 쓰던 글은 사라진다(초안 저장은 이번 범위 밖) — 화면이 떠나기 전에 말한다.

### Changed — 소셜 연결이 `ACCOUNT.IDENTITY_TAKEN` 으로 막히면 출구를 말한다 (`@skeleton/auth`)

- 문구 `errorIdentityTaken` 이 막연한 「이미 다른 사람과 연결돼 있어요」 에서 「그 계정으로 로그인한 뒤 설정에서 연결을 끊거나 그 계정을 삭제하고 다시 시도해 주세요」 로 바뀌고, 제공자 이름을 아는 화면(연결 본인 확인 · 연결 콜백)은 새 라벨 `errorIdentityTakenFor(provider)` 로 「이 ○○ 계정은 …」 을 보여 준다. 소셜을 끊은 뒤 그 소셜로 다시 로그인하면 _내가 만든 다른 계정_ 이 쥐고 있을 수 있다 (백엔드 `docs/accounts.md` "소셜을 끊은 뒤 다시 연결하려다 막힌 길"). 스토리 `SocialLinkTakenByAnotherAccount`.

### Fixed — 운영자 API 를 실제 백엔드 계약에 맞춤 (F5)

백엔드의 결제 HTTP(B7, 커밋 `32ba6d4`)가 생겼다. 그동안 가정으로 만든 운영자 API 를 백엔드 `docs/payment-http-contract.md` 와 컨트롤러 · DTO 에 한 줄씩 대조해 맞췄다(문서와 코드가 다르면 코드가 사실).

- **이력**: `events[].id` 는 그 주문 이력 안의 순번(1 부터)이다 - 타입을 `number` 로 좁히고 전역 키로 쓰지 않는다고 적었다(화면의 목록 키는 한 주문 안에서만 쓴다). `actorId`(`string | null`)를 타입에 더했다(화면에 그리지 않는다).
- **탈퇴한 계정**: `AdminOrderListParams.includeErased`, 목록 조건 `AdminOrderFilter.includeErased`, 전체 탭의 스위치 「탈퇴한 계정의 결제도 보기」(`AdminOrderTable` 의 `showErasedToggle` - 확인 필요 탭에는 없다: 서버가 거기서는 늘 보여 준다). 계정 id 가 탈퇴 대체 값(`deleted:…`, 백엔드 `erasure.account-id=TOMBSTONE`)이면 목록 줄과 한 건 화면에 「탈퇴한 계정」이 붙는다 - 운영자 응답의 `accountErasedAt` 이 늘 와서 `KEEP` 에서도 가른다(타입의 `?` 는 방어 - 칸이 없으면 이 대체 값으로만 가른다).
- **웹훅 수신함**: 표식 줄(`resourceType=LIMIT_MARKER`)은 코드 대신 한 문장으로 그린다. 「다시 처리」는 1회차 리뷰에서 손이 필요한 줄로 좁혔다(아래).
- **맞춘 뒤에도 남는 사유**: 파생 사유(`STALE_CONFIRMING` · `STALE_REFUND` · 오래된 `FULFILMENT_UNRESOLVED` · `REFUND_APPLY_UNRESOLVED`)는 한 건 상세와 맞추기 응답에도 오고 맞춰도 안 풀릴 수 있다. 맞춘 뒤에도 사유가 남으면 「누르면 다시 물어봐요」를 되풀이하지 않고 「결제사에 다시 물었지만 아직 남아 있어요 …」 / 「그 일을 다시 걸었어요. 끝나면 이 표시가 사라져요」라고 말한다.
- **주문 만들기 응답**: `checkout` 은 같은 키 재전송에서 주문이 이미 `PENDING` 이 아니면 `null`, `clientKey` 도 `null` 일 수 있다. 견본 앱의 `startCheer` 는 결제창을 열지 않고 주문 실패로 돌려주며(다음 누름은 새 주문), `openCheckout` 은 키 없이는 SDK 를 부르지 않고 던진다.
- **`closedBy`**: 운영자 환불 줄에도 온다 - 그것을 따른다(`ORDER_REFUNDED` 추정은 1회차 리뷰에서 지웠다).
- **그대로인 것(확인했다)**: 환불 줄의 `origin: PROVIDER` · `reasonCode: PROVIDER_CONSOLE` 타입과 라벨(사용자 · 운영자 화면 모두)은 이미 있었다. 돈과 닿는 동작(멱등 키 수명 · 확정/모름 분류 · 창의 값 = 보낸 값 · 낡은 화면 차단)은 바꾸지 않았다.
- **e2e**: 백엔드 설정에 주문 만들기 요청 수 한도를 푼다(`skeleton.payment.http.order-rate-limit.account-capacity` · `ip-capacity`, 기본 10 · 30 / 10분) · 웹훅 주소 조각(`skeleton.payment.webhook.path-token`, e2e 전용 값). 실행하지 않았다(견본 앱 백엔드가 아직 없다) - 타입체크와 설정 단위 시험만.
- **문서**: `packages/payment/README.md` 의 「운영자 API 가정」을 「운영자 API — 백엔드 계약과 맞춘 표」로 고쳐 썼다. 시험 픽스처의 429 코드는 `COMMON.TOO_MANY_REQUESTS`.
- **새 필수 문구 키**(`labels` 를 통째로 만들어 주는 앱은 채워야 한다): `admin.reviewHintSynced` · `reviewHintRetrySynced` · `erasedAccount`, `admin.orders.includeErased` · `includeErasedHint`, `admin.webhooks.limitMarker`.

### Fixed — F5 리뷰 1회차

- **주문 만들기 `429`**: 「다시 눌러 주세요」는 사실이 아니었다(고정 창이 끝날 때까지 몇 번을 눌러도 429이고 같은 키 재전송도 한도를 쓴다). 견본 앱은 `retryAfterSeconds` 로 언제 다시 누를지를 말하고(처음에는 「N분 뒤에」 - 2회차에서 풀리는 시각으로 바뀌었다) 그 시간 동안 단추를 `aria-disabled` + 이유로 막는다. 시간을 못 읽으면 「잠시 뒤에」, 단추는 그대로. (`orderFailureOf`)
- **`checkout: null`**: 주문 상태로 가른다 - `PAID` · `CONFIRMING` · 환불 계열이면 실패가 아니라 그 결제의 화면으로. `clientKey: null` 이면 만든 주문을 돌려놓고(`abandon`) 「지금은 결제를 쓸 수 없어요」.
- **맞춘 뒤의 안내**: `AdminOrderPanel` 의 `synced` 는 이제 깃발이 아니라 맞추기가 돌려준 주문(`useSyncOrder` 의 `data`)이다. 그 응답의 `reviewReason` 이 지금 화면의 사유와 같을 때만 「맞췄어요」 · 「맞춰 봤지만 …」를 말한다 - 맞춘 뒤에 새로 생긴 사유(맞추기 → 직접 환불 → `REFUND_MISMATCH`)에는 처음의 말이고 맞추기가 채운 단추로 남는다. `useDirectRefund` · `useRefundDecision` 에 `onSend`(보내는 순간 - 2회차에서 `onDone` 의 이름과 때를 바꿨다)가 생겼고 견본 화면은 `sync.reset` 을 꽂는다.
- **웹훅 수신함 「다시 처리」**: `FAILED` · `DEAD` 줄과 받은 지 오래된(`staleReceivedAfterMs`, 기본 10분) `RECEIVED` 줄에만. `IGNORED` · `PROCESSED` · 갓 받은 줄은 단추가 없다(서버는 누를 때마다 결제사 조회 하나를 넣는데 화면은 안 바뀌어 연타를 불렀다). `retried`(id → 누른 시각)에 든 줄은 「다시 넣었어요」 상태 글자. 표식 줄은 기다리는 중 / 확인이 끝남 두 문장(`webhooks.limitMarker` 가 글자에서 `{ waiting, done, name }` 로 바뀌었다), 수신함 `id` 는 `number`. 「결제사 결제 번호」 칸은 우리 주문의 결제 키이고 `order:<id>` 는 「결제사 결제 번호 없음 (결제 …)」(`webhooks.noProviderPayment`).
- **환불 `400 COMMON.VALIDATION_FAILED` · `PARAMETER_VALIDATION_FAILED` · `MALFORMED_REQUEST`**: 선점 전의 확정 거절이다 - 키를 놓고 칸을 열며 「보낸 내용이 올바르지 않아요 …」(`refundDialog.errors.invalid`, `RefundProblem` 의 `invalid`). 그 밖의 `COMMON.*` · 코드 없는 4xx 는 여전히 모름이다.
- **`PAYMENT.PROVIDER_PAYMENT_NOT_FOUND`**(404, 백엔드가 이 이름으로 맞춘다): 맞추기가 「결제사가 이 결제를 찾지 못했어요. 결제사 화면에서 확인해 주세요」(`panel.syncErrors.providerNotFound`).
- **`accountErasedAt?: string | null`**: 운영자 주문 응답의 선택 칸. 「탈퇴한 계정」 표시가 이 칸을 먼저 본다(`isErasedAccount`).
- **옛 서버를 위한 대체 읽기 삭제**: 결제 HTTP 는 이번에 처음 생겨 그런 서버가 없다 - `Order.openRefundStatus` · `Refund.closedBy` 는 필수 칸이고 `OrderStatusBadge` 의 `refundPending` prop 과 `ORDER_REFUNDED` 로 시스템을 추정하던 읽기는 없어졌다(`closedBy` 만 읽고 없으면 본인).
- **운영자 호출의 반환 타입**: `refundOrder` · `approveRefund` · `rejectRefund` 는 `AdminRefund`.
- **문구**: 「탈퇴한 계정의 결제도 보기」 설명에 「확인 필요 탭과 결제 번호 찾기에서는 늘 보여요」. README 에 「백엔드가 맞출 것」 표.

### Fixed — F5 리뷰 2회차

- **주문 만들기 `429` 의 「N분」이 줄지 않던 것(Important)**: 문장이 남은 분 대신 **풀리는 시각**을 말한다(「요청이 많아요. 2026. 10. 9. 오후 3:42 이후에 다시 눌러 주세요」 · 단추 옆 「… 이후에 다시 누를 수 있어요」 - 문구 `cheer.rateLimited` · `cheer.rateLimitedWait` 의 변수가 `minutes` 에서 `time` 으로 바뀌었다). 타이머가 풀릴 때 막힘과 **위험 띠를 함께** 비운다. 판정은 순수 함수로 뺐다(`cheerHold.ts` 의 `holdReasonOf` · `openingIn` · `noticeAfterOpening`). `orderFailureOf` 의 `rateLimited` 에서 `minutes` 칸을 지우고 `until` 만 둔다.
- **`unavailable`(서버에 결제창 키가 없음) 뒤에도 눌리던 단추**: 이 결과를 받으면 `config.available === false` 와 같은 막힘 + 이유(`aria-disabled` + 설명)로 둔다 - 화면을 새로 열 때까지. 누를 때마다 주문 + 돌려놓기가 나가 열 번이면 429 이던 것.
- **주문 만들기 `429` 가 전역 토스트로도 뜨던 것**: `useCreateOrder(api, { meta })` 가 뮤테이션에 `meta` 를 붙일 수 있고, 견본 화면은 `quietStatuses: [429]` 를 싣는다 - 이 호출만 조용하다(`COMMON.TOO_MANY_REQUESTS` 를 앱 전체에서 거르지 않는다 - 다른 화면은 토스트가 유일한 안내다).
- **웹훅 수신함 `retriedIds` → `retried`(id → 누른 시각, ms)**: 다시 넣은 줄은 `RECEIVED` 가 되지만 `receivedAt` 은 그대로라서, 목록이 다시 읽힐 때 비우면 작업이 도는 중에 단추가 곧바로 다시 나왔다. 부품이 누른 뒤 `staleReceivedAfterMs` 동안 그 줄의 단추를 감추고, 비우는 일은 부모에게서 없어졌다(깨지는 변경 - 이 기능은 아직 나가지 않았다).
- **표식 줄이 `FAILED` · `DEAD` 일 때**: 「잠시 뒤 한 번에 확인해요」는 사실이 아니다 - 「…확인하지 못했어요. 다시 처리해 주세요」(새 필수 문구 키 `admin.webhooks.limitMarker.failed`). 「아무도 확인하지 않는다」는 `DEAD` 에만 맞았다 - 3회차에서 `FAILED` 는 따로 갈랐다(아래). README 에 `now` 는 서버 시계를 넘기는 것이 좋고 넘기면 1분 자동 갱신이 꺼진다는 것, `staleReceivedAfterMs` 는 백엔드 `skeleton.payment.webhook.per-order-limit.window`(기본 10분) 이상이어야 한다는 것을 적었다.
- **맞춤 → 풀림 → 같은 종류로 다시 찍힐 때의 거짓 「맞춰 봤지만 아직 어긋나 있어요」**: 견본 화면이 사유가 `sync.data.reviewReason` 과 달라지는 순간 `sync.reset()` 을 부른다(`syncNoteIsStale`) - 한 번 갈라지면 되살아나지 않는다.
- **`useDirectRefund` · `useRefundDecision` 의 `onDone` → `onSend`**: 성공에서만 불려, 결과를 모르는 환불 뒤에도 「결제사와 맞췄어요」가 남았다. 이제 **보내는 순간** 불린다(직접 환불 · 승인 · 거절 모두). 견본 화면은 맞추는 중이면 끊지 않는다.
- **문서**: 환불 줄의 `closedBy` 는 필수 칸(README) · `refundOrderMutation` 주석에 `invalid` 셋 · `adminAccessProblem` 이 `PAYMENT.PROVIDER_PAYMENT_NOT_FOUND` 404 를 「꺼짐」으로 읽지 않는다.

### Fixed — F5 리뷰 3회차

- **표식 줄 `FAILED`**: 「아무도 다시 확인하지 않는다」는 사실이 아니다(계약 §3 수신함 - `FAILED` 는 이번 시도 실패, 작업이 다시 한다. 시도를 다 쓴 것은 `DEAD`). `FAILED` 는 「…확인하지 못해 다시 시도하고 있어요」(새 필수 문구 키 `admin.webhooks.limitMarker.retrying`), 「…확인하지 못했어요. 다시 처리해 주세요」(`failed`)는 `DEAD` 에만.
- **다시 넣은 줄이 감추는 시간 안에 `DEAD` 가 되면**: 단추가 최대 10분 가려지던 것 - `DEAD` 는 「다시 넣었어요」를 지우고 단추를 보인다.
- **주문 만들기 `503 PAYMENT.UNAVAILABLE`**: 클라이언트 키가 없을 때와 같은 막힘이다 - `orderFailureOf` 가 `unavailable` 을 돌려주고 견본 화면이 「지금은 결제를 쓸 수 없어요」 + `aria-disabled` 단추로 둔다(다시 눌러도 같고 누를 때마다 한도를 썼다).
- **문서**: README 의 웹훅 수신함 줄(`retried` · 표식 줄 네 문장)과 「N분 뒤에」 잔재, 훅 서명의 `onSend?`, 「백엔드가 맞출 것」을 「백엔드와 맞춘 곳」으로(네 가지 모두 백엔드 `62d45a5` 에서 맞춰졌고 `accountErasedAt` 의 근거는 계약 §1.4), 운영자 `sync` 의 `404 PAYMENT.PROVIDER_PAYMENT_NOT_FOUND`, `quietStatuses` 는 견본 앱의 `createQueryClient` 만 읽는다는 것. 타입 주석(`accountErasedAt` · `available` · `checkout: null`)도 사실대로.

### Fixed — 프런트 전체 독립 리뷰 3회차 (R-FE)

- **이미 환불된 환불 요청이 「요청하지 못했어요」로 읽히던 것(2회차가 만든 회귀)**: `requestRefundMutation` 은 답 줄이 `REJECTED` · `WITHDRAWN` · `FAILED`(운영자 쪽 `RefundNotDoneError` 와 같은 집합)일 때만 `RefundRequestNotOpenError` 를 던진다. `SUCCEEDED` · `PENDING` · `REQUESTED` 는 성공이라 창이 닫히고 다시 읽은 화면이 사실을 말한다. `RefundRequestDialog` 는 이 오류를 「이 환불 요청은 이미 닫혔어요. 다시 요청하려면 한 번 더 눌러 주세요」(`refundDialog.errors.closed`)로 말하고, 샘플 앱의 전역 토스트는 `RefundRequestNotOpenError` 를 거른다(영어 내부 문장이 뜨지 않는다).
- **「결제사와 맞추기」 뒤의 「가는 중일 수 있어요」**: 모름이 풀리면(`direct.unsure` 가 거짓이면) 말하지 않는다. 문장에서 초를 뺐다(누른 순간의 값이라 줄지 않는다): `admin.panel.syncHeld` 는 이제 함수가 아니라 글자다. `heldSecondsOf` · `syncHeld` prop 은 그대로(값이 있으면 말한다).
- **유예에 바닥**: `max(보낸 때 + unsureHoldMs, 모름이 된 때 + 15초)` - 보낸 때가 실제로 나간 때가 아닐 수 있다(오프라인으로 멈췄다 나간 변경 · `mutations.retry`). `UnsureState` 에 `unsureAt` 이 더해졌고 `useDirectRefund` 에 `unsureFloorMs?`(기본 15초 - 스토리용 손잡이)가 생겼다.
- **직접 환불 · 승인의 409 `PAYMENT.MODE_MISMATCH`**: 「환불하지 못했어요. 다시 해 보세요」가 아니라 맞추기 쪽과 같은 모드 문장(`admin.refundDialog.errors.modeMismatch`).
- **문서**: README 의 `POST /orders/{id}/sync` 칸에 `409 PAYMENT.MODE_MISMATCH`, 「서버가 409 로 막는 것은 `REFUND_MISMATCH` 뿐」을 모드 불일치까지로 고쳤고(주석 포함), 유예가 넘어야 하는 구간(서버의 선점 전 구간)을 적었다.
- **새 필수 문구 키**: `refundDialog.errors.closed`, `admin.refundDialog.errors.modeMismatch`.

### Fixed — 프런트 전체 독립 리뷰 2회차 (R-FE)

- **45초 유예 안에 누른 「결제사와 맞추기」가 말없이 아무 일도 안 하던 것**: 유예를 모름이 된 때가 아니라 **보낸 때**(`refund.submittedAt`)부터 센다 - 가장 흔한 모름인 시간 초과는 모름이 됐을 때 이미 유예가 지나 있어 첫 맞추기가 바로 놓는다. 다시 보내면 보낸 때가 바뀌어 다시 센다(`unsureSince` 추적은 없앴다). 유예 때문에 못 놓았으면 `forget()` 이 `{ kind: 'hold', waitMs }` 를 돌려주고(놓았으면 `release`, 놓을 것이 없으면 `none` - 반환형이 `void` 에서 바뀌었다), `heldSecondsOf(verdict)` 를 `AdminOrderPanel` 의 새 prop `syncHeld` 에 주면 「보낸 환불이 아직 가는 중일 수 있어요. 약 N초 뒤에 다시 맞춰 주세요」를 `role="status"` 로 말한다. `mayForgetUnsure` 는 `unsureVerdict` 가 대신한다.
- **`LATE_RESULT` 가 「환불 안 됨 + 이유 코드」로 읽히지 않는다**: `refundFailure` 에 `LATE_RESULT`(「닫힌 뒤에 결제사의 환불 결과가 도착했어요. 다른 환불 줄과 환불된 금액을 확인해 주세요」) · `REFUND_DECLINED` 를 더했다. `PROVIDER_PENDING_EXPIRED` 는 줄에 안 찍히고 이력에만 남으니 줄 코드 표에서 빼고, 새 표 `eventCodes` 로 이력에서 문장으로 그린다(`LATE_RESULT` 는 이력 종류가 `REFUND_UNKNOWN` 이라 「환불 결과를 아직 몰라요」로 읽히던 이름을 문장이 대신한다). `RESULT_MISMATCH` 는 「결제사의 답이 요청과 맞지 않았어요」(금액만 어긋나는 것이 아니다), `PROVIDER_PENDING` 은 「결제사에서 아직 환불 중이에요」(금지어 「처리 중」의 변형 「처리하는 중」 - 낱말 시험이 이제 이것도 잡는다. 웹훅 「다시 처리」의 진행 글자도 「다시 시도하는 중」으로). 운영자 응답에 `closedBy` 가 없고 `failureCode: ORDER_REFUNDED` 뿐이어도 시스템이 닫은 줄로 읽는다.
- **`onSync` 없는 조립에서 단추 차단이 막다른 길이 아니다**: 서버가 환불을 막는 것은 `REFUND_MISMATCH` 뿐이다 - 맞추기 단추가 없으면 그것만 막고 「결제사와 어긋나 있어 환불할 수 없어요」(「먼저 결제사와 맞춰 주세요」는 맞추기 단추가 있을 때만). 맞춘 뒤에도 사유가 남으면 「맞춰 봤지만 아직 어긋나 있어요. 결제사 화면에서 확인해 주세요」. 모드가 달라 맞추기가 `409 PAYMENT.MODE_MISMATCH` 로 실패하면 「다시 해 보세요」가 아니라 「…지금 키로는 맞출 수 없어요」.
- **사용자 쪽**: 「환불 요청함」 상태 줄은 방금 낸 요청 줄(`requestRefund.data.id`)이 목록에 있으면 말하지 않는다(요청 → 운영자가 정함 → 재조회 성공 → 나중의 재조회 실패에서 되살아나던 것; 거둠 비교는 이것으로 대신한다). 환불 요청의 답 줄이 `REQUESTED` 가 아니면(든 키로 정해진 줄을 돌려받음) 창을 닫지 않고 `RefundRequestNotOpenError` 로 실패하며 키를 놓는다. 승인의 답 줄이 `FAILED` 인 2xx(늦은 결과)는 「요청은 환불 안 됨으로 닫혔어요 …」가 아니라 「이 환불 줄은 환불 없이 닫혔어요. 환불 내역을 확인해 주세요」(402 확정 거절은 그대로).
- **문서**: `[Unreleased]` 에 R-FE 1회차 항목을 더하고, 틀려진 두 문장(환불 요청의 무효화, 맞추기가 든 키를 놓는 조건)을 고쳤다. 스토리의 `PAID` + `AMOUNT_MISMATCH` 는 백엔드가 만들지 않는 상태라 `REFUND_MISMATCH` 로 고쳤다. `retryWebhookEventMutation` 도 「재조회가 끝날 때까지 pending」 표에 넣었다.
- **새 필수 문구 키**(`labels` 를 통째로 만들어 주는 앱은 채워야 한다): `admin.eventCodes`, `admin.panel.moneyOff` · `stillOff` · `syncHeld(seconds)` · `syncErrors.modeMismatch`. `admin.refundFailure` 의 키 집합이 바뀌었다(`LATE_RESULT` · `REFUND_DECLINED` 추가, `PROVIDER_PENDING_EXPIRED` 제거).

### Fixed — 프런트 전체 독립 리뷰 1회차 (R-FE)

- **`orderLink` 가 `ReactNode` 에서 함수가 됐다(깨지는 변경)**: `AdminRefundDialog` 의 `orderLink?: (buttonLikeClassName: string) => ReactNode`, `useRefundDecision` 의 `orderLink?: (refund, buttonLikeClassName) => ReactNode` - 날 `<a>` 는 글자로만 그려지니 창이 버튼 모양 클래스를 건넨다(라우터의 `<Link className={className} …>`).
- **새 필수 문구 키**: `admin.reviewHintRetry`(지급 · 회수가 끝내 안 된 사유의 안내) · `admin.refundFailure`(우리 쪽 환불 줄 코드 → 문장) · `admin.panel.syncFirst` · `refundClosedBySystem`(`WITHDRAWN` 을 시스템이 닫은 줄의 알약). `ReviewReason` 에 `FULFILMENT_UNRESOLVED` · `REFUND_APPLY_UNRESOLVED` · `STALE_CONFIRMING` · `STALE_REFUND`, 이력에 `REFUND_APPLIED` 가 더해졌다.
- **돈이 어긋난 사유는 돈이 나가는 단추를 막는다**: `REFUND_MISMATCH` · `AMOUNT_MISMATCH` · `ORDER_MISMATCH` · `MODE_MISMATCH` 이면 「환불하기」 · 「요청대로 환불하기」가 `aria-disabled` + 「먼저 결제사와 맞춰 주세요」로 막히고 채운 단추는 「결제사와 맞추기」다(2회차에서 `onSync` 없는 조립은 `REFUND_MISMATCH` 만으로 좁혔다).
- **`Refund.closedBy`**: `WITHDRAWN` 줄을 `USER`(본인이 거뒀다) · `SYSTEM`(환불이 끝나 요청이 닫혔다)이 닫았는지 - 없으면 `USER`.
- **`unsureHoldMs`**: `useDirectRefund` 의 새 옵션(기본 `OPERATOR_REFUND_TIMEOUT_MS` = 45초) - 「결제사와 맞추기」가 모름(잠금 + 든 키)을 놓기까지의 유예.
- 변경은 **재조회가 끝날 때까지 pending** 이다(`onSettled` 가 무효화 약속을 돌려준다 - `void` 로 버리면 낡은 화면에서 같은 환불이 한 번 더 나갈 수 있다; 변경마다 시험이 지킨다). 환불 요청은 확정 거절이나 답 유실에도 무효화한다.
- 환불 답 줄이 `FAILED` 인 2xx 는 「환불 안 됨, 다시 누르면 새로 나가요」가 아니라 「환불 없이 닫혔어요. 환불 내역을 확인해 주세요」(늦은 결과가 돈을 움직였을 수 있다). 직접 환불의 `409 REFUND_IN_PROGRESS` 가 열린 요청(`REQUESTED`)이면 「기다리는 환불 요청이 있어요」, 사용자 쪽은 「이미 환불을 요청했어요」.
- e2e(작성만, 실행하지 않았다): 환불 요청 거둠 시나리오 ⑧, 운영자 「모든 상태」 탭이 빈 상태도 받아들임.

### Fixed — 창에 보이는 값 = 보낸 값, 상태 줄 = 서버가 읽어 준 지금 (F4 리뷰 3회차)

- **닫아 둔 창이 확정 오류로 다시 열려도 금액 · 사유가 보낸 값 그대로다**: 부분 환불을 보내고 × 로 닫았는데 서버가 확정 답(402 일시 거절 · 503 · 환불 안 됨 줄 · 404)을 주면 창이 다시 열리는데, 그때 처음 모습(전액 · 운영자 사유)으로 돌아가 있어 오류 옆의 열린 확인 한 번에 보낸 적 없는 전액이 나갈 수 있었다. 창은 **오류가 남아 있지 않을 때만** 열 때 처음 모습으로 돌아온다(`ask()` 가 이미 오류를 지운다).
- **보내는 중에는 금액 · 사유 칸을 고칠 수 없다**: 읽기 전용이되 닿고, 이유 한 줄(「보내는 중이라 금액과 사유를 바꿀 수 없어요」 · 새 문구 `refundDialog.sending`, ko · en)이 두 칸의 설명이다. 보내는 동안 고친 값이 모름으로 끝나며 「잠긴 값」이 되어 확인 한 번에 새 키로 나가던 길이 막힌다. **잠긴 칸(보내는 중 · 결과를 모름)은 적던 글자가 아니라 보낸 변수를 보인다** - `AdminRefundDialog` 의 새 prop `sent`(`useDirectRefund` 가 변경의 `variables` 를 준다).
- **「방금 한 일」 상태 줄은 다시 읽기가 실패한(`stale`) 동안에만 보인다**: 변경의 답은 재조회가 성공해도, 결제사와 맞춰도 남아 「환불 중이에요」 · 「환불 요청함」이 사실보다 오래 남았다. 이제 재조회가 성공하면 환불 줄이 사실을 말한다. 낡은 화면에서도 줄 id 로 목록에서 찾아 그 줄이 답보다 더 간 상태면 그 줄이 말한다(답 `PENDING` 이 목록에서 `FAILED` 면 말하지 않는다). 직접 환불과 승인이 둘 다 있으면 더 최근 것(`useDirectRefund().doneAt` · `useRefundDecision().approvedAt`). 사용자의 「환불 요청함」도 `refreshFailed` 일 때만. `AdminOrderPanel.refunded` 는 이제 `id` 를 포함한다(`Pick<Refund, 'id' | 'status' | 'amount'>` - 환불 줄 그대로 주면 된다).
- **「결제사와 맞추기」 성공이 든 키도 놓는다**(`IntentKeys.clear()`; 단 **보낸 지 `unsureHoldMs` 가 지난 뒤에만** - R-FE 1 · 2회차 항목): 장부가 결제사와 맞았으니(나가 있던 환불은 환불 줄로 보인다) 그 뒤의 환불은 운영자가 새로 정한 새 의도다. `forget()` 은 **누른 때가 아니라 끝난 순간**의 상태를 본다 - 그 사이 같은 키로 다시 보내는 중이면 건드리지 않는다(보내는 중인 변경을 `reset()` 하지 않는다). `useOperatorRefund(api, keys?)` 는 키 보관소를 부모가 줄 수 있다.
- **낡은 화면에서 채운 단추는 막힌 「요청대로 환불하기」가 아니다**: `stale` 이면 승인이 채움 후보에서 빠져 「결제사와 맞추기」가 채워진다(화면당 채운 단추 하나).

### Fixed — 나간 환불은 말로 하고, 모르는 환불은 키를 놓지 않는다 (F4 리뷰 2회차)

- **환불이 나갔는데 재조회만 실패해도 같은 환불이 한 번 더 나가지 않는다**: `AdminOrderPanel` 의 `refunded`(방금 나간 줄)가 「환불했어요: 금액」 · 「환불 중이에요: 금액」을 상태 글자(`role="status"`)로 말하고, `stale`(다시 읽기 실패)이면 돈이 나가는 두 단추(「환불하기」 · 「요청대로 환불하기」)가 `aria-disabled` + 이유(「최신 내용을 불러온 뒤에 환불할 수 있어요」)로 막힌다. 이미 열린 창의 같은 키 재시도는 그대로다. 운영자 한 건 화면의 띠는 「아래 숫자가 낡았을 수 있어요」라고 말한다. 사용자 쪽 한 건(`OrderSummary` 의 `stale`)도 낡은 화면에서 「환불 요청」을 또 내지 못하게 막고, 낸 요청을 「환불 요청함」으로 말한다.
- **「결과를 모름」 상태에서 든 키가 조용히 풀리지 않는다**: 결과를 모르는 동안 직접 환불 창의 금액 · 사유 칸은 잠긴다(읽기 전용이되 닿고, 이유 한 줄이 두 칸의 설명) — 키는 의도(주문 · 사유 · 금액)별이라 값이 바뀌면 새 키가 나가 이미 나간 부분 환불이 한 번 더 나갈 수 있었다. 일하는 중에 × 로 닫았다 다시 열어도, 모름으로 끝난 뒤 닫았다 열어도 전액으로 돌아가지 않는다(`useDirectRefund` — 새 훅). 모름으로 든 키에는 10분 나이 제한을 적용하지 않는다(`IntentKeys.hold` — 운영자 환불만, 사용자 쪽 주문 만들기 · 환불 요청은 그대로). 모름에서 벗어나는 길: 같은 내용을 다시 보내 확정 답이나 성공을 받거나, 「결제사와 맞추기」가 끝난 뒤(`forget()`).
- **닫힌 창에서 끝난 오류가 성공처럼 보이지 않는다**: 일하는 중에 × 로 닫은 뒤 승인 · 거절 · 직접 환불이 오류로 끝나면 창이 다시 열려 그 말을 한다(`useRefundDecision` · `useDirectRefund` 의 `onError`).
- **영어 내부 문장이 토스트로 뜨지 않는다**: `RefundNotDoneError`(`refund rfd_… is FAILED`)는 전역 토스트에서 거른다 — 환불 창이 제자리에서 우리 낱말로 말한다.
- **승인의 409 · 400 이 막다른 길이 아니다**: 승인의 `409 REFUND_NOT_ALLOWED` 는 두 뜻이라(이미 결정됨 / 주문이 환불할 수 없거나 결제사에 결제가 없음) 「지금은 이 요청대로 환불할 수 없어요. 결제 한 건에서 상태를 확인해 주세요」로 중립으로 말하고, `400 REFUND_AMOUNT_EXCEEDED`(요청 줄은 `REQUESTED` 로 남는다)는 「요청을 거절하거나 결제 한 건에서 직접 환불해 주세요」 — 둘 다 결제 한 건으로 가는 길(`orderLink`)을 준다. 직접 환불의 `409 REFUND_IN_PROGRESS` 는 열린 것이 기다리는 요청(`order.openRefundStatus === 'REQUESTED'`)이면 「기다리는 환불 요청이 있어요. 그 요청을 먼저 결정해 주세요」.
- **운영자 환불 · 승인 호출은 45초를 기다린다**(`OPERATOR_REFUND_TIMEOUT_MS`, `createPaymentAdminApi(client, { refundTimeoutMs })`): 서버가 결제사 조회 + 환불을 하므로 클라이언트 기본 15초보다 길다. 거절은 돈이 안 움직여 기본 그대로다.
- **문서가 코드보다 넓지 않다**: 「402 · 400 · 409 = 확정」을 「장부 코드(`PAYMENT.*`)가 붙은 답만 확정, 코드 없는 4xx 와 `PROVIDER_NOT_FOUND` · `ROUTING_FAILED` 등은 모름」으로 고쳤고 `refundOutcome.test.ts` 가 그 경계를 고정한다. 운영자 API 가정 표를 진행 문서의 운영자 계약 추가 ①~⑥ 에 맞췄다.
- e2e(`paymentAdmin.e2e.ts`): `aria-disabled` 단추를 `click()` 하면 Playwright 가 「enabled 가 아님」으로 15초를 기다리다 실패하므로, 막힌 확인을 포커스 + Enter 로 누른다(「닿는다」도 같이 잰다). 두 e2e 파일과 `paymentSteps.ts` 의 다른 `click()` 은 모두 눌릴 수 있는 단추다. **작성만 했다 — 실행하지 않았다.**

### Fixed — 거둠도 끝나면 무효화한다, 문서와 작은 사실 맞춤 (F3 리뷰 2~3회차)

- **`useWithdrawRefund` 는 실패해도 뿌리를 무효화한다**: 환불 요청 거둠이 「이미 처리됨」으로 끝나도 화면이 서버의 지금 상태를 다시 읽는다. 거둠 · 승인 · 그만둠은 끝나면(실패 포함), 환불 요청도 끝나면(확정 거절 · 답 유실 포함 - R-FE 1회차부터) 무효화하고 주문 만들기는 하지 않는다. `packages/payment/README.md` 의 문장과 상수 표(`INTENT_KEY_TTL_MS`)를 맞췄다.
- **`apps/sample`**: 거둠이 이미 처리된 요청이라 막히면 그렇게 말한다(방향 없는 문구) · 거절된 뒤 다시 요청하면 옛 문구를 지운다 · 돌아온 화면은 주문 id 가 있는데 못 읽었으면(조회 중이든 실패든) 「다시 해 보기」를 감춘다 · 결제창이 안 열린 주문은 안 것으로부터 시간을 센다.

### Fixed — 운영자 환불이 아는 것만 말한다 (F4 리뷰 1회차)

- **결과를 모르는 오류를 「환불하지 못했어요」라고 단정하지 않는다**: `refundProblemOf(error)` 가 확정(장부 코드가 붙은 답 — 결제사 거절 · 409 · 400 · `503 PAYMENT.UNAVAILABLE` = 보내지 않았다 · 환불 없이 닫힌 줄)과 모름(네트워크 · 시간 초과 · 5xx)을 가른다. 모름은 「환불 결과를 확인하지 못했어요」 + 환불 내역 확인 안내(확인은 열려 있다), 승인의 409 는 「이미 처리된 요청이에요」, 거절의 모름은 「거절 결과를 확인하지 못했어요」.
- **`Idempotency-Key` 는 모를 때만 든다**: 확정 판정(장부 코드 `PAYMENT.*` 가 붙은 답 — 402 · 400 · 409 · 404 · 503 — 과 200 인데 `FAILED`/`REJECTED`/`WITHDRAWN` 줄; 코드 없는 4xx 와 `PROVIDER_NOT_FOUND` · `ROUTING_FAILED` 는 모름)에서는 놓아, 같은 금액으로 다시 누르면 새 환불 줄 · 새 키다. 같은 키 재전송이 돌려준 닫힌 줄은 성공처럼 창을 닫지 않고 실패로 말한다(`RefundNotDoneError`).
- **요청 승인이 결제사에 거절되면 막다른 길이 아니다**: 그 요청 줄은 닫힌다(스펙 §5.3) — 확인이 막히고(`aria-disabled` + 이유) 「요청은 환불 안 됨으로 닫혔어요. 결제 한 건에서 직접 환불해 주세요」, 목록에서 연 창은 결제 한 건으로 가는 링크(`orderLink`)를 준다.
- **채운 단추는 화면에 하나**: `AdminOrderPanel` 은 우선순위(기다리는 요청의 결정 → 확인 필요의 맞추기 → 환불하기 → 맞추기 → 막힌 환불하기)로 하나만 채우고, `RefundRequestTable` 의 줄 단추는 모두 테두리다. 상태별 스토리 `play` 가 채운 단추 수를 센다.
- **`useRefundDecision` 이 패키지로**(`@skeleton/payment/admin`, 샘플에서 이사): 스토리 `play` 가 베낀 코드가 아니라 진짜 훅을 잰다(승인은 `approve` 만, 거절은 `reject` 만). 일하는 동안 × 로 닫았다 다시 열어도 일하는 중이다(풀린 확인으로 승인이 두 번 나가지 않는다).
- **데이터가 있는데 다시 읽기만 실패하면 화면을 바꾸지 않는다**(운영자 한 건 · 내 결제 한 건 · 응원하기): 창 · 오류 · 멱등 키가 그 컴포넌트 안에 살기 때문에, 통째로 오류 화면으로 바뀌면 「모르는 오류에서 같은 키 재사용」이 깨졌다. 운영자 한 건 화면은 띠 + 「다시 시도」를 더한다.
- 단추 낭독 이름: 결정 단추는 금액 + 결제 번호, 「다시 처리」는 이벤트 이름 + 결제 번호(없으면 결제사 결제 번호). 요청 처리 창은 결제 번호를 한 줄로 말한다.
- `PAYMENT.WEBHOOK_EVENT_NOT_FOUND` 를 장부 오류 코드에 더하고 「꺼짐」 판정에서 「없음」으로 본다. `packages/payment/README.md` 의 「운영자 API 가정」 표를 백엔드와 정한 계약(C1~C8)에 맞췄다.
- e2e(`paymentAdmin.e2e.ts`): 늘 참이던 단정(`getByText('운영자')`)을 「운영자 · 운영자가 환불함」 순서로, 기다림 없던 「결제사 호출 0」을 브라우저가 보낸 환불 POST 수 + 조용해질 때까지 기다림으로 바꿨다. **작성만 했다 — 백엔드가 들어온 뒤 실행한다.**

### Added — `@skeleton/ui` `ChoiceGroup` (F3 리뷰 1회차)

- **`ChoiceGroup`**: 하나만 고르는 선택지 묶음(WAI-ARIA radio group) — 칸마다 보조 `Button`, 고른 칸은 ✓ · 굵게 · 안쪽 선, Tab 은 한 번(고른 칸), 화살표 · Home · End(`nextChoiceIndex`)가 고른 칸을 옮기고 포커스가 따라간다. 이름은 `aria-label` 또는 보이는 제목에 잇는 `aria-labelledby`. 안 고른 칸의 hover 는 고른 칸과 다른 모양. 스토리 + `play`(키보드 · 포커스 · a11y). `apps/sample` 의 `AmountChoice` 를 옮긴 것 — 샘플은 이것을 쓴다.

### Fixed — `apps/sample` 응원하기 (F3 리뷰 1회차)

- **결제창을 닫고 돌아온 화면이 틀린 말을 하지 않는다**: 실패 주소로 돌아오면 주소만으로 「그만뒀어요」 / 「결제가 안 됐어요」라 한다(「확인 중」 · 「내역에서 다시 볼 수 있어요」가 아니다). 서버가 돈이 움직였다고 할 때(`PAID` · `CONFIRMING` · 환불)만 그 말로 뒤집는다. `failUrl` 에 우리 주문 id(`?order=`)를 싣는다 — 결제창이 `orderId` 를 싣지 않아도 그 주문을 닫는다. 가짜 토스에 `sdk: 'cancel-no-order-id'`.
- **`PAYMENT.*` 오류는 토스트로 한 번 더 뜨지 않는다**(`toastUnlessValidation`): 화면이 제자리에서 말한다. 「요청 거두기」 실패에도 제자리 문구.
- **결제창을 못 열면 누를 때마다 새 주문이 생기지 않는다**: 만든 주문을 화면이 들고 있다가 같은 금액으로 다시 누르면 창만 다시 연다.
- **e2e**: 한 파일의 시나리오들이 로그인을 한 번만 한다(`ensureSignedIn` — 둘째 시나리오부터 「로그인」 링크가 없어 던지던 것) · 탐침은 404 만 건너뜀(그 밖의 실패는 던진다) · 백엔드에 `skeleton.http.clients.payment-toss.response-timeout=10s` 를 같이 싣는다(`reconcile.first-delay` 가드) · `checkout-ttl` 40s · ⑥ 은 이 주문의 호출만 센다 · ① 은 내역 줄의 카드 표시를 단정한다.

### Added — `@skeleton/payment/admin` 운영자 부품, `apps/sample` 의 운영자 결제 화면, e2e (F4)

- **`@skeleton/payment/admin`**(선택 하위 경로 — `@skeleton/auth/admin` 과 같다. 기본 진입점은 이것을 싣지 않는다): `createPaymentAdminApi`(`/admin/payments` — 목록 · 한 건 · 직접 환불 · 환불 요청 목록 · 승인 · 거절 · 「결제사와 맞추기」 · 웹훅 수신함 보기 · 다시 처리) · 훅 `useAdminOrders` `useAdminOrder` `useAdminRefundRequests` `useAdminWebhookEvents` `useOperatorRefund`(의도별 `Idempotency-Key`) `useApproveRefund` `useRejectRefund` `useSyncOrder` `useRetryWebhookEvent`(변경이 끝나면 사용자 쪽과 같은 뿌리 `['payment']` 를 무효화) · `adminAccessProblem`(403 접근 차단 / 404 운영자 경로가 꺼짐 — 결제 한 건이 없다는 404 와 코드로 가른다).
- **부품 다섯**: `AdminOrderTable`(표 · 확인 필요 알약과 이유 · 상태 고르기 · 결제 번호 찾기) · `AdminOrderPanel`(한 건 — 결제사 결제 번호 · 환불 줄 · 이력 · 직접 「환불하기」 · 「결제사와 맞추기」, 주 단추는 하나) · `AdminRefundDialog`(직접 환불 전액/부분 · 요청대로 환불 · 요청 거절 — 돈이 나가는 행동은 늘 이 확인 창, 남은 금액을 넘는 금액은 화면에서도 막고 막힌 확인은 `aria-disabled` + 이유) · `RefundRequestTable`(결정을 기다리는 줄에 채운 단추 하나) · `WebhookEventTable`(처리되지 못한 줄에만 「다시 처리」). 줄 끝 행동은 모두 테두리 있는 단추이고 `renderAction` 링크에는 버튼 모양 클래스를 붙인다. 스토리 다섯 파일(`play` · 접근성 · 320/375px · 영어) · 마크업 시험 · 한국어 문구에 영어가 남지 않는 시험.
- **문구**: `PaymentLabels.admin`(`koPaymentLabels.admin`) — 낱말은 스펙 §11.2 한 벌(운영자 키까지 `labels.test.ts` 가 「쓰지 않는 말」을 막는다: 돈을 돌려주는 일은 「환불」 하나, 「승인」 · 「반려」 · 「동기화」 없음, 「결제사와 맞추기」, 「확인 필요」).
- **`apps/sample`**: `/admin/payments`(탭 전체 · 확인 필요 · 환불 요청, `?tab=` 에 남는다) · `/admin/payments/:id`(한 건) — `RequireRole ADMIN` 아래, 서버 403 은 「접근 차단」 · 404 는 「결제 관리를 쓸 수 없어요」. `admin.payments.*`(ko · en)은 낱말 시험(`cheerWording.test.ts`)이 본다. 메뉴 링크는 두지 않았다(계정 도구와 같다) · 웹훅 수신함은 화면에 두지 않았다(부품만).
- **e2e**: `payment.e2e.ts` ①의 운영자 환불 걸음이 API 호출에서 운영자 화면 조작(별도 로그인 컨텍스트 → 환불 요청 탭 → 「요청대로 환불하기」 → 확인 창)으로 바뀌었다. 새 `paymentAdmin.e2e.ts`: ⓐ 운영자만 들어간다 ⓑ 부분 환불(남은 금액을 넘으면 막힘 → 2,000원 환불 → 「일부 환불됨」, 결제사 취소 한 번 · 금액 2,000) ⓒ 요청 거절(사용자에게 「환불 안 됨」, 결제사 호출 없음) ⓓ 「결제사와 맞추기」. 운영자 경로가 닫힌 백엔드에서는 건너뛴다. **작성만 했다 — 백엔드 B7 · B8 이 들어온 뒤 실행한다.**
- `capabilities.json`: 항목 `payment-admin`(패턴) · `payment` 의 「운영자 화면은 아직 없다」 안내를 하위 경로로 고쳤다. `backend.modules` 에 `payment-jdbc` 는 아직 없다(kotlin main 에 들어온 뒤).
- **운영자 API 는 가정이다** — 스펙 §7 이 모양을 다 정하지 않아 `packages/payment/README.md` 의 「운영자 API 가정 — 백엔드 B7 이 맞출 것」에 경로 · 쿼리 · 응답 칸 · 오류 코드를 적었다.

### Added — `apps/sample` 응원하기: 금액 고르기 → 결제창 → 결과 → 내 응원 내역 → 환불 요청, 가짜 토스, e2e (F3)

- **화면**: `/cheer`(서버가 준 금액 목록에서 하나 — `@skeleton/ui` 의 `ChoiceGroup`(보조 `Button` 모양의 선택지), 고른 것은 테두리 · 바탕 · ✓ — 와 채운 단추 「응원하기」 하나, 테스트 키면 `TestModeNotice`, 못 쓰면 흐리게 두고 이유) → 결제창(`openCheckout`) → `/payments/return`(성공 · 실패 주소 둘 다 읽어 같은 주문의 승인을 한 번, `PaymentResult`) → `/cheers`(내 응원 내역 — `OrderList`) → `/payments/:id`(`OrderSummary` + 환불 요청 `RefundRequestDialog`). 메뉴에 「응원하기」, 설정에 「내 응원 내역」 링크 카드. 모두 `RequireAuth` 아래 · `noindex` · robots 에서 막음. 문구 `cheer.*`(ko · en)는 낱말 시험(`cheerWording.test.ts`)이 「쓰지 않는 말」을 막는다.
- **`apps/sample/src/cheer/`**: 응원 API(`GET /cheers/options` · `/cheers/me`) · 쿼리 훅 · `startCheer`(주문 → 결제창, 창을 닫으면 주문을 돌려놓는다) · `returnPlanOf`(돌아온 주소 → 할 일) · `shownOrderOf` · `cheerAsOrder` · `paymentLabelsFor`(패키지 문구 위에 응원 말만 덮는다).
- **`e2e/fakeToss.ts`**: 토스 문서 모양의 가짜(승인 · 취소 · 조회, Basic 인증 · 멱등 키 · 금액 대조) + 제어 `POST /control`(다음 승인을 거절 · 지연 · 유실 · 5xx, 결제창을 닫음 · 인증만 하고 떠남, 나중에 결제를 끝냄, 카드 번호) + 토스 SDK 대역 스크립트(`routeTossSdk` 가 `js.tosspayments.com` 요청을 가로챈다). 단위 시험 `fakeToss.test.ts`. `globalSetup.ts` 가 기본으로 띄워 백엔드에 `SKELETON_PAYMENT_TOSS_*` 로 알린다(`E2E_FAKE_TOSS=0` 이면 끈다).
- **`e2e/payment.e2e.ts`**: 스펙 §13.2 ①~⑦(결제 → 내역 → 환불 요청 → 운영자 환불 · 떠난 결제의 뒤늦은 정합 · 금액 변조 · 카드 거절 · 승인 응답 유실 · 새로 고침 · 그만둠). 백엔드에 응원하기가 없으면 건너뛴다. 운영자 환불은 운영자 화면(F4) 전이라 API 로.
- `capabilities.json`: `app-sample` 이 `payment` 를 끌고 온다(`autoIncludes`) · `payment` 의 `alsoVia` 에 `--with-sample`.

### Fixed — `@skeleton/payment` 막힌 환불 확인도 Tab 으로 닿는다, 환불된 결제의 결과 화면에 「결제 내역」(F2 리뷰 2회차)

- **`ConfirmDialog` 에 `confirmBlockedBy`**(더하기만 — 기존 prop 동작 그대로): 창 안에서 왜 못 누르는지 말하는 요소의 id 를 주면 확인이 `aria-disabled="true"` 로 흐리게 남고, Tab 으로 닿고, 눌러도 아무 일 없고(문구 입력 창에서도 제출하지 않는다), 그 요소가 단추 설명으로 낭독된다. `busy` 는 정말 일하는 중이라 그대로 `disabled`. 스토리 `BlockedConfirmStaysReachable`.
- **`RefundRequestDialog`**: `REFUND_IN_PROGRESS` · `REFUND_NOT_ALLOWED` 뒤와 환불할 금액 0 일 때 확인 단추가 꺼지지 않고 막힌 채 닿는다 — 이유 띠(`Alert`)가 단추 설명이다. 스토리 `ErrorRefundAlreadyOpen` · `ErrorRefundNotAllowed` · `NothingLeftToRefund` 가 `aria-disabled` · 닿음 · 설명을 단정한다. 「일하는 중이 아닌데 진짜 `disabled`」인 단추를 `packages/payment` 전체에서 훑었으나 더는 없었다(남은 `disabled` 는 `loading` 이 거는 것뿐).
- **`PaymentResult`**: `REFUNDED` 가 자기 단계가 되면서 빠졌던 「결제 내역」 단추를 되살렸다(스토리 `Refunded` 와 `ui.test.tsx` 가 단정).

### Fixed — `@skeleton/payment` 결제 결과의 세 갈래: 모르면 다시 보내고, 거절은 거절, 확정 4xx 는 따로(F1 확인 리뷰 2회차)

- **결과를 모르면 같은 주문의 승인을 다시 보낸다**: `useConfirmOrder`(`confirmOrderMutation`)가 네트워크 오류 · 시간 초과 · 5xx · 401 갱신 실패에 `CONFIRM_RETRY_LIMIT`(5)번, 1초에서 두 배씩 10초까지 다시 보낸다(그동안 `isPending`). 서버 계약이 받쳐 준다 — `CONFIRMING` 이면 202, `PAID` 면 200, 결제사 멱등 키 = 주문 id. 전에는 승인 요청이 서버에 닿지 못해 `PENDING` 이던 주문이 영원히 「확인이 늦어지고 있어요」였다(되묻기는 `PENDING` 을 묻지 않고, 결제 내역은 `PENDING` 을 빼고 준다).
- **`confirmOutcomeOf(error)`**: `declined`(402 `DECLINED`) · `rejected`(그 밖의 확정 4xx: 400 `AMOUNT_MISMATCH` · 409 `MODE_MISMATCH` · 409 `ORDER_NOT_PAYABLE` · 404) · `unknown`(그 밖 전부). 확정된 답은 다시 보내지 않는다.
- **`PaymentResult` 에 단계 하나**: 「결제를 확인하지 못했어요」(`result.unconfirmed`) — 확정 4xx 이고 주문이 아직 끝나지 않았을 때. 스피너도 「다시 해 보기」도 없고 「결제 내역」 + 참조 번호. 서버가 읽어 준 주문이 끝 상태면 그 상태가 오류를 이긴다. 다시 보내고도 끝내 모르면 곧바로 「확인이 늦어지고 있어요」다(전에는 모르는 오류가 30초 스피너였다).
- **되묻기 상한은 시계로 잰다**: 조회가 계속 실패해도 `Date.now() - 첫 답` 이 상한을 넘으면 멈춘다. 조회 하나가 실패해도 간격이 1초로 돌아가거나 5분 시계가 다시 돌지 않는다(회차 사이의 공백은 `errorUpdatedAt` 도 센다).
- **든 `Idempotency-Key` (`createIntentKeys`)**: 성공한 호출은 **자기가 쓴** 키만 버린다(그 사이 다른 입력으로 넘어갔다면 그 입력의 키가 남는다), 든 키에 수명 10분(`INTENT_KEY_TTL_MS`, 결제창 유효 시간 30분보다 짧게). 키 시험을 응답 전에 두 번 누르는 상황 · 다시 그려도 같은 키인지(스토리 `RetryAfterAFailureKeepsTheSameKey`)까지 넓혔다.
- **`loadTossPaymentsSdk`**: 포기한 시도의 늦은 `load`/`error` 가 그 뒤에 시작한 새 시도의 기억을 지우지 않는다. `readCheckoutReturn` 과 같게 `confirmRequestFromTossRedirect` 의 오류 문장도 주소의 금액 날값을 싣지 않는다.
- **README**: 결과 화면에서 승인 · 다시 보내기 · 단계 판정을 엮는 예시, `press()` 가 끝날 때까지 단추를 막는 예시(`disabled={create.isPending}` 은 주문이 만들어진 뒤 결제창이 뜨기 전 틈에 단추를 다시 연다). 맨 위 「kotlin 병합 뒤 할 일」 메모는 아래로 옮겼다(찍힌 프로젝트의 README 에 따라가지 않게).
- **kotlin 병합 뒤 할 일 (잊지 말 것)**: 백엔드 `payment-jdbc` 가 kotlin-skeleton 에 들어오면 `capabilities.json` 의 `payment` 항목 `backend.modules` 에 `payment-jdbc` 를 더하고, 같은 때 `backend.basePaths` 를 `["/api/v1/payments"]` 로 채운다. 지금 `basePaths` 는 `[]` 다 — 적힌 모듈(`payment`)이 열지 않는 경로를 적으면 `siblingCheck` 가 짝 경로가 없다며 검사를 건너뛰어 빈틈으로 통과한다.

### Fixed — `@skeleton/payment` 화면 부품: 링크는 버튼 모양, 영어가 안 남는다, 요청만 한 환불은 「환불 요청함」, 꺼진 단추도 Tab 으로 닿는다(F2 리뷰 1회차)

- **버튼 모양 링크**: `OrderList` 의 `renderAction` 이 네 번째 인자로 버튼 모양 클래스를 준다(작은 보조 `Button` 과 같은 테두리 · 높이 · hover · 포커스). 정본 스토리 `LinkAction` · README 예시는 링크에 그 클래스를 붙이고, `play` 가 테두리 · 바탕 · 높이를 단정한다. 없던 `<LinkButton>` 을 쓰라던 문구는 없앴다(`@skeleton/ui` 로 올리지 않았다).
- **한국어 문구를 넘기면 영어가 남지 않는다**: `ConfirmDialog` 에 `loadingLabel`(`@skeleton/ui`, 기본 `Loading` 그대로) — 환불 창 확인 단추의 「Loading 환불 요청하기」. 오류 알림의 낭독 말머리(`labels.errorLabel`) · 「더 보기」의 스피너 · 「거두는 중」 · × 단추(`창 닫기`). 낱말 시험이 `labels` 객체만 훑던 빈틈은 `ui.test.tsx` 가 한국어로 그린 마크업(태그를 벗긴 글자 + `aria-label`)에서 `Error|Loading|Close|Copy|Reference|…` 를 찾는 것으로 메웠다.
- **환불을 요청만 한 상태**: 계약에 `Order.openRefundStatus?: 'REQUESTED' | 'PENDING' | null`(백엔드가 맞춘다 · `refundPending` 은 그대로). 알약 · 요약은 `REQUESTED` → 「환불 요청함」(돈은 안 움직였다), `PENDING` → 「환불 중」, 칸이 없는 서버는 `refundPending` 만으로 「환불 중」. `OrderSummary` 는 환불 줄 중 열린 줄의 상태를 먼저 쓴다(머리 알약과 줄이 어긋나지 않는다). 막힌 이유도 「이미 환불을 요청했어요」 / 「환불 중이에요」로 갈린다.
- **「요청 거두기」**: `OrderSummary` 의 `onWithdrawRefund?(refund)` · `withdrawing?` — 내가 요청한(`REQUESTED` · `USER`) 줄 옆 테두리 단추. 상태 낱말은 「환불 요청 거둠」(「그만둠」은 결제창 이탈에만).
- **못 누르는 단추**: `aria-disabled="true"` + 눌러도 아무 일 없음 + 옆에 이유 한 줄(`aria-describedby`) — Tab 으로 닿고 이유가 낭독된다. `docs/ui-catalog.md` 의 원칙 절(「꺼진 버튼으로 막지 않는다」)과 `OrderSummary` 줄이 서로 맞게 다듬었다. 서버 설정(`refundRequestsEnabled`)을 아직 모르면(`undefined`) 단추를 그리지 않는다 — 켜졌다 꺼지는 단추가 없다.
- **환불 창**: 닫는 단추 「취소」 → 「닫기」(× 는 「창 닫기」) — 낱말 시험의 「취소」 예외가 없어졌다. 창이 보인 금액을 `amount` 로 보낸다. `REFUND_IN_PROGRESS` · `REFUND_NOT_ALLOWED` 뒤와 환불할 금액 0 이면 확인 단추가 막힌다(2회차에서 꺼짐 → `aria-disabled` 로 닿게 고쳤다). 묵은 오류는 부모가 열 때 `reset()`(README).
- **결과 화면**: 환불된 주문은 「환불됐어요」, 이름과 금액은 따로 칸, 겹쳐 읽히던 `role="status"` 중첩을 걷고 제목에 `aria-describedby`, 다른 주문으로 바뀌면 「늦어지고 있어요」도 처음부터. `OrderList` 는 불러오는 중 · 오류여도 받은 줄을 지우지 않는다.
- **문구**: 모르는 상태는 영문 코드 대신 「확인 필요」, 「돈은 나가지 않았어요」(단정)는 「결제가 끝나지 않았어요」, 「다시 해 보세요」/「다시 불러오기」 통일, 운영자 · 결제사 콘솔이 한 환불의 사유 문구 두 개, 같은 문장이 두 키에 있던 것(환불 막힘 이유)은 `refundBlocked` 하나. 문구 파일은 `labelTypes.ts` · `labels.en.ts` · `labels.ko.ts` 로 갈랐다(공개 이름은 그대로). 낱말 시험은 공백을 뗀 글자로 붙여 쓴 변형(「처리중」 · 「테스트모드」)을 잡고, 「결제 내역」 · 「환불 요청」 같은 긍정 단정을 더했다. 표 조회는 자기 키만(`Object.hasOwn`) — `constructor` 같은 코드가 와도 함수가 글자로 나오지 않는다.
- **좁은 폭**: `PaymentResult`(참조 번호가 붙는 단계, 영어도) · `RefundRequestDialog`(뷰포트 설정 320/375, 영어도) 스토리. 공백 없는 긴 영문 이름이 `Card` 머리에서 넘치던 것을 고쳤다(`@skeleton/ui` `Card` 의 제목이 줄을 바꾸고 `actions` 는 아래로 — 스토리 `UnbreakableTitleStaysInside`).

### Added — `@skeleton/payment` 화면 부품 여섯 개(F2)

- `OrderStatusBadge`(눌리지 않는 알약 · 열린 환불이면 「환불 중」) · `OrderList`(결제 내역 — 줄 끝 「자세히」 단추만 눌린다, 카드 표시 「현대카드 ····1234」) · `PaymentResult`(됐어요 / 확인 중 / 늦어지고 있어요 / 안 됐어요 / 시간이 지났어요 / 그만뒀어요 — 거절 종류별 문구, 결제사 코드는 `ErrorReference` 안에만) · `OrderSummary`(한 건 + 환불 줄 + 「환불 요청」, 못 누르면 이유를 옆에) · `RefundRequestDialog`(사유 고정 셋 · 확인/취소) · `TestModeNotice`.
- 문구는 `labels` prop(기본 영어 · `koPaymentLabels`), 낱말은 스펙 §11.2 의 한 벌 — 「쓰지 않는 말」이 기본 문구에 없음을 `labels.test.ts` 가 고정. 도우미 `formatMoney` · `cardDisplay` · `declineCategoryOf`.
- 스토리 여섯 파일(`play` · 접근성 · 320/375px) · `docs/ui-catalog.md` 여섯 줄 · `tests/support/ssrFixtures.ts` · `capabilities.json`(`needs` 에 `time` `ui`). 런타임 의존에 `@skeleton/ui` · `@skeleton/time` 추가.

### Added — `@skeleton/payment` 장부 API · 훅 · 결제창 열기(F1)

- `createPaymentLedgerApi(client, { basePath = '/payments' })`(주문 만들기 · 승인 · 그만둠 · 한 건 · 내역 · 환불 요청 · 거둠, 만들기 · 환불 요청은 `Idempotency-Key`) · 훅 `usePaymentConfig` `useCreateOrder` `useConfirmOrder`(결과를 모르면 같은 주문의 승인을 다시 보낸다 — 아래 「Fixed」) `useAbandonOrder` `useOrder`(`CONFIRMING` 동안만 간격을 늘려 되묻고 첫 답으로부터 5분이면 멈춘다) `useOrders` `useRequestRefund` `useWithdrawRefund`(키는 한 뿌리 `paymentKeys.all`; 환불 요청은 성공하면, 거둠 · 승인 · 그만둠은 끝나면(실패 포함) 뿌리를 무효화하고, 주문 만들기는 무효화하지 않는다 · `useCreateOrder` / `useRequestRefund` 는 한 의도의 `Idempotency-Key` 를 들고 있다 — 성공하면 그 키만 버리고 10분이 지나면 새로 만든다 · 승인 호출은 45초까지 기다린다) · `openCheckout`(토스 SDK v2 를 누른 그때 불러온다, 구매자 정보 없음, SSR 안전) · `readCheckoutReturn` · 장부 오류 코드 열네 개(`PaymentLedgerErrorCodes` `isPaymentLedgerError` `declineDetail`). 기존 `createPaymentApi` · `confirmRequestFromTossRedirect` · `isPaymentError` 는 그대로. 부품(F2) · `@skeleton/payment/admin`(F4)은 아직 없다. 백엔드 짝은 kotlin-skeleton `feat/payment-ledger`(`payment-jdbc` 가 들어오면 `capabilities.json` 의 `backend.modules` 에 더한다).

### Fixed — 이메일 등록 · 약관 재동의 막이 한 계정의 것이 된다, 독립 리뷰 반영(`@skeleton/auth` · `@skeleton/legal` · `@skeleton/realtime` · `apps/sample`)

- **계정 바뀜**: 두 컨트롤러에 `setAccount(accountId)` — 게이트가 매번 알린다. 계정이 **바뀌면**(다른 탭이 B 로 로그인 · 로그아웃; 토큰 저장소는 탭끼리 동기화된다) 이전 계정의 막이 접히고 붙잡힌 호출은 원래 403 으로 끝난다(B 의 토큰으로 나가지 않는다). 로그아웃 뒤에 늦게 온 403 은 막을 다시 세우지 않는다. 막이 열려 있는 동안 탭이 다시 보이면(visibilitychange · focus) 서버에 다시 묻는다 — 다른 탭에서 이미 등록 · 동의했으면 접고 붙잡은 호출을 보낸다(`reconsent.check()` 는 더는 묻지 않으면 닫는다). `ReconsentGate` 의 `deferCheck`: 앞 단계가 끝나야 묻는 앱이 계정을 숨기지 않고 확인만 미룬다.
- **이메일 필수를 안 켠 앱**: 주소 없는 소셜 계정은 예전처럼 제공자 단추가 바로 나온다(403 을 한 번 맞고서야 나오지 않는다), 힌트 문구 `emailAddHintReauth`. 필수 앱의 「서버가 말할 때만 제공자」 순서는 그대로. ko `emailReauthNeeded` 는 조사를 붙이지 않는다.
- **실시간 알림**: 막이 걷히면(`required → idle`) 403 으로 멈춘 스트림을 다시 잇는다(sample `subscribeGateRelease` — 토큰이 바뀌지 않는 이유로 풀린 403 이라 `subscribeAuthChanges` 만으로는 깨어나지 못했다). `subscribeAuthChanges` 의 뜻을 「다시 이어도 되는 때」로 넓혔다. 403 은 계속 `off`(진짜 권한 오류와 구분할 수 없다) — 풀렸다는 신호는 막의 주인이 준다.
- **그 밖**: `/account#delete` 같은 해시가 가리키는 구역으로 스크롤하고 제목에 포커스 · 막이 닫히면 열리기 전의 포커스 복원(`useRestoreFocus`) · 새로고침해도 `me.pendingEmail` 로 인증번호 단계 복원 · 쓸 수 있는 제공자가 없으면 「다시 시도」 · 제공자 목록을 앱이 켠 것으로 거른다(`enabledProviders`) · 인증번호 안내문에서 하드코딩 「10분」 제거(남은 시간은 카운트다운이 말한다) · `me.contactEmail` 키가 없으면 연락받을 이메일 구역을 그리지 않는다(키 없음 = 꺼짐, null = 아직 없음; 옛 서버는 404 로 사라지던 길이 남아 있다) · `flow.providerOfFailure(error)`(모듈 전역 WeakMap 이던 `providerOfFailure` 를 흐름 인스턴스로) · 로그아웃하면 끝난 소셜 로그인의 응답을 비운다 · 안 쓰는 라벨 `emailRequiredDone` 삭제 · `ContactEmailSection` · `EmailRequiredScreen` 분리.
- **api-client 동작 기록**: 한 요청은 **401 복구(토큰 갱신) 뒤에 403 복구**를 이어 받을 수 있다 — 갱신한 토큰으로 다시 보냈더니 이번엔 403(이메일 · 약관). 각 복구는 요청당 한 번, 같은 코드의 403 은 한 번 풀었으면 다시 풀지 않는다.
- **e2e**: `registerEmailViaGate` · `acceptLegalGate` 는 막이 뜰지를 서버(`GET /account/me` 의 `emailRequired`, `GET /legal/consents/me` 의 `blocked`)에게 먼저 묻고, 뜬다고 하면 삼키지 않고 기다린다(안 뜨면 실패). 「없다」를 고정 대기로 확인하던 곳은 요청이 끝났다는 신호(네트워크 유휴 · 뒤따른 메일)로 바꿨다. 막의 로그아웃 · 계정 삭제 단추를 눌러 끝까지. `emailReauth.e2e.ts` 는 표준 구성에서 돈다(두 번째 브라우저 컨텍스트가 같은 계정으로 로그인해 첫 세션을 `DELETE /auth/sessions?keepCurrent=true` 로 닫으면 그 세션의 첫 등록은 `REAUTH_REQUIRED` → 제공자 재동의 → 인증번호). 「이미 계정이 있나요?」(빈 계정 지우기 → A 로 로그인 → LINE 연결 → LINE 로 A 에 로그인)도 `emailRequired.e2e.ts` 에서 끝까지.

### Added — 이메일 필수: 「이메일을 등록해 주세요」 전면 화면, 계정 이메일 · 연락받을 이메일 두 구역(`@skeleton/auth` · `@skeleton/api-client` · `@skeleton/ui` · `apps/sample`)

백엔드(kotlin-skeleton `feat/email-required`, `docs/account-http-contract.md` 의 FINAL-6)에 맞췄다. 주인 결정: 「이메일은 받아야지. 있는 건 자동으로 등록하고, 없으면 강제로 입력하게 시키고, 추가 가능하게」 · 「복수 이메일이라는 건 연락받을 이메일」 · 「계정 이메일은 무조건 하나」. 둘 다 앱의 선택이라 **기본은 꺼짐**(sample 은 켠다).

- **등록 강제 화면** — `createEmailRequiredController()`(403 `ACCOUNT.EMAIL_REQUIRED` 를 붙잡았다가 등록되면 같은 호출을 다시 보낸다) · `<EmailRequiredGate>`(아래를 `inert` 로 두고 `EmailRequiredScreen` 이 덮는다 — 제목 「이메일을 등록해 주세요」 · 주소 → 인증번호(서버 `expiresAt`/`resendAvailableAt`) → 끝 · 「번호가 안 오면…」 안내 · 주소 고치기 · 로그아웃 · 「내 계정 삭제」) · `isEmailRequiredError`(전역 토스트에서 뺀다 — 쿼리 · 뮤테이션 모두). 이메일 막은 약관 막 바깥이라 한 번에 하나, 순서는 서버와 같은 이메일 → 약관 → 닉네임(약관 막은 `emailRequired.isReady()` · 등록 여부를 보고 그 뒤에 묻는다 — sample `LegalGate`). 현재 세션은 유지되고 다른 세션만 닫힌다(서버 `revokeAll(account, currentSession)` 로 확인).
- **1시간이 지난 첫 등록** — `403 REAUTH_REQUIRED` → 「보안을 위해 {제공자}로 한 번 더 확인해 주세요」 + 채운 단추 → 계정 설정이 열리자마자 제공자 동의(`emailReauthState`) → 돌아오면 이메일 구역이 인증번호를 이어 보낸다. `EmailSection` 은 주소 없는 계정의 첫 등록에 다시 인증을 먼저 내밀지 않는다(전에는 제공자 단추가 먼저였다).
- **api-client**: `ErrorCodes.ACCOUNT_EMAIL_REQUIRED` · `chainForbiddenRecovery(...)`(이메일 → 약관을 한 `recoverForbidden` 으로) · **다시 보낸 호출이 다른 이유로 또 403 이면 한 번 더 푼다**(전에는 어떤 403 이든 한 번뿐이라, 이메일 등록 뒤에 약관 403 이 오면 막혔다. 같은 이유는 여전히 한 번).
- **설정의 두 구역** — 「계정 이메일」(로그인 · 비밀번호 찾기 · 보안 알림에 쓰인다는 한 줄 · 이메일 필수 앱은 「지울 수 없고 바꿀 수만」) / 「연락받을 이메일」(`ContactEmailSection`, `settings.contactEmail`: 선택 · 공지/서비스 알림용 · 등록 = 주소 → 그 주소로 간 인증번호 · 바꾸기 · 지우기 · 없으면 「계정 이메일로 받아요」 · 서버 404 면 구역이 사라진다). `me.contactEmail` · `me.emailRequired` · `accountApi.requestContactEmail/confirmContactEmail/removeContactEmail`. 이메일 등록 전에 설정을 열면 이메일 등록과 계정 삭제 구역만(나머지는 서버가 403).
- **ui**: `CodeEntry` 의 여섯 칸이 좁은 폭에서 줄어든다(320px 화면의 카드 안쪽 ≈ 250px 에서 가로로 밀렸다) — 스토리 `FitsAnArrowColumn`.
- **sample**: 앱 맨 위 `EmailGate`(+`api/emailRequired.ts`), 설정 요약에 「계정 이메일」 · 「연락받을 이메일」, 소셜 가입 직후는 이메일 → 약관 → (닉네임: 막지 않는 띠 + 글쓰기 전 확인) 한 줄. 라벨 `sectionEmail` 은 「계정 이메일」(영어 Account email)로 바뀌었다.
- 가짜 `createFakeAccountApi({ emailRequired, takenEmails, reauthWindowExpired, firstRegistrationOpen, contactEmail, contactEmailOff })`, 스토리 `Patterns/Auth/Email required`(입력 → 코드 → 완료 · 이미 쓰인 주소 · 1시간 뒤 재동의 · 길 · 한국어 · 320/375px) 와 `Account settings` 의 새 스토리, e2e `emailRequired.e2e.ts`(가짜 LINE 주소 없음 → 강제 화면 → 메일함 코드 → 약관 → 홈 → 게시판 API · 연락받을 이메일 등록 · 삭제 · 비밀번호 찾기에 연락받을 이메일을 넣으면 메일이 안 온다) · `emailReauth.e2e.ts`(`E2E_EMAIL_REAUTH_WINDOW=PT0S` 실행에서만) · 기존 `social.e2e.ts` 는 주소 없는 LINE · X 가 먼저 이메일을 등록하도록 고쳤다.

### Changed — 소셜 로그인 · 연결 · 다시 인증이 콜백의 `state` 를 같이 보낸다(`@skeleton/auth`)

백엔드(kotlin-skeleton `chore/ops-docs`, `docs/account-http-contract.md` 의 `state?`)가 로그인 · 연결 · `socialReauth` 요청 본문에 선택 필드 `state` 를 받는다. Naver 는 토큰 발급에 인가 단계의 `state` 가 필요할 수 있어 백엔드가 받은 값을 Naver 토큰 요청에만 싣고, 다른 제공자는 무시한다.

- **모든 제공자에** 콜백 주소로 돌아온 `state`(비교를 마친 값)를 인가 코드와 함께 `state` 로 보낸다 — 로그인(`session.socialLogin` 의 `proof`), 연결(`accountApi.linkSocial` 의 `proof`, 최상위), 재인증(`socialReauth.state`). `SocialProof` 에 선택 필드 `state?` 가 늘었을 뿐 `AuthApi` · `AccountApi` 메서드 시그니처는 그대로(호환)다.
- `state` 는 로그 · 오류 · 에러 리포트에 싣지 않는다. 다른 제공자의 다시 인증에 걸쳐 연결을 이어 가는 왕복(`link-reauth`)에서는 먼저 받은 코드와 함께 이미 쓰인 `state` 가 그 왕복의 세션 저장소 기록에만 잠깐 있고, 완료 때 지워진다.
- 테스트: `social.test.ts` · `socialPkce.test.ts` · `socialLink.test.ts` · `authApi.test.ts` · `accountApi.test.ts`, 스토리 `SocialCallbackKeepsTheWantedPage` · `LinkCallbackCarriesTheProofBackToTheSettings` · `LinkAfterReconsentLinksOnceEvenUnderStrictMode`.

### Changed — 같은 이메일의 소셜 로그인은 자동으로 붙이지 않는다: 안내 화면과 연결 이어 주기(`@skeleton/auth` · `apps/sample`)

백엔드(kotlin-skeleton `fix/google-email-authority`)가 메일로 가입한 사람이 같은 메일의 소셜로 처음 로그인하면 `409 ACCOUNT.SOCIAL_EMAIL_CONFLICT`(`data` 없음)를 주도록 바뀐 데 맞췄다. 주인 결정 — 「그냥 연동 안 해주고 지가 등록하게」.

- **막다른 오류 → 안내 화면**: 전에는 일반 경고 한 줄(「같은 이메일의 계정이 이미 있어요 …」)과 글자 링크였다. 이제 제목 「이미 이 이메일로 가입한 계정이 있어요」 / 본문 「가입할 때 쓴 방법(이메일과 비밀번호, 이메일 링크, 다른 소셜)으로 로그인한 뒤, 계정 설정의 '로그인 수단'에서 'Google 연결'을 누르면, 다음부터 Google 로그인도 쓸 수 있어요.」(제공자 이름 뒤에 조사를 붙이지 않는 문장 구조) / 주 단추 「로그인하러 가기」 · 보조 단추 「처음으로」. `SocialCallbackScreen` 의 새 prop `homeTo` · `linkTo` · `provider`(없으면 옛 모양 — 계정 연결 콜백의 충돌은 뜻이 달라 그대로). **`AuthLabels` 변경**: `callbackConflictBody` 가 문자열이 아니라 `(providerName) => string`, 새 키 `callbackConflictSignIn` · `callbackConflictHome` · `callbackConflictUnknownProvider` · `methodLinkContinue`(번역을 쓰는 앱은 키를 더한다). 제목 문구도 바뀌었다.
- **이어 주기**: 「로그인하러 가기」로 로그인하면 `/account#methods` 로 가고, 로그인 수단 구역이 「Google 연결을 이어서 하세요」 한 줄 + 강조 테두리와 포커스가 간 그 제공자의 「연결」 단추를 보인다(`AccountSettings.linkIntent` · `SignInMethodsSection.linkIntent` · `SocialButtons.highlight`). 의도(어느 제공자)는 router state(`linkIntentState` · `linkIntentOf`)로만 옮긴다 — 저장소 · 주소 쿼리에 넣지 않는다. 돌아갈 곳은 로그인 화면이 이미 읽는 `state.from` 이라 `safeReturnPath` 검사를 거친다. 이미 연결됐거나 앱이 안 켠 제공자면 아무것도 더하지 않는다. 어느 제공자였는지는 `flow.providerOfFailure(error)`(거절된 `flow.complete` 의 오류를 제공자와 따로 기억한다).
- 로그인 화면의 이메일 칸은 미리 채우지 않는다(콜백이 이메일을 주지 않는다 — 테스트로 고정).
- **이메일 없는 계정**(주소를 안 주는 Google 등 `me.email` null): 계정 설정은 이미 「이메일 주소가 없어요」 + 새 주소 추가(제공자 동의를 다시 거침)로 그렸다 — 스토리 `EmailLessGoogleAccount` 로 고정. `apps/sample` 의 설정 카드는 빈 줄(—)이었는데 「이메일 없음」 + 「이메일 추가」 단추(`/account#email`)로 바뀌었다.
- 가짜 `createFakeAuthApi({ socialEmailConflict })`, 스토리 `Patterns/Auth/Social email conflict`, 라우트 스토리 `SocialEmailConflictGuidesToTheLinkInTheSettings`(콜백 → 로그인 → 강조된 연결 단추).

### Added — `@skeleton/author-profile` (작성자 프로필)

새 패키지. 백엔드 짝 `author-profile` 모듈(`/author-profiles`). 문구는 모두 `labels` prop(기본 영어). **`@skeleton/board` 를 import 하지 않는다**(`@skeleton/api-client` · `@skeleton/ui` 에 기댄다) — 보드와는 `authorPicker` 렌더 prop 한 곳(`AuthorPickerSlotProps` ↔ 보드의 `AuthorPickerArgs`)에서 만난다.

- **API · 훅**: `createAuthorProfileApi` · `useAuthorProfiles` · 만들기 · 이름 바꾸기 · 삭제 훅(끝나면 목록 무효화, `alsoInvalidate` 로 게시판 캐시도). `name` · `tag` 는 `string | null`(이름 없는 옛 글의 첫 프로필 · 꼬리표가 꺼진 서버) — `profileDisplay(profile, unnamed?)`. `ErrorCodes.AUTHOR_PROFILE_*`.
- **`AuthorPicker`**(게시판 `authorPicker` 에 꽂는다): 접힌 상태는 고른 `이름#꼬리표` 하나 — 긴 이름은 이름만 말줄임이고 꼬리표는 고정(접힌 단추 · 메뉴 항목 · 확인 단추 같은 구조). 처음 값은 이 스레드에서 쓴 프로필(①) → 이 기기가 기억하는 프로필(②) → 비어 있음 — 단 댓글을 받는 중(`threadLoading`)에는 확정하지 않고 단추를 잠근다. 스스로 채운 값은 출처를 기억해, **기억(②)에서 온 값만** 스레드가 나중에 다른 내 프로필을 가리키면(첫 불러오기 재시도 · 쪽 넘김) 그쪽으로 다시 정한다. 스레드(①)가 정한 값 · 사람이 고른 값은 건드리지 않는다. 이 스레드의 프로필과 다른 것으로 바꿀 때만 한 줄 확인(`Use ○○` / `Keep 지금 값`) — 떠 있는 동안 폼에 알려(`onUnsettledChange`) 제출을 막고, Esc · 폼 밖 포커스 · 잠금 · 값 변화로 닫히며, 누른 뒤 포커스는 선택기 단추로 돌아온다. 폼의 칸 오류 문장은 `aria-describedby` 로 이어진다. `AuthorPickerView.createOpensDialog` · `useProfileDialog({ api, title, … })`(선택기의 「프로필 만들기」가 여는 프로필 관리 대화상자 — 쓰던 글 유지, 닫을 때 포커스는 선택기 자리).
- **`AuthorProfileManager`**: 목록 · 추가 · 이름 바꾸기(한 번에 한 줄) · 삭제 확인. 저장 · 취소 · 삭제 뒤 포커스를 옮기고, 상한 문장은 추가 칸의 설명이다. 추가가 네트워크 오류(status 0)로 끝난 뒤 같은 이름을 다시 보내면 같은 `Idempotency-Key`. 429 는 이름 바꾸기만 `foldDuration`(초 · 분 · 시간 · 일, `labels.rateLimited` 가 `{ unit, value }` 를 받는다)로 시간을 말하고 추가는 시간을 약속하지 않는다.
- **기기 기억**: `createAuthorMemory(storage, accountId)`(키에만 계정 id, 만들 때 다른 계정의 키를 지운다) · `forgetAuthorMemory(storage)`(계정 id 없이 지우기 — 앱의 계정 변경 핸들러 한 곳에서 쿼리 캐시 비우기와 함께).
- **오류**: `isAuthorProfileFormError` 는 `AUTHOR_PROFILE.` 코드만 가린다(400 이름 칸 오류는 앱의 검증 실패 필터 몫 — sample 의 `errorToast.ts`). `refreshProfilesOnAuthorRefusal(client, error)` — 게시판이 작성자 id 를 거절하면(`BOARD.AUTHOR_NOT_ALLOWED`) 프로필 목록 캐시를 낡았다고 표시. 모르는 이름 칸 오류 코드는 일반 문구.

### Changed — `apps/sample`: 작성자 프로필 연결

- 설정 화면에 「글 · 댓글에 쓰는 프로필」 구역(`#profiles`, `AuthorProfileManager` — 이름 바꾸기 · 삭제는 게시판 캐시도 갱신). 계정 이름(닉네임)은 지우지 않았다 — 「나만 보는 이름」이라는 문구가 붙었고 안내 띠 · 대화상자의 문구도 같게 바뀌었다.
- 게시판: 글쓰기 · 댓글 · 답글에 선택기(`authorPicker`, 고치기에는 없음), 글 상세의 내 글 판정은 `isOwn`(서버의 `mine`), `<BoardComments key={post.id} postAuthor>`. 작성자 자리의 삭제 문구는 「삭제된 사용자」.
- **동작 변경**: 「닉네임이 없으면 쓰기 전에 닉네임 대화상자」(`NICKNAME_BEFORE_WRITE`)는 「서버가 작성자를 요구하는데 **이름 있는** 프로필이 하나도 없으면(백엔드가 자동으로 만든 이름 없는 첫 프로필뿐이어도) 쓰기 전에 프로필 만들기 대화상자」(`PROFILE_BEFORE_WRITE`)로 바뀌었다. 선택기가 이름 있는 프로필이 없을 때 「프로필 만들기」를 보이고 그 단추가 같은 대화상자를 연다(쓰던 글 유지) — 새 글 · 새 댓글 · 답글만 막히고 댓글 수정은 걸리지 않는다. `useNicknameGate().ensure` 는 없어졌다(`open` 만). 샘플은 `author-profile` 모듈이 필수다.
- **동작 변경**: 설정의 접힌 「문의용 정보」(계정 id + 복사)를 없앴다 — 계정 id 는 화면 · aria 어디에도 그리지 않는다.
- 전역 오류 토스트는 `AUTHOR_PROFILE.*` 오류를 건너뛰고(폼이 제자리에서 말한다) 게시판이 작성자를 거절하면(`BOARD.AUTHOR_NOT_ALLOWED`) `refreshProfilesOnAuthorRefusal` 로 프로필 목록을 다시 받게 하고(`app/queryClient.ts`), 계정이 바뀌거나 로그아웃하면 서버 상태 캐시와 함께 기기 기억(`forgetAuthorMemory`)을 한 곳(`onAccountChange`)에서 지운다.
- e2e `authorProfiles.e2e.ts`(백엔드 `author-profile` 이 켜진 샘플 필요) · 기존 e2e 의 글쓰기 단계는 프로필이 필요하면 하나 만들어 고른다.

### Changed — 닉네임 하나로 통일 · 눌리는 것은 눌려 보이게 · 닉네임 바꿀 때의 확인 문구(`@skeleton/author-profile` · `@skeleton/auth` · `apps/sample`)

주인이 견본 앱을 써 보고 — 「닉네임 여러 개 해놓고 선택해서 쓸 수 있게」 · 「눌리는 것들은 다 눌리겠구나 하게」.

- **화면에서 「프로필」이라는 낱말을 쓰지 않는다(코드 · 패키지 이름은 그대로)**. 사용자에게는 개념이 하나 — 「닉네임」. `@skeleton/author-profile` 의 기본 문구(영어)가 `profile` → `nickname`(`Choose a nickname` · `3 of 5 nicknames` · `New nickname` · `Add nickname` · 이름 바꾸기 → `Change`). sample 한국어: 구역 「내 닉네임」 · 「닉네임 {max}개 중 {n}개」 · 「새 닉네임」 · 「닉네임 추가」 · 「바꾸기」 · 꼬리표 설명 「같은 닉네임을 쓰는 다른 사람과 구분하려고 번호(#1234)가 붙을 수 있어요」.
- **sample 이 계정 닉네임(`displayName`)을 화면에서 숨긴다**: 설정 「계정」 구역의 닉네임 줄 · 설명, 안내 띠의 계정용 「닉네임 정하기」 · 계정 닉네임 대화상자(`NicknameDialog`) · `/account` 의 닉네임 칸 · 대시보드 인사말(이제 중립 인사)을 없앴다. 가입의 「닉네임」 칸은 그대로(서버가 그 값으로 첫 닉네임을 만든다), 도움말만 「첫 닉네임이 돼요. 나중에 더 만들거나 바꿀 수 있어요.」. `/account` 의 남은 절은 「언어 · 시간대」(`appAuthLabels` 가 `sectionProfile` · `profileSaved` 를 덮는다).
- **`@skeleton/auth` — `showDisplayName`**(`AccountSettings` · `ProfileSection` · `createAuthRoutes` 의 `settings`; 기본 `true` = 지금 동작 그대로): `false` 면 닉네임 줄(칸 · `닉네임#번호`)을 그리지 않고 저장 요청에도 싣지 않는다 — 언어 · 시간대만 남는다. 계정 닉네임 부품은 그대로 두고 starter 처럼 작성 닉네임을 쓰지 않는 앱의 계정 화면은 바뀌지 않는다.
- **안내 띠(`NicknameNudge`)는 한 가지**: 「이름 없는 닉네임만 있을 때」(링크 가입 등)에만 — 「닉네임을 정해 주세요」 / 「닉네임이 없으면 게시판에서 「이름 없는 사용자」로 보여요.」 / 주 단추 하나 「닉네임 정하기」(그 자리 대화상자) / 「나중에」. 글쓰기 전 확인(`PROFILE_BEFORE_WRITE`)도 **같은 대화상자**(`useNicknameDialog`). `useNicknameGate().open` 은 포커스 복귀를 위해 클릭 이벤트를 받는다.
- **눌리는 것은 눌려 보인다**: 설정의 「계정 관리 →」 는 줄 전체가 눌리는 링크 카드(`LinkCard` — 테두리 · 화살표 · hover/focus), 노트 · 글 제목 · 「모두 보기 →」 는 밑줄 글자 링크(`TextLink`). 작성자 선택기의 ▾ 는 본문 글자 크기 · 본문 글자색으로 키웠다(작은 회색 점이라 눌리는 단추로 안 보였다).
- **닉네임을 바꿀 때의 확인 문구**(`AuthorPickerNotice`): 「이 글에서는 에이#2232(으)로 쓴 적이 있어요 [그래도 비#0614(으)로] [에이#2232 유지] [댓글 등록]」 이 조사가 어색하고 단추 셋이 한 줄에 몰렸다 → 한 문장 「이 글에는 ‘에이#2232’ 닉네임으로 쓴 적이 있어요. 지금은 ‘비#0614’ 닉네임을 골랐어요.」 + 이름 없는 단추 둘 「이대로 쓰기」 · 「되돌리기」(좁은 화면에서는 줄이 바뀐다). **`AuthorProfileLabels` 변경**: `switchNotice(threadName, nextName)`(인자 하나 더) · `switchConfirm` · `switchKeep` 은 함수가 아니라 문자열. `withProfile` 은 쓸 곳이 없어 없앴다.
- **선택기 단추 ≠ 확인 문장 버그 수정**: 다른 닉네임을 고르면 확인 줄은 「지금은 ‘비’ 를 골랐어요」 인데 단추는 옛 닉네임을 보였다(확인 전 선택을 보류하는 설계). 이제 **선택을 곧바로 반영**하고(단추 = 올라갈 닉네임) 확인은 제출만 막는다. 「되돌리기」 · Esc · 폼 밖 포커스는 고르기 전 값으로, 「이대로 쓰기」 는 확인만 닫고 기기 기억에 쓴다. 확인 중에는 오류(빨강)가 아닌 주의색 한 덩어리. 폼의 작성자 자리(`AuthorSlot`)는 자기 줄을 통째로 쓰고 제출 단추는 그 아래 줄이다(확인이 떠도 위치가 튀지 않는다).
- e2e · 스토리 · 단위 테스트 · 카탈로그를 이에 맞췄다(`wording.test.ts` 가 한국어 · 영어 사전에 「프로필」/`profile` 이 없음을, `useAuthLabels.test.ts` 가 계정 화면 문구도 그러함을 지킨다).

### Changed — `apps/sample` 닉네임 안내 띠

- 닉네임 없는 계정의 안내 띠: 조건(계정 닉네임이 없음)은 그대로이고, 제목 · 주 버튼은 「닉네임을 정해 주세요」 · 「닉네임 정하기」(나만 보는 계정 이름), 보조 링크 「프로필 이름 정하기」가 설정의 프로필 구역으로 간다. 본문은 「첫 프로필이 만들어질 때의 닉네임이 한 번 복사된다」로만 말한다. 프로필 이름은 쓰기 시점의 프로필 게이트가 묻는다.

### Added — `@skeleton/ui`

- `RowMenu` 에 `describedBy`(버튼의 `aria-describedby` — 메뉴 칸 밖의 설명 · 폼 오류 문장의 id). 이름(`label`)은 그대로. 스토리 `DescribedByTiesAnOutsideDescriptionToTheButton`. 메뉴는 폭이 내용에 맞춰 넓어지고(`width: max-content`, 최소 12rem) 상한은 `min(24rem, 100vw − 여백)` — 상한을 넘는 항목만 상자 안에서 말줄임(전체 이름은 글자 그대로 낭독 이름), 항목의 `content` 로 보이는 모양을 직접 정할 수 있다(이름은 `label` 그대로). `Button` 의 `aria-disabled` 는 `:disabled` 처럼 흐리고 hover · active 효과가 없다.

### Changed — `@skeleton/board`: 작성자 선택기 자리 · `mine` 소유 판정 · `authorRequired` (작성자 프로필을 쓰는 서버)

다른 패키지를 모른 채, 작성자 id 가 계정 id 가 아닌 서버를 받을 수 있다. 옛 서버(필드 없음)는 그대로 동작한다.

- **타입**: 글 · 댓글 응답 `mine?`, `BoardConfig.authorRequired?`, 생성 입력 `authorId?`(고칠 때는 없다 — `PostPatch` 는 `Partial<Omit<PostInput, 'authorId'>>`). 응답의 `authorId` 는 프로필 id(`prf_…`) 또는 켜기 전 옛 행의 `pending:p<id>` · `pending:c<id>`.
- **소유 판정**: `isOwn(item, currentUserId)` = `mine ?? (authorId === currentUserId)` — `CommentItem` 이 쓴다(글 쪽도 같은 함수). `mine` 은 호출자마다 달라 계정이 바뀌면 앱이 쿼리 캐시를 비운다.
- **선택기 자리**: `PostEditor` · `CommentForm`(답글) · `BoardComments` 의 `authorPicker` 렌더 prop(`AuthorPicker` · `AuthorPickerArgs` = `{ value, onChange, threadAuthorId, threadLoading, invalid, disabled, onUnsettledChange, 'aria-describedby' }`). **`authorRequired === true` 일 때만 그려지고 `authorId` 를 싣는다**(서버는 필수가 아닐 때 보낸 `authorId` 를 403 으로 거절한다). 고치기 폼에는 주지 않는다. 값이 없으면 칸 오류로 막고 선택기로 포커스, 선택기가 답이 필요한 질문을 띄웠다고 알리면(`onUnsettledChange`) 그동안도 제출을 막고 포커스를 질문(`data-author-notice`)으로 보낸다 — 오류 문장은 `aria-describedby` 로 선택기에 이어진다. 필수인데 선택기를 꽂지 않았으면 막지 않는다(고를 수단이 없는 막다른 길이 되므로 서버가 400 `BOARD.AUTHOR_REQUIRED` 로 답한다).
- **스레드 단서**: `lastOwnAuthorId(comments)` — 현재 쪽의 `mine` 댓글 중 마지막 `authorId`(탈퇴 · `pending:` 건너뜀, 시각은 `Date.parse`). `BoardComments` 의 `postAuthor` 로 글 작성자를 대체 단서로 더한다. 현재 쪽의 댓글이 오는 중이거나 이전 쪽이 placeholder 인 동안은 `threadLoading`(첫 불러오기 **실패**는 아니다 — 선택기는 잠기지 않고 목록의 「다시 시도」가 있다).
- **폼의 작성자 오류**: 「안 골랐다」 · 「질문에 먼저 답해 달라」는 **사실**만 보관하고 문장은 그릴 때 지금의 `labels.authorRequired` · `labels.authorUnsettled` 에서 읽는다(문구가 바뀌어도 낡은 문장이 남지 않는다).
- **이식할 때 주의**: 새 라벨 키 `authorRequired` · `authorUnsettled`(`CommentLabels` · `PostEditorLabels` — 번역을 쓰는 앱은 키를 더한다, 없으면 영어 기본값) · `CommentForm.onSubmit` 이 `(body, authorId?)` · `onReply` 가 `(parentId, body, authorId?)`(옛 호출부는 그대로) · `PostEditorValues` 에 선택 `authorId` · 가짜 서버 `createFakeBoard({ authorRequired, owned })`(`mine` 을 싣고, 필수가 아닐 때 `authorId` 를 보내면 403).
- `@skeleton/api-client`: `ErrorCodes.BOARD_AUTHOR_REQUIRED`(400) · `BOARD_AUTHOR_NOT_ALLOWED`(403).

### Fixed — 독립 코드 리뷰 반영 (2026-10-07)

- **`/account-deleted`**: 열린 라우트라 아무 길로나 열려도 로그아웃되던 것 — 탈퇴 흐름이 넘긴 `state.purgeAfter` 가 있을 때만 안내하고 로그아웃한다. 아니면 로그인한 사람은 홈으로, 아닌 사람은 로그인으로(`accountDeletedDestination`).
- **일회용 토큰 한 번만 보내기**(`runOnce` → `createOnceRunner`): 모듈 전역 Map 을 없애고 `createAuthRoutes` 한 벌(`ctx.once`)이 쥔다. 진행 중에는 겹친 호출이 같은 약속을 나누고, 끝난 뒤 **성공은 완료 표시만**(토큰 응답 · 오류 안의 `restoreToken` 을 쥐지 않는다) 1분, **실패는 바로 잊는다**(일시 네트워크 실패는 다시 보낼 수 있다). 키는 종류 접두사(`magic-link:` · `link-reauth:`). `TokenLanding` · `MagicLinkLanding` 에 `once` prop.
- **반응 낙관적 갱신**: 같은 대상의 더 나중 누름이 진행 중이면 앞선 응답이 덮지 않는다(마지막 답이 덮는다). 글 반응이 끝나면 **목록 키만** 서버와 다시 맞춘다(상세는 조회수가 올라 제외). e2e 의 15초 대기를 걷었다 — PUT 응답을 기다린 뒤 이동한다.
- **`FormProblems`**: 요약 목록은 낭독 영역이 아니다(`role="group"`). 나타나는 순간 **한 번만** 낭독하고(고정된 `role="alert"` 하나) 이후 타이핑으로 목록이 줄어도 다시 읽지 않는다. 스토리가 낭독 영역의 변경 횟수 0 을 단정.
- **프로필 저장 콜백**: `AccountSettings` · `createAuthRoutes({ settings: { onProfileChanged } })`. 샘플은 내 프로필 쿼리와 게시판 키를 다시 읽는다(`refreshAfterProfileChange`) — 닉네임 대화상자도 같다. 스타터는 기본 그대로.
- **인증번호 다시 받기**: 만료 뒤의 다시 받기가 무시돼 지나간 `expiresAt` 이 오면 「새 번호를 보냈어요」 대신 처음부터 다시. 진행 중 두 번 눌러도 요청은 하나. 첫 가입 응답의 `resendExhausted` 를 버리지 않는다. `CodeEntry` 에 `restart`(더 다시 보낼 수 없는 번호가 만료되면 「처음부터 다시」로 포커스) · 만료 문구 `codeTimeUpNoResend`. 만료 판정 뒤에도 느리게 지켜봐(2초) 서버 시계 표본이 늦게 와도 잘못된 만료가 굳지 않는다.
- **작성자 꼬리표**: 겹침을 `nameKey`(NFKC · 소문자 · 보이지 않는 문자 제거)로 접어 비교(서버가 같은 이름으로 접는 `Sumin`/`sumin`). `BoardComments` 가 한 쪽의 모든 줄기를 한 범위로 계산해 `AuthorScope` 로 감싸지 않아도 줄기 사이 겹침이 잡힌다(`scopeNames`). 이름은 `<bdi>`, 작성자 열은 최대 폭 + 말줄임, 댓글 단추 이름(`답글: 수민#4821`)에 보이는 꼬리표 포함.
- **`Button.disabledReason` 삭제**(호출부 없음 · 꺼진 버튼은 키보드 · 터치로 이유에 닿지 못한다) — 원칙은 「꺼 두지 않고 누르면 이유를 말한다(`FormProblems`)」.
- **모듈 기본값 중립(깨지는 변경)**: `confirmPassword`(가입 · 재설정 · 변경) 기본 true → **false**, `ConsentBanner.reserveSpace` 기본 true → **false**. 샘플 · 스타터 · SSR 스타터가 명시적으로 켠다(앱 동작 그대로). 이번 묶음에서 새로 생긴 prop 중 기본값이 동작을 바꾸는 것은 이 둘뿐이다(`displayName` 은 처음부터 `off`).
- 작은 것들: 닉네임 입력의 `maxLength={60}`(UTF-16)을 뺐다(이모지가 잘렸다 — 검증은 코드 포인트) · `formatIp` 문구 「이 기기(로컬)」 → 「로컬 주소」 · 샘플의 닉네임 대화상자만 조용히(`meta.quietStatuses`, 전역 토스트의 `ACCOUNT.RATE_LIMITED` 일괄 제외 삭제) · `displayNameRateLimited` 는 코드로만 판정 · `DeletionPendingScreen` 으로 바뀔 때 제목으로 포커스 · `signUpPending` 허용 필드만 저장 · 만료 항목은 읽을 때 삭제 · `deleteAccount` 의 멱등 키 전달 · 가입 코드 단계 닉네임 재시도가 await 뒤 낡은 입력으로 덮지 않는다.

### Changed — 백엔드 FINAL-5 리뷰 계약(R1–R9) 반영 (2026-10-07)

- **R1 가입 인증번호 단계의 닉네임 겹침**: `verifySignUpCode(signUpId, code, { displayName? })`. `409 ACCOUNT.DISPLAY_NAME_TAKEN` 이어도 시도가 닫히지 않으므로 **양식으로 돌려보내지 않고** 그 자리에서 닉네임만 다시 입력받아(`NicknameRetry` — 「이미 쓰고 있는 닉네임이에요」) 같은 `signUpId` · 같은 인증번호로 다시 확인한다. 비밀번호 재입력 없음, 인증번호 남은 시간은 계속 흐른다. (이전 동작 「양식으로 돌아가 처음부터」는 없어졌다 — 라벨 `displayNameTakenRestart` 삭제, `nicknameRetryHint` · `nicknameRetryAction` 추가.)
- **R2 `resendAvailableAt: null`**: `CodeWindow.resendExhausted` · `PendingSignUp.resendExhausted`. 이 시도는 더 다시 보낼 수 없으니 「다시 받기」를 숨기고 안내(가입 「만료되면 처음부터 다시 가입해 주세요」), 시간이 다 되면 「처음부터 다시」 버튼 — 가입 · 이메일 변경 · 다시 인증 · 삭제 확인 모두(`VerifyCodePanel` · `ReauthProof`). 응답 타입 `resendAvailableAt?: string | null`.
- **R3 닉네임 변경 한도**: `429 ACCOUNT.RATE_LIMITED`(`retryAfterSeconds`) → 프로필 칸 아래 「닉네임을 너무 자주 바꿨어요. 3시간 12분 뒤에 다시 해 주세요.」(`displayNameRateLimited` · `formatWait` export, 전역 토스트는 샘플이 뺀다). 샘플 닉네임 대화상자도 같다.
- **R4 닉네임 필드 오류**: 서버 `Required` · `Size` · `Pattern` · `Reserved` 를 우리 문구로(`displayNameFieldError` — 서버의 영어 message 는 보이지 않는다). 사전 검증: `#` · `@` 는 같은 문구로 바로 안내하고, 길이는 **코드 포인트**로 센다(👩‍💻 같은 조합 이모지는 막지 않는다). 「1~60자로 입력해 주세요」.
- **R5 「이미 계정이 있어요」 메일의 링크**: `/login` · `/forgot-password` 는 샘플 · 스타터 · SSR 스타터에 있고 로그아웃 상태에서 열린다(스타터 라우트 테스트에 추가). 로그인된 채 `/login` 은 가려던 곳(대시보드)으로 이동한다.
- **R6 댓글 알림 payload**: 프런트(`@skeleton/notifications` · 샘플)는 payload 의 `authorName` 을 읽지 않는다 — 변경 없음. 계정 id 는 화면에 그리지 않는다.
- **R7 IPv6 압축 표기**: `formatIp` 가 `::1` 도 「이 기기(로컬)」로 처리하는지 테스트 추가.
- **R9 관리자 오류**: `ErrorCodes.ACCOUNT_ERASURE_IN_PROGRESS` · `ACCOUNT_ERASURE_RETRY` 와 문구(`errorErased` · `errorErasureInProgress` · `errorErasureRetry` · `errorNotSuspended`).
- 가짜: `createFakeAccountApi({ nicknameChangeLimit, reservedNicknames, resendExhausted })`, `fieldError`. 스토리: `NicknameTakenAtTheCodeStepAsksForAnotherInPlace` · `CodeStepWithNoMoreResends…` · `NicknameChangeLimitNamesTheWait` · `NicknameReservedByTheServerUsesOurSentence` · `NicknameSymbolsAreRefusedAtOnceEmojiAreFine` · `EmailChangeCodeWithNoMoreResends` · `DeleteCodeWithNoMoreResends`.

### Fixed — 실제 백엔드 QA: 링크 이중 redeem · 탈퇴 직후 화면 · 기기 목록 IP (2026-10-07)

- **링크 로그인이 두 번 redeem 되던 것**: 원인은 ref 가 아니라 **화면이 새 인스턴스로 다시 마운트**되는 것이었다(StrictMode 는 ref 가 이어져 막힌다 — 실측: 첫 인스턴스가 정리된 뒤 새 인스턴스가 `started=false` 로 효과를 돌렸다. 로그인되는 순간 위쪽이 화면을 다시 그린다). 같은 토큰의 호출을 모듈 수준에서 한 번만 보내고 결과(성공 · 실패)를 나눠 쓴다(`runOnce`, 1분 보관). `TokenLanding`(링크 로그인 · 확인이 필요한 링크의 「계속」)과 소셜 연결의 「두 인가 코드로 연결」에 적용. 소셜 로그인 콜백은 `flow.complete` 가 이미 state 별로 한 번(모듈이 아니라 flow 인스턴스 기준). 비밀번호 재설정 · 탈퇴 취소 · 인증번호는 사람이 누르는 호출이라 자동 제출이 아니다. 같은 링크를 일부러 새로고침해 다시 열면 서버가 410 으로 답하는 것은 정상(일회용).
- **탈퇴 직후 화면**: 삭제가 받아들여지면 `/account` 에 남지 않고 로그아웃 상태의 안내 `AccountDeletedScreen`(`/account-deleted`, 보호되지 않은 라우트)으로 간다 — 「탈퇴가 접수됐어요. {날짜}에 지워져요.」 + (`settings.selfRestore` 면) 「그 전에 다시 로그인하면 취소할 수 있어요.」 + 「로그인 화면으로」. 이 화면이 로컬 세션을 지운다(머리글도 로그아웃 상태). 샘플은 `settings.selfRestore: true`. `AuthPaths.accountDeleted`(기본 `/account-deleted`) 추가 — `paths` 를 통째로 만드는 앱은 한 줄을 더한다.
- **기기 목록 IP**: `formatIp` — 루프백(`127.x` · `::1` · `0:0:0:0:0:0:0:1` · `::ffff:127.0.0.1`)은 「이 기기(로컬)」(`labels.sessionsLocalDevice`), 그 밖의 IPv6 는 압축 표기.
- 샘플 `useMyProfile` 은 토큰이 없으면 요청하지 않는다(로그아웃 순간 캐시가 비워지며 다시 읽으려다 401 토스트가 뜨던 것). 낡은 주석(「오늘 백엔드는 만료 시각을 안 준다」 · 「동의 모듈은 아직 없다」) 정리.

### Changed — 눌리는 것은 한눈에 눌리는 것으로 보인다 (2026-10-07)

주인 피드백 — 「계정 설정의 닉네임 정하기 같은 버튼도 고치라는 건데. 눌리는 것들은 다 눌리겠구나 하게 디자인하라고」. 글자만 있던 버튼(`ghost`)이 원인이었다.

- **`@skeleton/ui` `Button`**: `ghost` 에 쉬는 상태의 테두리(`--border-strong`) + hover 바탕. 새 변형 `link`(밑줄 + 링크색, 상자 없음 — 글 사이 링크용). 높이 md 44px · sm 36px(거친 포인터 44px) · lg 52px. `:active`(눌림) · 더 또렷한 `:focus-visible` · 흐린 비활성 + `not-allowed`(막힌 이유는 비활성 대신 누르면 말한다 — `FormProblems`; 호출부 없던 `disabledReason` 은 이 묶음에서 뺐다). 위험은 위험색 테두리 + hover.
- 같은 원칙으로: `SectionCard` 펼침 머리(테두리 상자 + 화살표) · `AppShell` 내비(44px · hover 바탕 + 밑줄) · `PageHeader` 뒤로 링크(밑줄) · `RowMenu` ⋯(테두리 상자 · 이전에는 투명) · 알림 종 · 테마 토글 · 복사 · 목차 알약 · 대화상자 닫기 · 쪽 이동 · 탭이 44px, 샘플 `LinkButton`(ghost 테두리).
- **동작 변경(모양)**: 취소 · 보기 · 답글/수정/삭제 · 로그아웃 · 쿠키 설정 같은 `ghost` 버튼이 테두리 상자로 보인다. 버튼이 커져(38 → 44px) 줄 높이가 늘 수 있다. 입력칸 · 셀렉트(38px)는 그대로.
- **좁은 폭 머리글**: 버튼이 44px 로 커지며 로고가 종 버튼에 가려지던 것을 `AppShell` 에서 고쳤다 — 좁은 컨테이너에서 로고는 줄어들지 않고(`flex: 0 0 auto`), 행동들은 옆에 안 들어가면 다음 줄로 감긴다(320 · 360 · 390px 스토리 `SignedInHeaderAt…` 가 가로 스크롤 · 잘림 · 겹침 없음을 단정). 내비는 기본 글자색을 진하게, 지금 위치는 굵게 + 아래 막대 + 바탕, 눌림 바탕을 더했다.
- 가드: `packages/ui/src/Button/affordance.test.ts`(모든 변형의 쉬는 상태 테두리/채움 · 높이 · 상태 · 아이콘 버튼 표) · `apps/sample/src/components/LinkButton.affordance.test.ts` · 스토리 `EveryVariantLooksPressableAtRest` · `DisabledExplainsWhy`. 새 대비 짝(`--text-strong` on `--teal-wash` · `--teal-soft`, 눌린 주 버튼)을 `tests/contrast.test.ts` 에 등록. 원칙은 `docs/ui-catalog.md` 맨 위.

### Added — 닉네임: 게시판 작성자 표시 · 가입 닉네임 칸 · 꼬리표 (2026-10-07)

주인이 견본 앱을 써 보고 — 「게시판에 작성자가 없어서 뭐가 뭔지 모르겠다」 · 「계정 ID `acc_317e…` 가 박혀서 보기 싫다」. 백엔드 계약 가정: 글 요약 · 상세 · 댓글 응답에 `authorName`(닉네임 · null) · `authorTag`(4자리 문자열 · null) 추가(`authorId` · `authorDeleted` 유지), `GET /account/me` 에 `displayTag`, 닉네임 중복 금지 서버의 `409 ACCOUNT.DISPLAY_NAME_TAKEN`. 필드가 없는 옛 서버에서도 깨지지 않는다(모두 「이름 없는 사용자」).

- **`@skeleton/board`**: `PostSummary` · `Comment` 에 `authorName?` · `authorDeleted?` · `authorTag?`. 작성자 표시 규칙 한 곳 — `resolveAuthor` · `<AuthorName>`(아바타 + 이름, 아바타는 스크린 리더에서 숨겨 이름이 한 번만 읽힌다): 탈퇴(`authorDeleted` 또는 id 가 `deleted:`) → 「탈퇴한 사용자」/"Deleted user", 닉네임 → 그 이름, 없음 → 「이름 없는 사용자」/"Unnamed user". `PostList` 작성자 열(`labels.author`), `PostDetail` 의 제목 아래 줄, 댓글 · 대댓글. 꼬리표 `#4821` 은 `authorTag` prop(`'collision'` 기본 = 같은 목록 · 스레드에서 서로 다른 계정이 같은 닉네임일 때만 · `'always'` · `'never'`)이 정하고 흐린 글씨. `collidingNames` · `showsTag` 순수 함수. **`AuthorScope`**: 글 상세에서 `PostDetail` · `BoardComments`(`CommentThread`)를 감싸면 글쓴이와 그 글의 모든 댓글 작성자를 한 범위로 묶어 겹침을 판정한다(감싸지 않으면 영역마다 따로 — 기본 그대로). 샘플 글 상세가 감싼다. **동작 변경**: 댓글 작성자 자리 · 단추 `aria-label`(「답글: …」)에 계정 id 가 아니라 표시 이름이 들어간다(기본 `renderAuthor` 없음 → `<AuthorName>`). `renderAuthor` 는 `(authorId, { kind, name, tag, deleted })` 로 두 번째 인자가 늘었을 뿐 첫 인자만 쓰는 옛 호출부는 그대로 동작. `PostList` 표에 열이 하나 늘었다(셀 순서 작성자 → 댓글 …). 라벨 `authorDeleted` · `authorUnnamed`(글 목록 · 상세 · 댓글 공통) · `PostList.labels.author`. `BoardComments` 의 `beforeWrite?: () => boolean`(새 댓글 · 답글 · 수정을 보내기 직전에 false 면 막고 쓴 글은 남는다 — 앱이 먼저 할 일이 있을 때). 가짜 `createFakeBoard({ nicknames, tags })`(`deleted:` 로 시작하는 id = 탈퇴).
- **`@skeleton/auth`**: 가입 · 프로필의 이름 칸을 「표시 이름」/"Display name" 에서 **「닉네임」/"Nickname"** 으로(`labels.displayName`). `SignUpScreen` 에 `displayName: 'off' | 'optional' | 'required'`(기본 `off` — 스켈레톤은 기본을 안 바꾼다 · 옛 `askDisplayName` 호환), 앞뒤 공백 제거 1..60자, 필수인데 비우면 `FormProblems`. `ACCOUNT.DISPLAY_NAME_TAKEN` → 「이미 쓰고 있는 닉네임이에요」(가입 제출 · 프로필은 칸 아래, 인증번호 단계는 시도가 닫히지 않으니 그 자리에서 닉네임만 다시 입력 — 아래 R1). `AccountMe.displayTag?` — 프로필 절이 `닉네임#번호` 와 복사 버튼을 보인다. `ErrorCodes.ACCOUNT_DISPLAY_NAME_TAKEN`(`@skeleton/api-client`). 가짜 `createFakeAccountApi({ displayTag, takenNicknames })`.
- **`apps/sample`**: 가입에서 닉네임 필수 · 설정의 「계정 ID」 줄을 닉네임(`#번호`) · 이메일 중심으로 바꾸고 계정 id 는 접힌 「문의용 정보」(복사 버튼) 안으로 · 대시보드 인사말은 닉네임, 없으면 중립 인사(이메일 · id 를 쓰지 않는다) · 닉네임 없는 로그인 사용자에게 화면 위쪽의 눈에 띄는 띠(강조색 바탕 · 굵은 제목 · 채워진 주 버튼 「닉네임 정하기」 — 색만으로 강조하지 않고 본문 대비 4.5:1 을 `tests/contrast.test.ts` 가 지킨다) → 설정으로 보내지 않고 그 자리의 `Dialog`(닉네임 입력 · 저장 · 겹침 안내)로, 띠는 닫을 수 있지만 저장하지 않아 다음 방문에 다시 보인다(`NICKNAME_NUDGE` 로 끈다) · 닉네임이 없으면 게시판에서 글 · 댓글을 쓰려 할 때 같은 대화상자가 먼저 뜬다(`NICKNAME_BEFORE_WRITE` 로 끈다 — 쓰던 글은 남는다) · `useMyProfile`(`GET /account/me` 쿼리) · 게시판 한국어 · 영어 문구. e2e 의 가입 양식은 닉네임 칸을 채운다(실서버 e2e 로 확인). `starter` · `starter-ssr` · `workbench` 는 기본 off 라 동작 변화 없음.

### Added — 탈퇴 유예 중 로그인 「탈퇴를 취소할까요?」 · 정지 · 가입 차단 안내 · 코드 요청 응답의 시각 (2026-10-07)

백엔드(kotlin-skeleton `docs/account-http-contract.md` §8 · §9)의 탈퇴 수명주기 변경에 맞춘다.

- **`@skeleton/auth`**: 탈퇴 유예 중 계정이 로그인(비밀번호 · 링크 · 소셜)하면 `403 AUTH.ACCOUNT_DELETION_PENDING` → `DeletionPendingScreen`(「탈퇴를 취소할까요?」 · 취소하고 계속 쓰기 · 그대로 두기). 취소 = `authApi.cancelDeletion` / `auth.cancelDeletion`(`POST /account/delete/cancel` → 일반 로그인 응답, 세션 저장 · 가려던 곳 이동). 410 → 「시간이 지났어요」. `restoreToken` 은 메모리에만. 토큰이 없으면(서버 self-restore 꺼짐) 안내만. `deletionPendingOf(error)` · `AuthApi.cancelDeletion` 은 **필수 멤버**라 `AuthApi` 를 직접 구현한 앱은 한 줄을 더해야 한다. `ACCOUNT.SUSPENDED_CANNOT_DELETE`(「정지된 계정은 탈퇴할 수 없어요」) · `ACCOUNT.REGISTRATION_BLOCKED`(「이 주소(계정)로는 가입할 수 없어요」) 문구. 삭제 안내의 「직접 되돌릴 수 없어요」를 뺐고(self-restore 와 모순) `selfRestore` 를 알린 앱에만 「다시 로그인하면 취소」를 더한다.
- **`@skeleton/api-client`**: `ErrorCodes` 에 `AUTH_ACCOUNT_DELETION_PENDING` · `ACCOUNT_ERASED` · `ACCOUNT_SUSPENDED_CANNOT_DELETE` · `ACCOUNT_NOT_SUSPENDED` · `ACCOUNT_REGISTRATION_BLOCKED`. (관리자 화면의 `ERASED` · erase · 차단 목록은 이번에 안 했다.)
- **카운트다운**: `email/change` · `reauth/confirmation` · `delete/confirmation` 응답의 `expiresAt` · `resendAvailableAt` 을 쓴다(`createAccountApi` 가 응답을 돌려준다 · 없으면 어림). 어림 기본 TTL 1800 → **600 초**(백엔드 기본 10분 통일 — 안내 문구의 「30분」도 10분으로). 만료된 가입 시도의 「다시 받기」는 먼저 서버에 다시 받기를 하고 응답에 새 `expiresAt` 이 있으면 그 자리에서 타이머를 다시 시작(보관 상태도 갱신), 없으면(옛 서버) 처음부터 다시.
- 가짜(스토리): `createFakeAuthApi({ pendingDeletion, cancelExpired })` · `createFakeAccountApi({ suspended, registrationBlocked, codeWindowMinutes })`, 스토리 `Patterns/Auth/Deletion pending`.

### Added — 인증번호 남은 시간 카운트다운 (2026-10-07)

주인 요청 — 「10분 제한 뒀는데 카운트도 넣어줘 보통 다 있던데」.

- **`@skeleton/ui` `CodeEntry`**: `expiresAt`(절대 시각 — ISO · `Date` · ms) · `now`(시계) · `timeLabels` · `expirySource`(`server`/`estimate` → `data-expiry-source`) · `onExpire`. 칸 옆에 `mm:ss`(문구는 prop). **매 틱 `now()` 를 다시 읽는다**(감산 아님 — 탭이 잠들었다 깨도 맞고, 서버 보정 시계를 넘기면 기기 시계 오차가 없다). 60초 아래는 빨강 + 굵게 + 밑줄(색만이 아니다), 읽어 주는 영역은 60초 · 10초 · 끝에서만 바뀐다(초마다 낭독하지 않는다). 끝나면 칸 잠금 + 안내 + 「다시 받기」 포커스. 새 `expiresAt` 이 오면(다시 받기) 칸을 비우고 처음부터 센다. 서버 렌더에는 시간을 그리지 않는다(하이드레이션 일치). 움직임 없음. 다시 받기 쿨다운은 버튼 글자에 초로(`resend.labelWhileWaiting`) — 초마다 낭독되던 `aria-live` 는 없앴다. 순수 계산: `secondsRemaining` · `formatClock` · `stageOf` · `expiryMillis`.
- **`@skeleton/auth`**: 가입 · 이메일 변경 · 다시 인증(메일 코드) · 삭제 확인의 모든 코드 단계에 적용. 만료의 출처: 이메일 변경은 서버 값(`me.pendingEmailExpiresAt`), 서버가 응답에 시각을 주면(최신 백엔드) 그 값이 이기고, 안 주는 옛 서버는 **문서화된 유효 시간으로 어림**(전부 600 초, `codeTtlSeconds` 로 바꾼다). 응답에 `expiresAt` · `resendAvailableAt`(ISO)이 오면 코드를 안 고쳐도 서버 값이 이긴다(`codeWindowOf`). 시계는 `createAuthRoutes({ now: () => serverClock.now().getTime() })`(샘플 · 스타터 · SSR 스타터 배선, 응답 `Date` 헤더 — 교차 출처면 `Access-Control-Expose-Headers: Date` 필요). 가입의 보관 상태는 만료 · 재요청 **시각**을 함께 보관한다(코드는 보관하지 않는다) — 새로고침해도 남은 시간 · 쿨다운이 이어진다. 가입은 만료된 시도의 다시 받기를 서버가 조용히 무시하므로 시간이 다 되면 「다시 받기」가 처음부터 다시로 이어진다(`expiredResend="restart"`). 라벨 `codeTimeLeft` · `codeTimeMinute` · `codeTimeTen` · `codeTimeUp` · `codeResendWaiting`(ko · en). **동작 변경**: 가입 직후 30초는 「다시 받기」가 잠겨 있다(서버도 무시하는 구간).

### Added — 가입 폼 사용성: 비밀번호 확인 · 놓칠 수 없는 제출 피드백 · 쿠키 배너가 폼을 가리지 않는다 (2026-10-07)

주인이 실제로 써 보다 겪은 문제 — 「이메일로 가입하기 눌렀는데 먹통」(필수 약관을 안 켠 채 눌러도 요청이 안 나가고 체크박스 옆 작은 글자뿐 · 아래 쿠키 배너가 그것을 가렸다) · 「비번 일치하는지 보는 거 넣어야지」.

- **비밀번호 확인 칸**(`confirmPassword`, 모듈 기본 **꺼짐** — 모듈은 중립이라 앱이 켠다; 샘플 · 스타터 · SSR 스타터는 `createAuthRoutes({ confirmPassword: true })` 로 켠다): 가입 · 재설정 · 변경 · 첫 설정. 건드린 뒤부터 일치 여부 실시간 안내 · 다르면 제출 막힘 · 「보기」가 두 칸 함께 · `new-password` 둘 · 붙여넣기 허용 · 성공하면 함께 비움 · **확인 값은 API 로 안 간다**. 끄기: 화면 prop · `AccountSettings` · `createAuthRoutes({ confirmPassword })`. 라벨 ko · en. 앱이 켠 화면의 e2e · 스토리는 확인 칸도 채워야 한다(샘플 e2e · 스토리 갱신).
- **`@skeleton/ui` — `FormProblems` · `useSubmitAttempt` · `revealControl`**: 제출 버튼 바로 위 `role="alert"` 오류 요약(줄 = 그 칸으로 데려가는 버튼) + 첫 틀린 칸으로 포커스 · 스크롤(움직임 줄이기 존중) + 틀린 칸 오류 테두리(`Checkbox` `aria-invalid` 윤곽). `Field` 가 `id` 를 받는다. 제출 버튼은 꺼 두지 않는다 — 막힌 이유를 말해야 하니까.
- **적용한 폼**: 가입(이메일 · 비밀번호 · 규칙 · 확인 · 필수 약관 · 서버가 거절한 규칙) · 로그인 · 비밀번호 찾기 · 재설정 · 비밀번호 변경 · 이메일 변경 · 소셜 연결 본인 확인 · 계정 삭제(`disabled` 버튼이던 곳 — 이제 눌리고 「먼저 본인 확인을 해 주세요」) · 재동의 화면. 고치면 그 줄이 곧바로 사라진다(체크하면 약관 오류가 즉시 풀린다).
- **`@skeleton/marketing` `ConsentBanner`**: `reserveSpace`(모듈 기본 **꺼짐** — 앱이 켠다, 샘플이 켠다) — 배너가 떠 있는 동안 `body` 아래 여백 + `html` `scroll-padding-bottom` 을 배너 높이만큼 잡아(크기가 바뀌면 따라가고 사라지면 되돌린다) 맨 끝까지 스크롤하면 폼 · 오류 · 제출 버튼이 배너 위에 오고 포커스 · `scrollIntoView` 도 배너 밑으로 숨지 않는다. 모든 페이지에 통한다(페이지별 예외 없음). 끄면(기본) 예전처럼 겹친다.
- **동의 체크리스트**: 필수 줄은 굵게 · 못 채우면 줄 테두리 + `aria-invalid` · 「전체 동의」 아래 설명(`agreeAllHint`) · 「보기」는 같은 화면 위의 창이라 친 입력이 남는다(스토리로 확인).

### Added — 글로벌 소셜 로그인(Google · LINE · X, PKCE S256 · nonce)과 법적 문서 · 동의(`@skeleton/legal`) (2026-10-07)

- **소셜 로그인은 발견이 이끈다**: `GET /auth/methods` 의 제공자마다 `pkce`/`nonce`(REQUIRED · SUPPORTED · UNSUPPORTED) · `authorize {url, scopes, params}` 를 읽어 authorize 주소를 만든다 — 프런트에 제공자 주소가 없다(`SOCIAL_AUTHORIZE_PRESETS` 는 authorize 정보를 안 보내는 옛 백엔드용 **LEGACY** 대체 표 — kakao · naver). 순서는 백엔드가 준 순서. **깨지는 변경**: `createSocialLoginFlow(...).start` / `createSocialLinkFlow(...).start` 가 `Promise` 를 돌려준다(WebCrypto SHA-256) · `session.socialLogin` / `authApi.socialLogin` 의 네 번째 인자 `{ codeVerifier, nonce }`.
- **PKCE · nonce**: 시도마다 `state` · `codeVerifier`(CSPRNG 43자) · `nonce` 를 탭 `sessionStorage` 에 제공자 · 종류(login · link · reauth) · 계정에 묶어 두고 한 번 쓰고 지운다. `codeVerifier`/`nonce` 는 로그인 · 연결(최상위) · `socialReauth`(이메일 변경 · 연결 해제 · 삭제)에 실린다 — 연결 도중 다른 제공자로 다시 인증하는 왕복은 두 시도의 verifier 를 각자 보낸다. PKCE 필수 제공자는 WebCrypto 없이는 시작하지 않고(`PkceUnavailableError` · 문구) `pkce: UNSUPPORTED` 에는 PKCE 파라미터를 보내지 않는다. 새 오류 문구: `AUTH.SOCIAL_PKCE_FAILED` · `NONCE_FAILED` · `ID_TOKEN_INVALID` · `INVALID_AUTHORIZATION_CODE` · `PROVIDER_GATEWAY_ERROR`.
- **콜백이 진짜 제공자에 견딘다**: 취소(`access_denied`)는 실패가 아니라 「취소했어요」 · state 없이 오는 `error` · 다른 탭이 시작한 콜백(탭 규칙 안내) · 로그인 뒤 쿼리 없는 콜백으로 돌아오면(뒤로 가기) 가던 길로 · redirectUri 의 출처 · 끝 슬래시 · 경로 불일치를 개발 콘솔에 경고(`redirectUriProblems`). README 에 「실제 제공자 붙일 때」 — 로그인 · 연결/재인증 콜백 주소 표.
- **제공자 표시**: `providerPresentation` — google · line · x · kakao · naver 인라인 SVG 마크(모르는 코드는 중립) · 문구 `providerSignInText`(ko: 「Google로 / LINE으로 / X로 계속하기」). ko `providerNames.google` 은 「구글」 → 「Google」.
- **주소 없는 계정**(LINE · X): 이메일 절이 빈 값 대신 「주소 없음」, 「이메일 추가」는 제공자 동의를 다시 거친다.
- **`@skeleton/legal`**(백엔드 `legal` · `legal-jdbc` 짝): `createLegalApi` · 훅 · `ConsentChecklist`(필수/선택 · 전체 동의) · `SignUpConsents`(가입 폼 슬롯 `SignUpScreen.renderConsents` — 보낸 `consents` 는 `{type, version, locale}`) · `createReconsentController` + `ReconsentGate`(403 `LEGAL.RECONSENT_REQUIRED` 를 api-client 의 새 `recoverForbidden` 으로 받아 동의 뒤 막힌 호출을 다시 보낸다 · 로그인 직후 `blocked` 확인 · 제외 경로 `/legal` `/auth` `/account`) · `ConsentSettings`(상태 · 이력 · 선택 동의 철회) · `ApiLegalDocumentPage`(서버 마크다운 · 판 · 효력일). 스타터 · SSR 스타터 · 샘플이 배선한다(백엔드 스타터가 legal 을 켜므로 모든 찍힌 프로젝트에 포함). 서버에 legal 모듈이 없으면(404) 아무것도 그리지 않고 가입을 막지 않는다.
- `@skeleton/api-client`: `recoverForbidden`(403 을 한 번 풀어 보는 훅 — `recoverUnauthorized` 의 짝) · `LEGAL.*` 오류 코드. `AccountPage` 의 `settings.after`.
- **고침**: 느린 러너에서 지던 스토리 경주 둘 — `SectionIndex` 는 방금 누른 절을 관찰자 보고가 되돌리지 않는다 · 다이얼로그 스토리는 부모가 닫힘을 반영(포커스 복귀)한 뒤 다시 누른다.

### Changed — 계정 프런트를 백엔드 FINAL-3(인증번호 · kotlin-skeleton cbb8b4a)에 맞춘다 — 링크 왕복을 걷어낸다 (2026-10-07)

- **초안 대비 어긋남을 바로잡음**: `ACCOUNT.CODE_INVALID`/`CODE_EXPIRED`/`AUTH.TOO_MANY_REFRESHES` 코드 · `verifySignUpCode`(`createAccountApi(client, { deviceName })`) · `magicLinkRedeem`(세션의 `deviceName`)이 `X-Device-Name` 을 싣는다 · 가입 응답은 늘 `signUpId` 를 준다(메일 인증을 끈 백엔드만 `CREATED`) · `SignUpScreen.onVerifyCode` 는 필수가 됐고 코드 없는 「링크를 열어 주세요」 갈래는 없다 · 로그인 화면의 「인증 메일 다시 받기」 삭제(재전송은 `signUpId` 로만 — 미인증 계정은 더 만들어지지 않는다).
- **다시 인증 = 계정에 맞는 하나**(`ReauthProof` · `reauthKindOf(reauthSubjectOf(me))`): 비밀번호 · 메일로 받은 6자리를 **그 자리에서** 입력(`CodeEntry`; 틀리면 남은 횟수 · 만료면 새로 받기) · 주소가 없는 계정은 이미 연결된 제공자 동의 왕복(`socialReauth`). 이메일 변경 · 첫 비밀번호 · 소셜 연결 · **연결 해제(이제 다시 인증이 든다)** · 삭제가 같은 부품을 쓴다. 삭제는 별도의 삭제 코드 + 글자 확인.
- **이메일 변경 = 새 주소의 인증번호**: 설정의 코드 단계가 `me.pendingEmail` 로 열려 새로고침을 견디고 `POST /account/email/change/confirm` 로 마친다(다른 세션만 끊긴다). 서버에 취소 엔드포인트가 없어 「코드 다시 받기」는 새 요청이 대신하는 것.
- **제공자 동의 왕복**: `createSocialLinkFlow().start(provider, { accountId, action })` — 하려던 작업과 계정이 OAuth `state` 기록에 묶인다(`ProviderAction` · `SocialLinkContext`; 같은 콜백을 두 번 읽어도 같은 결과 · 다른 계정이 시작한 왕복은 거절 · 로그아웃하면 기록을 비운다). 돌아오면 설정 화면이 하려던 작업을 한 번만 이어서 한다.
- **`AUTH.TOO_MANY_REFRESHES`(429)**: `createSessionRefresher` 가 로그아웃하지 않고 일시 오류로 내보내며 `Retry-After`(없으면 30초 · 연속이면 두 배 · 최대 10분) 동안은 서버를 다시 부르지 않는다. 화면 문구 `errorTooManyRefreshes`.
- **삭제(깨지는 변경)**: `/confirm-reauth` 도착 화면(`ConfirmReauthLanding`) · `BroadcastChannel` 다시 인증 채널과 offer/claim/grant(`createBroadcastReauthChannel` · `listenForReauthToken`) · `resolveReauthLanding` · `createReauthStore` · `submitWithReauth` · `ReauthNotices` · `/confirm-email-change`(`ConfirmEmailChangeLanding`) · 옛 `/verify-email?token=` 도착(`VerifyEmailScreen`) · `reloadLater` · `accountApi.verifyEmail`/`confirmEmailChange`/`resendVerification` · `confirmationToken`(→ `confirmationCode`) · 라우트 옵션 `reauthChannel` · `reauthStore` · `AuthPaths.verifyEmail`/`confirmEmailChange`/`confirmReauth`/`confirmDelete` · `authStorageKeys` 의 `reauthPrefix` · `reauthChannel` · 라벨(`confirmReauth*` · `verifyEmail*` · `confirmEmailChange*` · `reauth{Hint,Sent*,Ready*}` · `deleteMail*`). 링크가 남은 곳은 비밀번호 재설정과 링크 로그인뿐. 오래된 메일의 링크(`/verify-email` · `/confirm-email-change` · `/confirm-reauth` · `/confirm-delete`)는 `LegacyLinkNotice` 한 장(`legacyLinks` 옵션)으로 보낸다. `SocialLinkPasswordScreen` 은 `SocialLinkProofScreen`(세 종류)으로. `PasswordSection` · `EmailSection` · `SignInMethodsSection` · `DeleteAccountSection` 은 `hasPassword` 대신 `subject`(`reauthSubjectOf(me)`) · `requestReauthCode`/`requestDeleteCode` 를 받는다. `@skeleton/ui` `ConfirmDialog` 에 `confirmDisabled`.
- PKCE 는 백엔드가 이번에 미뤘다 — OAuth `state` 검사가 로그인 CSRF 방어다.

### Fixed — 계정 프런트 독립 보안 검토(REVIEW-react) 반영 (2026-10-06)

- **I1 갱신이 로그아웃을 이기지 않는다**: `createSessionRefresher` 가 응답 뒤 저장소를 다시 읽어 보낸 자격과 다르면(로그아웃 · 다른 로그인 · 다른 탭의 로그아웃) 응답을 버리고 `false`(「세션 끝남」 알림 없음).
- **I2 서버 상태 캐시 비우기 한 곳**: `onAccountChange(session, listener)`(로그인한 계정이 사라지거나 바뀔 때 — 로그아웃 · 다른 탭의 로그아웃 · 갱신 실패 · 401 처리기 · 링크 · 소셜로 다른 계정이 들어올 때; 처음 로그인과 같은 계정의 토큰 갱신은 아니다). 세 앱이 `queryClient.clear()` 를 여기에 건다(`apps/*/src/app/queryClient.ts` · starter-ssr 는 `createClientRuntime`). 버튼마다 부르던 `queryClient.clear()` 는 걷었다. 세션이 저장소 둘을 바꾸는 동안 중간 상태가 구독자에게 새던 것도 막았다.
- **I3 다시 인증 보관소가 계정에 묶인다**: `ReauthStore.forAccount(id)`(다른 계정이 적은 하려던 작업 · 토큰은 읽히지 않고 버려진다) · `clear()`(로그아웃) · `peekToken()`/`clearToken()`(호출이 성공한 뒤에만 지운다 — 일시 오류에 토큰 · 작업을 잃지 않는다). 본인 확인 토큰 제안은 **claim → grant 두 단계**라 하려던 작업이 있는 탭이 둘이어도 한 탭만 쓴다(`ReauthChannel.onOffer` 가 `{ claim, take }` 로 바뀌었다). `/confirm-reauth` 는 로그인한 계정에만 의미가 있어 가드 아래로 옮겼다(로그아웃 상태로 열면 로그인한 뒤 돌아온다).
- **I4 소셜 콜백이 백지가 되지 않는다**: 방법을 못 받았거나 그 제공자가 없으면 오류 화면(발견 실패면 「다시 시도」), 쓰이지 않은 인가 코드는 주소창에서 지운다. **I5**: 콜백의 이동 · 「가려던 곳」 읽기를 렌더가 아니라 effect(+ref)로.
- **I6 스타터 저장소 기본을 문서와 맞춘다**: `apps/starter` · `apps/starter-ssr` 의 토큰 저장소 기본이 `localStorage`(+ `crossTab`)로 — 샘플 · README · `.env.example` 이 말하던 대로. 문서와 코드가 어긋나면 `tests/authShells.test.ts` 가 막는다. **마이그레이션**: 스타터를 쓰던 프로젝트는 한 번 로그인이 풀린다(저장소가 바뀐다). 탭마다 따로 로그인하려면 `storage.ts` 를 `sessionStorage` 로(탭 복제가 같은 리프레시 토큰을 둘이 쥐는 점에 주의).
- **I7 실시간 알림이 토큰 만료 뒤에도 산다**: `createSseClient({ recoverUnauthorized, subscribeAuthChanges })` — 401 이면 갱신 한 번 뒤 다시 잇고(되풀이 없음), 토큰이 바뀌면 죽은 스트림을 다시 잇는다. 샘플의 `useLiveNotifications` 가 `refresher.refresh` · `tokenStore.subscribe` 를 건다. STOMP/WebSocket 클라이언트(`createStompNotificationClient`)와 워크벤치의 손으로 넣은 토큰 경로는 이 앱들의 세션 갱신과 이어져 있지 않아 손대지 않았다.
- **M1** 일회용 토큰 · OAuth 코드는 읽은 뒤 `history.replaceState` 로 주소창 · 히스토리에서 지운다(`scrubUrlParams`). 모든 앱 껍데기(`index.html` · 찍힌 프로젝트 포함)에 `<meta name="referrer" content="no-referrer">`. **M2** `TokenLanding` 에 `requireConfirm`: 이메일 인증 · 이메일 변경 링크는 기본으로 「계속」을 눌러야 서버를 부른다(메일 스캐너가 대신 확정하지 못하게); 링크 로그인은 계약대로 도착하면 바로(`requireConfirm={false}`). **M3** 401 처리기(`createUnauthorizedHandler({ refreshStore })`)가 두 저장소를 함께 비운다. **M4** `createAuthSession({ refresher })` — `restore()` 도 single-flight · 탭 락을 거치고 죽은 자격을 비운다; starter-ssr 의 `isRestored()` 는 갱신이 끝난 뒤에 참이 된다(가드가 먼저 로그인으로 보내지 않는다). **M5** `safeReturnPath` 가 제어 문자 · 역슬래시를 거절하고 URL 로 풀어 출처를 확인한다(`'/\t/evil.example'`). **M6** 모듈 전역 제거: `browserReauthChannel` 삭제(앱이 `createBroadcastReauthChannel(keys.reauthChannel)` 를 만들어 `createAuthRoutes({ reauthChannel })` 로 넘긴다), 발견의 경고 기억은 라우트 한 벌마다. **M8** `VITE_AUTH_METHODS` 가 `magic_link` · `magic-link` 둘 다 받는다(`new-project.sh --auth-methods` 도). **M9** 가입 성공 뒤 비밀번호를 state 에서 비움 · 이메일 변경 확인이 무조건 로그아웃시키지 않고 한 번 물어봄 · 삭제 예약 안내가 가드에 가려지지 않게 「로그아웃」 버튼 · 관리자 표 정지 사유를 닫을 때 비움 · `createAuthRoutes` 의 `session` 은 선택.
- **M10 이름공간(마이그레이션 주의)**: 저장 키 · 락 · 채널 이름이 앱 이름으로 나뉜다 — `authStorageKeys(namespace)`(`<ns>.accessToken` · `.refresh` · `.auth.refresh` · `.reauth.` · `.returnTo` · `.social.` · `.social-link.` · `.signUp`), 앱은 `authConfig.ts` 의 `AUTH_NAMESPACE`(sample `sample` · starter `starter` · starter-ssr `starter-ssr`; `new-project.sh` 가 새 이름으로 찍는다). 패키지의 기본 이름공간은 옛 이름 `skeleton` 그대로라 직접 쓰는 곳은 영향 없지만, **세 앱은 옛 `skeleton.*` 키를 더 읽지 않는다 — 배포 후 한 번 다시 로그인한다**. 옛 키는 브라우저에 남는다(원하면 앱이 한 번 지운다).
- **테스트**: 방어를 빼면 실패하도록 고친 것 — 「다시 갱신하지 않는다」(이제 호출 횟수 1), 로그인/연결 state 접두어(같은 저장소에서 서로의 state 를 거절하는지), 일회용 호출 한 번(스토리: 더블클릭 · 마운트 한 번), 새 비밀번호 비저장(진짜 호출부를 거치는 스토리). 새 것: autocomplete 속성 · 삭제의 글자 입력 확인(대소문자) · 소셜 콜백 오류 · 주소창 토큰 지움 · 앱별 캐시 비우기 배선 · 이름공간. 스토리 실행기는 StrictMode 의 이중 effect 를 재현하지 않는다(실측) — 그 경로는 ref 가드와 e2e 가 맡는다.

### Added — 인증번호(6자리) 흐름의 프런트 쪽(초안 — 위 FINAL-3 항목이 확정판) (2026-10-06)

- **`@skeleton/ui` `CodeEntry`**: 6칸 인증번호 입력(숫자 키패드 · 첫 칸 `one-time-code` · 붙여넣기 · 칸 사이 Backspace · 방향키 · 다 채우면 자동 제출 · 오류 · 다시 보내기 쿨다운). 일반 입력 부품이라 `@skeleton/ui`(문구는 모두 prop).
- **`@skeleton/auth`**: `VerifyCodePanel` · 가입 화면의 코드 단계(`onVerifyCode` · `onResendCode` · `initialPending`) · `createSignUpPending`(새로고침을 견딘다 — 10분, 비밀번호는 저장하지 않는다) · `accountApi.verifySignUpCode` · `resendSignUpCode` · `confirmEmailChangeCode` · `ReauthCredential` 의 `confirmationCode` · `socialReauth` · `unlinkIdentity(id, reauth)` · `ACCOUNT.CODE_INVALID` · `CODE_EXPIRED`. 이메일 변경 · 다시 인증 · 삭제 확인의 코드 입력 화면과 제공자 재동의 왕복의 UI 는 아직 옛 링크 방식이다(API 는 준비됨).

### Changed — 계정 프런트를 보안 검토를 거친 백엔드(account-http-contract FINAL-2 · kotlin-skeleton 155bc75)에 맞춘다 (2026-10-06)

- **다시 인증(비밀번호 없는 계정)**: 이메일 변경 · 첫 비밀번호 · 소셜 연결은 `confirmationToken`(없으면 403 `ACCOUNT.REAUTH_REQUIRED`). `createAccountApi.requestReauthConfirmation()`(`POST /account/reauth/confirmation`) · `changePassword` / `changeEmail` / `linkSocial` 이 `confirmationToken` · `currentPassword` 를 받는다. 설정 화면이 하려던 작업을 탭 `sessionStorage` 에 기억하고(`createReauthStore`) 메일 링크의 새 도착 화면 `/confirm-reauth`(`ConfirmReauthLanding`)가 같은 브라우저의 다른 탭에 토큰을 넘기거나(`BroadcastChannel`) 보관해 설정에서 이어 간다. 비밀번호 계정의 소셜 연결은 제공자에 다녀온 뒤 현재 비밀번호를 받는다(`SocialLinkPasswordScreen` · `createSocialLinkFlow().read`).
- **`GET /auth/methods` 발견**: 앱은 로그인 방법 · 가입 열림 · 소셜 제공자(공개 clientId)를 백엔드에서 알아낸다(`discovery` 옵션 · `useAuthMethods` · `loadAuthMethods` 5분 공유) — 로딩 화면(틀린 방법이 깜박이지 않는다) · 실패 시 대체 + 다시 시도. `VITE_AUTH_METHODS` · `new-project.sh --auth-methods` 는 **고정(덮어쓰기)** 으로 바뀌었다(`DEFAULT_AUTH_METHODS` 가 빈 값이면 백엔드가 말하는 대로). 리프레시 전달 방식 불일치는 개발 콘솔 경고.
- `me.pendingEmail` · `pendingEmailExpiresAt` 로 이메일 변경 「확인 대기」를 서버에서 그린다(새로고침 뒤에도) — 서버가 비동기로 채우므로 요청 직후 몇 번 다시 읽는다. 소셜 연결 해제 · 계정 삭제 뒤 세션 목록을 다시 읽는다. 운영자 호출의 403 은 「접근 차단」(로그아웃 없음), 목록은 `size ≤ 100` · `page ≥ 0`. `ACCOUNT.REAUTH_REQUIRED` 코드 · 문구.
- 소셜 연결(병합) 직후 설정에 「계정 주소로 알림 메일을 보냈어요」 안내(`linkedProvider`). 확인된 제공자 이메일이 기존 계정으로 바로 로그인되는 경우(백엔드 `merge-on-verified-email`)와 꺼 둔 경우의 409(`ACCOUNT.SOCIAL_EMAIL_CONFLICT`)를 둘 다 다룬다.
- 갱신 도중 페이지 이동(응답 손실)은 백엔드 `reuse-grace` 가 있으면 이어지고 0s 면 한 번 깨끗이 로그아웃한다 — `refreshNavigation.test.ts`. 쿠키 모드는 한 줄 스위치(`DEFAULT_REFRESH_DELIVERY`) + `cookieDelivery.test.ts`.
- **고침**: 비밀번호 「보기」 토글이 좁은 화면에서 입력칸 아래로 내려가던 것(스토리가 20rem 에서 위치를 잰다).
- **카탈로그 ↔ kotlin 카탈로그**: `newProject.kotlin`(usage · `--dry-run` · starterModules)을 kotlin 의 것과 같게, 앱 항목의 모듈 닫힘 · basePaths, `/ws/notifications` 제거, payment 문서. `scripts/capabilities.d/siblingCheck.mjs` 가 옆 레포를 읽기만 해 양방향으로 맞는지 본다(`tests/capabilities.skeleton.test.ts`).
- **e2e**: 준비 단계가 자체 mailpit 을 띄우지 않고 백엔드 `scripts/sample-e2e-backend.sh` 가 올린 것(`MAIL smtp=… api=…` 줄)을 쓴다. 새 여정: 방법 발견 · 갱신 중 이동 · 이메일 변경 확인 대기(새로고침 뒤) · 모든 세션 종료 · 비밀번호 없는 계정의 본인 확인 왕복(다른 기기 · 새 탭 · 첫 비밀번호) · 운영자 목록 페이징 거절.

### Added — 계정 수명주기 프런트: 토큰 자동 갱신 · 가입/메일 인증/재설정/링크 로그인/계정 설정 화면 · 라우트 한 벌 · 선택 관리자 표 (2026-10-06)

백엔드 kotlin-skeleton `docs/account-http-contract.md`(account · auth-session · auth-magic-link) 짝. 로그인 방법은 앱 설정으로 켜고 끈다(비밀번호 · 이메일 링크 · 소셜).

- **`@skeleton/api-client`**: 계정 · 세션 에러 코드 25개(`AUTH.EMAIL_NOT_VERIFIED` … `ACCOUNT.METHOD_UNKNOWN`) · `retryAfterSeconds(error)`(429 본문 `data.retryAfterSeconds`, 없으면 `Retry-After`) · `createApiClient({ recoverUnauthorized, withCredentials })` — 인증이 붙은 요청이 401 이면 훅 한 번, true 면 같은 요청을 **한 번만** 다시 보낸다(`skipAuth` 요청은 제외 · 훅이 던진 에러는 그대로 나간다).
- **`@skeleton/auth` 세션 층**: `createSessionRefresher`(401 갱신 single-flight · 새 리프레시 토큰을 먼저 저장하는 회전 안전 · 다른 요청 · 탭이 이미 갱신했으면 호출 없이 재사용 · `navigator.locks` 로 탭 줄 세우기 · 재사용 · 만료 · 정지면 두 저장소 비우고 `onSessionEnded`) · `createRefreshStore` · 저장소 `crossTab`(`storage` 이벤트)와 `reload()` · `createAuthApi` 에 `refresh` · `logout` · `magicLinkRequest/Redeem` · `X-Device-Name` · 쿠키 모드(`X-Requested-With`) · `createAuthSession` 의 `restore()` · `signIn()` · `magicLinkLogin()` · 로그아웃은 이 기기를 먼저 비우고 서버에 알린다. `body`(기본) · `cookie` 둘 다. 서버 렌더에서 import 때 브라우저 전역을 읽지 않는다.
- **`@skeleton/auth` 화면 · 라우트**(`@skeleton/ui` 만 사용 · 문구는 `labels` prop — 기본 영어, `koAuthLabels`): `SignInScreen`(`methods` 설정이 비밀번호 · 소셜 · 이메일 링크를 정한다 · 미인증 다시 보내기 · 429 카운트다운) · `SignUpScreen`(서버 정책 체크리스트 · 강도 · 캡차 슬롯 · 약관 동의 슬롯이 체크한 판을 콜백으로 보고) · `CheckEmailPanel` · `VerifyEmailScreen` · `MagicLinkLanding` · `ConfirmEmailChangeLanding`(토큰은 `#token=` 우선 `?token=`, 열자마자 한 번만 호출 — StrictMode 안전) · `ForgotPasswordScreen` · `ResetPasswordScreen` · `SocialCallbackScreen`(이메일 충돌 안내) · `AccountStateNotice`(정지 · 차단) · `AccountSettings`(프로필 언어 · 시간대, 비밀번호, 이메일 변경 확인 대기, 로그인 수단 연결/해제와 마지막 수단 보호, 세션 하나씩 · 한꺼번에, 계정 삭제 = 다시 인증 + 글자 입력 확인 + 유예 안내) · `RequireRole` · 로그인 뒤 돌아가기(`postSignInTarget` — 같은 출처 경로만) · `createAuthRoutes`(한 번에 `/login` `/sign-up` `/verify-email` `/forgot-password` `/reset-password` `/magic-link` `/auth/callback` `/confirm-email-change` `/account` `/confirm-delete`; 가입 · 재설정 · 링크 로그인은 끄고 켠다, 서버 렌더 앱은 `useApis` · `guard`) · `createSocialLinkFlow`(로그인한 계정에 제공자 더하기 — `state` 는 탭의 `sessionStorage` 에 묶고 없거나 다르면 요청 전에 거절, 두 번 와도 한 번).
- **선택 내보내기 `@skeleton/auth/admin`**: `AdminAccounts` · `AdminAccountsTable`(검색 · 상태 필터 · 정지 사유 · 해제 · 삭제 유예 복구 · 역할) · `createAdminAccountsApi`.
- **스토리 · Patterns**: `Patterns/Auth/*` 5개(로그인 · 가입 · 메일 링크 도착 · 계정 설정 · 운영자 표) — 모든 스토리에 `play`, 다크 변형, a11y 통과.
- **앱**: `apps/sample`(가입 → 인증 → 로그인 → 설정 → 삭제 여정 · 랜딩 「시작하기」 → 가입 · 운영자 표 `/admin/accounts` · 인증 화면 `noindex` + robots.txt · 한국어 `koAuthLabels`, 영어는 기본), `apps/starter` · `apps/starter-ssr`(같은 라우트 한 벌 — 로그인 · 계정 화면을 자체 구현하던 `LoginPage` · `AccountPage` 를 대체). 켜는 방법 `VITE_AUTH_METHODS`(기본 `password,magic-link`) · `VITE_SOCIAL_<제공자>_CLIENT_ID` · `VITE_AUTH_REFRESH_DELIVERY`.
- **e2e**(`apps/sample/e2e/account.e2e.ts`): 진짜 백엔드 + 메일 캐처(mailpit, 준비 단계가 빈 포트로 띄워 `MAIL_SMTP_PORT` 로 알려 준다) — 가입(정책 힌트) → 인증 전 로그인 거절 → 메일 링크로 인증(한 번만) → 로그인 → 깨진 액세스 토큰이 갱신 한 번으로 이어짐(리프레시 토큰 회전) → 비밀번호 변경 → 다른 기기 세션 끊기 → 프로필 → 삭제 → 링크 로그인 → 운영자 표.
- **`new-project.sh --auth-methods a,b`**: 새 프로젝트의 로그인 방법 기본값을 `src/auth/authConfig.ts` 에 심는다. 카탈로그에 `account-lifecycle` · `session-refresh` · `magic-link-login` · `account-admin` 항목과 결정표 3행. `@skeleton/auth` 는 이제 `@skeleton/ui` 를 런타임 의존으로 갖는다(`needs`).
- 변경: 비밀번호 정책 응답은 컨트롤러의 `maxBytes`(계약 문서는 `maxLength`)를 둘 다 받는다. 이메일 변경 확인은 서버가 모든 세션을 닫으므로 이 기기도 로그아웃으로 다룬다. `AuthApi` 에 메서드가 늘었다(`refresh` · `logout` · `magicLinkRequest` · `magicLinkRedeem`) — 가짜 `AuthApi` 를 쓰는 테스트는 채운다. `AuthSession.logout()` 은 Promise 를 돌려준다.

### Added — LLM 이 읽는 기능 카탈로그: 「무슨 기능이 준비됐는지」를 보고 세팅을 시킨다 (2026-10-06)

- **`capabilities.json`(정본) · `docs/capabilities.schema.json`**: 패키지 15 · 앱 5 · 패턴 8 · 스크립트 4 = 32개 항목. 항목마다 `id` · `summary`(한 문장) · `kind` · `package`/`path` · `status`(stable · experimental · template-only) · `stampFlag`(`new-project.sh` 조각 · 자동으로 따라오는 패키지 · `--ssr`/`--with-sample` 로도 오는지 · 빼는 옵션) · `needs` · `backend`(짝 kotlin-skeleton 모듈 · 택일 묶음 · 선택 모듈 · 기본 경로, 프런트만이면 `null`) · `entryPoints` · `stories` · `patterns` · `docs` · `notFor` · 한국어/영어 `keywords`. 최상위에 「필요한 것 → 고를 것」 행(`decisions` 23)과 레시피 작업 예(`examples` 3), 두 레포의 `new-project.sh` 인터페이스(`newProject`).
- **생성물**: `docs/capabilities.md`(결정표 + 전체 목록 + 항목 상세) · `llms.txt`(짧은 색인). `scripts/build-capabilities.mjs` 가 만들고(`pnpm capabilities`) `--check`(`pnpm capabilities:check`, CI `build` 잡)가 어긋남을 잡는다. 명령 조각은 손으로 적지 않고 `stampFlag`/`backend` 에서 계산한다.
- **가드**(`tests/capabilities.test.ts` · `tests/capabilities.skeleton.test.ts`): 모든 `packages/*` · `apps/*` 에 항목이 있고(없으면 어떤 객체를 더하라고 출력하며 실패) 항목마다 폴더가 있다 · `package` 이름이 package.json 과 같다 · 나열한 export 가 패키지 `src/index.ts`(하위 경로 포함)에 있다 · 스토리 · 패턴 · 문서 · 파일 경로가 있다 · `needs` = package.json 의 런타임 `@skeleton/*` 의존 · `stampFlag` 가 `new-project.sh`(`stamp.mjs plan`)의 실제 동작과 같다(옵션 · 패키지 이름 · 닫힘 · `alsoVia`) · 한국어/영어 키워드가 둘 다 있다 · 생성물이 최신이다 · 스키마(작은 검사기). kotlin-skeleton 이 옆에 있으면 `backend` 모듈 이름이 그쪽 색인에 있는지도 본다.
- **`docs/new-project-recipe.md`**: 제품 한 문단 → 결정표 → 두 레포의 `new-project.sh` 명령 → 설정 → 실행(`scripts/dev.sh`) → 화면마다 복사할 Pattern → 검증 → 배포, 작업 예 3개(커뮤니티 · 유료 SaaS · SSR 콘텐츠 사이트). 예의 명령은 카탈로그에서 계산한 것과 같아야 하고(테스트), `test-new-project.sh` 가 적힌 그대로 찍어(`--quick`) 돌린다(`--full`).
- **카탈로그가 따라간다**: `new-project.sh` 가 고른 것만 남긴 `capabilities.json`(`mode: project` — 앱 항목은 새 이름 · 없어진 파일 경로는 걷고 · 빠진 것은 `omitted`)와 `docs/capabilities.md` · `llms.txt`, CLAUDE.md/README 의 「먼저 읽는다」 안내를 프로젝트에 쓴다. 생성 · 가드는 따라가고 스켈레톤 전용 가드 · 레시피는 지운다. `test-new-project.sh` 에 구역 11(카탈로그) · 12(레시피 예)와 `--full` 의 `capabilities:check` 단계 · 레시피 예 세 조합을 더했다.
- CLAUDE.md: 「만들기 전에 — 무엇이 이미 있는지부터」(`llms.txt` → `capabilities.json` 을 먼저 읽는다). 패키지 · 앱을 더하면 카탈로그 항목도 더한다.

### Added — 「도메인만 바꿔 켜면 서비스 구색이 나온다」를 위한 프런트 부품: `@skeleton/seo` · `@skeleton/marketing` · `@skeleton/ui` 13개 (2026-10-06)

백엔드 API 가 새로 필요 없는 조각만. 모든 부품은 스토리 + `play`(a11y 위반도 실패) · 카탈로그 한 줄 · SSR 서버 렌더 확인 · 라이트/다크를 갖췄고, 새 런타임 의존은 **0**.

- **번들 영향(측정, `vite build` gzip · 같은 머신 · 이전 HEAD bf7a108 대비)**: `apps/starter` JS 145.55 → 145.52 kB — **변화 없음**(안 쓰는 부품은 트리 셰이킹으로 빠지고 ui 가 time 에 의존해도 `DatePicker` 를 안 쓰면 들어오지 않는다). `apps/sample` JS 183.37 → 198.60 kB(+15.2) · CSS 6.03 → 8.00 kB(+2.0) · 영어 사전 3.27 → 4.80 kB(+1.5) — 랜딩 · 요금제 · 약관 템플릿 문서 8개 · 동의 배너 · SEO 가 들어온 값이다(`MarkdownView` 파서 · 문서 파일 포함).

- **`@skeleton/ui`(새 부품)**: `Skeleton` · `Avatar` · `Breadcrumbs` · `Alert` · `CopyButton` · `Tooltip`(WAI-ARIA) · `Stepper` · `ConfirmDialog`(문구를 정확히 쳐야 켜지는 확인 선택 · 처음 포커스는 취소) · `InfiniteList`(끝에 닿으면 자동 + **언제나** 키보드 「더 보기」 버튼 · 실패하면 멈추고 다시 시도 · 버튼이 사라질 때 포커스 보존) · `Combobox`(WAI-ARIA 자동완성, 정적 목록 거르기 또는 비동기 `loadOptions(query, signal)` — 디바운스 · 중복 요청 취소 · **늦게 온 옛 응답은 버린다** · 악센트 · 한글 NFC/NFD 무시) · `DatePicker`/`DateRangePicker` · `MarkdownView`.
  - `DatePicker` 는 **네이티브 `<input type="date">`** 위에 만들었다: 달력 팝업 · 키보드 · 모바일 선택기 · 지역화를 브라우저가 이미 접근성 있게 해 주고, 직접 만든 달력은 그 전부를 다시 만들어야 한다(번들 0). 보탠 것은 고른 날을 글로 읽어 주기(`@skeleton/time` 의 `formatDate` — 달력 날짜는 시간대로 옮기지 않는다)와 시간대에 맞는 「오늘」 버튼(`todayInZone`), `min`/`max`. 기간은 시작 ≤ 끝을 서로의 `min`/`max` 로 묶고 거꾸로 쳐 넣으면 끝칸에 오류.
  - `MarkdownView`(법적 문서용 **안전한 부분집합**): 제목 · 문단 · 목록(한 단계 중첩) · 강조 · 코드 · 링크 · 표 · 구분선만. **`dangerouslySetInnerHTML` 이 없다** — 날 HTML · 이미지는 보이는 글자로 남는다. 링크는 `http(s)` · `mailto` · `tel` · `/경로` · `#앵커` 만(`java\tscript:` 같은 우회 · `//host` · `data:` 는 글자만 남김), 바깥 링크는 새 탭 + `rel="noopener noreferrer"` + 보이지 않는 「새 탭」 안내. `{{키}}` 는 `facts` 에서 **글자로만** 채운다(값에 마크다운 · HTML 이 있어도 구조가 되지 않고, 주소 안의 `{{키}}` 는 채운 뒤 다시 검사) — 못 채운 키는 노란 표시로 남아 빈 문서가 공개되지 않는다. 2000개 무작위 적대 입력 속성 시험(씨앗 고정 · 라이브러리 없음)이 허용 태그 · 속성 · href 를 지킨다(검증기를 일부러 풀어 보면 이 시험이 실패한다).
  - `RowMenu` 는 일반 드롭다운으로도 쓴다 — `align`(start · end, 넘치면 반대쪽) 추가, 헤더 계정 메뉴(아바타 트리거 · 하나 고르기 묶음 · 위험 항목) 스토리. 별도 `DropdownMenu` 는 만들지 않았다(같은 일을 하는 두 번째 메뉴가 된다).
  - `@skeleton/ui` 가 `@skeleton/time` 에 의존한다(날짜 입력). `@skeleton/time` 에 `todayInZone(zone, now?)` 추가.
- **`@skeleton/seo`**(새 패키지, 의존 0): `buildHeadSpec`(제목 템플릿 · 설명 · canonical(절대 · 해시 제거) · `og:*` · `twitter:*` · hreflang · JSON-LD) 한 규칙을 서버는 `renderHeadHtml`(이스케이프된 글자), 브라우저는 `applyHead`/`useSeo`/`<Seo>`(`data-seo` 태그만 갈아 끼운다)로 쓴다. JSON-LD 직렬화는 `< > &` · U+2028/9 를 이스케이프해 값에 `</script>` 가 있어도 빠져나가지 못한다. `sitemapXml`(같은 호스트 · 중복 · 날짜 · 우선순위 · 5만 개 검사) · `robotsTxt`(줄을 늘리는 개행 값은 던진다 · `allowIndexing:false` 로 스테이징 전체 차단) · `@skeleton/seo/vite` 의 `seoFiles`(정적 빌드가 `sitemap.xml` · `robots.txt` 를 낸다 — 서버 번들 빌드에는 안 쓴다).
  - **`apps/starter-ssr`**: 머리를 `@skeleton/seo` 로(canonical · OG/Twitter · robots), 라우트 `handle` 에 `image` · `jsonLd`, `SITE_URL`(공개 주소 — 없으면 canonical · `og:url` 을 **빼고** 추측하지 않는다 · 빌드의 sitemap.xml 에도), 브라우저는 서버가 알려 준 공개 주소로 라우트 전환 때 같은 머리를 쓴다. `applyDocumentMeta` 는 `applyHead` 로 대체. **`--ssr` 로 찍으면 `seo` 가 따라온다**(SPA 스타터는 아니다).
- **`@skeleton/marketing`**(새 패키지, 의존 `ui` · `time`, 외부 의존 0): `Hero` · `FeatureGrid` · `Testimonial` · `CtaBand` · `SiteFooter` · `FaqAccordion`(네이티브 `<details>`) · `PricingTable`(요금제 **데이터** · 월/연 토글 + 절약 % · 강조 · 0원 · 맞춤 가격 · 통화 · 로케일 명시) · 동의(`createConsentStore` — `localStorage` · 구독 · `onChange` · 버전이 바뀌면 다시 묻기 · 필수 범주는 못 끈다 · 저장이 막혀도 동작 / `ConsentBanner` — 모두 거부 = 모두 허용과 같은 무게 · 서버에는 안 그린다 · **추적 코드 없음**) · `LegalDocumentPage`(판마다 마크다운 + 효력일 · 판 바꾸기 · 옛 판 안내 · 템플릿 표시) · `NotFoundPage` · `ServerErrorPage`(참조 번호) · `MaintenancePage`. Patterns 4개(`Patterns/Landing` · `Pricing` · `LegalDocument` · `NotFound`)는 패키지 옆 `src/patterns/` — 패키지와 함께 찍힌다.
  - **ui 가 아니라 별도 패키지인 이유**: `ui` 는 어느 앱에나 가는 낱개 부품이고 이것은 한 페이지의 **구역**과 그 구역의 저장소다 — 로그인 뒤 앱에는 필요 없다. 별도라서 `--packages marketing` 으로 고른 프로젝트에만 따라간다.
- **`apps/sample`**: 로그아웃 상태의 `/` 는 **랜딩**(로그인하면 대시보드, `HomeRoute`) · `/terms` · `/privacy` 는 **템플릿** 문서(ko · en 각 두 판, 파일에서 읽고 `?v=` 로 판 공유 · 맨 위 TEMPLATE 표시 · 사실은 `legal/facts.ts` — 모든 판이 TEMPLATE 를 말하고 안 채운 `{{키}}` 가 없는지 테스트가 지킨다) · 진짜 404 화면 · 푸터 · 동의 배너(분석 코드는 넣지 않았다) · 모든 라우트의 `handle.seo`(공개 3개는 노출, 로그인 · 로그인 뒤 · 404 는 `noindex, nofollow`) · 빌드가 `sitemap.xml` · `robots.txt`(`VITE_SITE_URL`). 화면 → Pattern 지도 · e2e 여정(랜딩 → 동의 → 약관 판 바꾸기 → 404 → 로그인)을 갱신했다.
- **`new-project.sh`**: `--packages seo,marketing` 가 `ui` · `time` 으로 닫혀 찍힌다(고르지 않으면 카탈로그에도 없다). `test-new-project.sh` 에 빠른 점검 구역(4c)과 `--full` 의 일곱 번째 조합(`seo,marketing` + `storybook:build` · `test:stories`)을 더했다.
- 바뀐 것(호환 주의): 샘플의 `/` 는 로그아웃 상태에서 로그인으로 리다이렉트하지 않고 랜딩을 그린다(e2e 의 `signIn` 은 랜딩의 「로그인」 링크로 들어간다). 샘플의 `notFound.home` 문구는 「대시보드로 가기」 → 「홈으로 가기」.

### Fixed — 빌드 · 테스트가 0% CPU 로 영원히 멈추던 rolldown 교착 (vite 8.0.9 → ^8.3.2) + 워치독 (2026-10-06)

- **측정**(macOS arm64 · Node 24.19 · 깨끗한 복사본, 시도마다 60초 감시): 같은 명령을 반복해 멈춘 비율을 쟀다.

  | 구성                                                                         | `pnpm build`         | 루트 `vitest run --pool forks` |
  | ---------------------------------------------------------------------------- | -------------------- | ------------------------------ |
  | vite 8.0.9 · rolldown 1.0.0-rc.16 · vitest 4.1.8 (이전)                      | **5/65 멈춤 (7.7%)** | **2/175 (1.1%)**               |
  | 같음 + `ROLLDOWN_WORKER_THREADS=1`                                           | 0/40                 | —                              |
  | **vite 8.3.2 · rolldown 1.2.12 · vitest 4.1.11 · plugin-react 6.1.2 (지금)** | **0/120**            | **0/450**                      |

  멈춘 프로세스의 `sample` 은 rolldown 워커 스레드 18개가 전부 `_pthread_cond_wait`, 메인 스레드는 `kevent` 에서 대기(CPU 0%) — `vite build --ssr` 를 시작하는 두 번째 번들 등에서 난다. 심볼이 없는 바이너리라 원인 줄까지는 못 찍었다: 네이티브 바인딩의 경합으로 `bundle.generate()` 가 영원히 끝나지 않는 증상이고, 같은 머신의 다른 레포(lindorm-io/monorepo #247 · #253)가 같은 버전에서 독립적으로 재현해(1%, 0/2400 으로 8.3.2 · 8.0.11 에서 사라짐) 일치한다. 환경변수 `ROLLDOWN_WORKER_THREADS=1` 도 효과가 있었지만(0/40) 모든 명령에 붙일 수 없어 버전을 올리는 쪽을 골랐다. Vite 7(rollup)로 내릴 필요는 없었다. 열린 upstream 이슈: rolldown/rolldown#10695(vite 8.x 대형 빌드 교착, 미해결).

- 올린 것: `vite ^8.3.2` · `@vitejs/plugin-react ^6.1.2` · `vitest ^4.1.11` · `@vitest/browser-playwright 4.1.11`(vitest 와 같은 버전이어야 한다). 루트 `package.json` 한 곳이 정본이라 `new-project.sh` 로 찍은 프로젝트와 CI 에 그대로 흐른다. 8.0.0–8.0.15 는 `npm audit` 에서 high 였다.
- **`scripts/with-watchdog.mjs`**(의존성 없음): `node scripts/with-watchdog.mjs [--wall 초] [--idle 초] [--retries n] -- <명령>` — 한 시도가 `--wall` 을 넘기거나 `--idle` 동안 출력도 CPU 도 없으면 프로세스 그룹째 죽이고 다시 돈다. 끊김만 재시도하고 스스로 실패한 명령은 그 종료 코드를 그대로 준다(재시도를 다 쓰고도 멈추면 124). 단위 테스트 `tests/withWatchdog.test.ts`(진짜 자식 프로세스: 멈춤 → 죽임 → 재시도 → 종료 코드, 진짜 실패는 한 번만, 바쁜 CPU · 계속 출력하는 프로세스는 안 끊음, 손자까지 죽임)
- `scripts/test-new-project.sh --full` 의 조합별 단계가 워치독을 거친다(단계당 15분 · 무활동 3분, 내려받기는 시간 한도만). `apps/sample` 의 `pnpm e2e` 는 워치독으로 감싸고, e2e 의 Vite 서버는 30초 안에 응답이 없으면 죽이고 새로 띄운다(최대 3번). README 「알려진 함정」 · CLAUDE.md 에 주의 추가

### Added — `@skeleton/i18n` · `@skeleton/ui` 설정/오류 부품 5개 + `LanguageMenu` · SSE 클라이언트 하드닝 (2026-10-06)

실사용 프로젝트 웹의 일반화할 수 있는 아이디어를 스켈레톤 규칙(토큰 · prop 문구 · 스토리 + play · SSR 안전)에 맞게 다시 만들었다 — 파일을 옮기지 않았고 프로젝트 이름 · 저장 키 · 문구는 없다.

- **`@skeleton/i18n`**(새 패키지, 외부 의존 `intl-messageformat` · `@formatjs/icu-messageformat-parser`): `createI18n({ catalogs, defaultLocale, storageKey })` — ICU 메시지(`t` · `tIn` · 요소가 낀 `tRich`), 언어 감지(저장한 선택 → `navigator.languages`(전체 태그 → 주 태그) → 기본)와 저장, 지연 사전(`en: () => import('./en')`, 도착한 뒤에 바뀜 · 늦게 부른 호출이 이김), 서버 렌더 안전(만들 때 브라우저 API 를 읽지 않는다, 첫 렌더는 기본 언어, `init()` 은 브라우저에서 명시적으로), 없는 키는 기본 언어 문구 → 키(+`onMissingKey`). `I18nProvider` · `useT()` · `detectLocale`. 테스트 도구 `@skeleton/i18n/testing` 의 `catalogProblems(catalogs, { defaultLocale })`(같은 키 · ICU 로 읽힘 · 인자 일치 · ICU 문법 옆 ASCII 아포스트로피 · 빈 문구)를 앱이 자기 테스트에서 부른다. 부품(`@skeleton/*`)은 i18n 을 모르고 라벨은 계속 prop — 앱이 번역해 넘기는 법은 `packages/i18n/README.md`. 스토리 `Packages/i18n`
- **`@skeleton/ui`**: `LanguageMenu`(i18n 라이브러리를 모르는 순수 부품이라 ui 에 둔다 — 자기 말로 쓴 선택지 · `lang` 속성), `RowMenu`(WAI-ARIA 메뉴 버튼: ↑↓ Home End · Esc · 바깥 클릭 · Tab 으로 벗어나기 · 포커스 돌려주기 · 자리가 모자라면 위로 · 화면 가장자리에서는 반대쪽 정렬로 열기), `SwitchRow`(줄 전체가 라벨인 설정 스위치 · `busy`), `SectionCard`(접이식 절) + `SectionIndex`(절 목차 · 포커스 이동 · 현재 절), `ErrorReference`(참조 번호 + 복사 · `role="status"`). 스토리 + `play` + 카탈로그 + SSR fixture. 설정 Pattern 이 목차 · `SwitchRow` · 접이식 기기 목록 + `RowMenu` · 저장 실패 시 참조 번호를 보인다
- **`showApiError`**: 참조 번호(traceId)를 **돌려준다** — 상태에 담아 `<ErrorReference reference=… />` 로 그리면 토스트가 사라진 뒤에도 남는다. 토스트의 traceId 는 클릭 전용 `div` 가 아니라 키보드로 닿는 복사 버튼이 되었다(`messages.copy` 추가)
- **`@skeleton/realtime` `createSseClient`**: 탭이 숨겨지면 끊고(`paused`) 보이면 곧바로 잇는다 · `idleTimeoutMs`(기본 꺼짐 — 서버 심장박동 주기보다 길게 줄 때만) · 401 · 403 · 404 는 `off` 로 영구 중지 · 429 · 503 은 `busyDelayMs`(30초) 뒤에, `Retry-After` 가 더 길면 그만큼(상한 `maxRetryAfterMs`) · `onOpen({ reconnect })`. `RealtimeStatus` 에 `paused` · `off` 가 더해졌다(SSE 만 낸다)
- **`apps/sample`**: 글자를 `src/strings.ts` 에서 `src/i18n/ko.ts` + `en.ts`(지연)로 옮겼다 — 헤더에 언어 메뉴, 언어를 바꾸면 그 자리에서 다시 그리고 `notes:ui-locale` 에 저장. 카탈로그 짝 맞춤 테스트. 불러오기 실패 카드에 참조 번호 + 복사. `scripts/new-project.sh --packages i18n` 이 되고(샘플이 쓰므로 `--with-sample` 은 자동), `test-new-project.sh` 조합 2 가 i18n 을 포함한다
- **바뀐 동작(호환 주의)**: 503 은 더는 빠른 재시도가 아니라 느린 재시도(`createSseClient`) · `showApiError` 토스트의 traceId 마크업이 바뀌었다(`traceId: <id>` 한 글자열 → 이름 · 번호 · 복사 버튼)

### Added — `@skeleton/board`(게시판: 글 · 대댓글 · 타입이 있는 반응) + 샘플의 「게시판」 + 반응 종류를 서버 설정으로 늘리는 구조

백엔드 `modules/board`(+ `board-jdbc`)의 HTTP 계약(`/api/v1/boards`)을 겨냥하는 12번째 패키지. 소유자의 방향: 좋아요/싫어요만이 아니라 「공감」 같은 반응을 코드 변경 없이 늘릴 수 있게 **반응 종류는 서버가 알려 주는 코드**이고 패키지는 종류를 열거하지 않는다.

- `@skeleton/board` — `createBoardApi(client, { basePath = '/boards' })`(모든 엔드포인트, 만들기에 `Idempotency-Key`) · TanStack Query 훅(`useBoardConfig` · `usePosts` · `usePost` · `useComments` · 글/댓글 쓰기 · `useReaction`) · 키는 `board` 한 뿌리 · **반응은 낙관적 갱신 + 실패하면 되돌림**(SINGLE · PER_TYPE 모두 서버와 같게 셈, 서버 집계가 오면 그것이 이긴다) · `nestThread`(서버가 평평하게 준 자손 → 트리) · 컴포넌트 `ReactionBar`(`labels` · `icons` 맵 — 새 종류는 맵 한 줄) · `PostList` · `PostDetail` · `PostEditor` · `CommentThread`(깊은 답글 접기 `collapseFromDepth`, 지운/숨긴 자리 표시 문구 prop, 운영자 숨김) · 서버와 이은 `BoardComments` · `PostReactionBar`. 글자는 전부 prop(기본 영어), 색은 의미 토큰, SSR 안전
- 스토리 7개(`play` + a11y) + 계약을 따르는 메모리 가짜 서버(`src/stories/fakeBoard.ts`, 자체 테스트) + 게시판 한 벌 조립 스토리(`BoardPage.stories.tsx`), 「공감」 스토리. `docs/ui-catalog.md` 에 줄 추가, `tests/support/ssrFixtures.ts` 에 컴포넌트 · 훅 줄 추가
- `@skeleton/api-client`: `ErrorCodes.BOARD_*`(10개 — 백엔드 `BoardErrorCode` 와 같다)
- `apps/sample`: 「게시판」 메뉴 · 화면 셋(`/board` 목록 · `/board/:id` 글 + 반응 + 댓글 · `/board/new` · `/board/:id/edit`) — 반응 라벨 맵 `{ LIKE: '좋아요', DISLIKE: '싫어요', EMPATHY: '공감' }`, 운영자(`config.canModerate`)의 고정 · 숨김. 브라우저 e2e `e2e/board.e2e.ts`(글 → 반응 바꾸기 → 댓글 → 대댓글 → 접힘 → 운영자 숨김)와 증거 스크립트 `e2e/walkthrough.board.shots.ts`
- `scripts/new-project.sh --packages board`(→ `ui` · `api-client` · `time` 으로 닫힘), `--with-sample` 은 board 도 가져온다. `test-new-project.sh --full` 에 `--packages board` 조합(`storybook:build` · `test:stories` 포함) 추가

### Added — 참조 앱 `apps/sample`(Notes) · `@skeleton/ui` 5부품 · Dashboard Pattern · 브라우저 e2e (2026-10-05)

"이 스켈레톤으로 이런 제품이 나온다"를 한 화면 흐름으로 보이는 작은 실제 앱. 로그인 → 대시보드(현황 · 최근 노트 · 안 읽은 알림) → 목록(검색 · 필터 · 쪽 · 빈/로딩/오류) → 상세(탭 · 삭제 확인) → 만들기/수정(백엔드 400 을 칸별로) → 첨부 업로드(진행률) → 알림 종 + 실시간 → 설정(테마 · 계정) → 로그아웃. 백엔드 짝은 kotlin-skeleton `apps/sample`(`/api/v1/notes`).

- `apps/sample` — Patterns 를 조립한 화면(화면 → Pattern 지도와 조립 메모는 `apps/sample/README.md`), 글자는 `src/strings.ts` 한 곳, 서버 상태는 TanStack Query(`notes/queries.ts`), HTTP 는 `notes/notesApi.ts` 한 곳, 목록 조건은 주소 검색 인자(`listParams.ts`), 만들기는 요청 내용마다 `Idempotency-Key`(같은 내용 재전송은 같은 키, 고쳐 보내면 새 키 — 서버는 같은 키 다른 본문에 409). 단위 테스트(API 모양 · 쿼리 키 · 폼 오류 매핑 · 업로드 문구 · 주소 인자 · 라우트 가드)
- 브라우저 e2e `pnpm e2e:sample`(Playwright + vitest, 새 의존 없음) — `e2e/globalSetup.ts` 가 kotlin-skeleton `scripts/sample-e2e-backend.sh` 로 DB · 로컬 S3 · 백엔드를 빈 포트에 올리고 Vite 를 띄운 뒤 끝나면 모두 내린다. CI `sample-e2e` 잡(타임아웃 30분). `E2E_WALKTHROUGH=1 pnpm --filter sample walkthrough` 는 여정 스크린샷 · 녹화
- `@skeleton/ui` 새 부품: `PageHeader` · `Badge` · `Progress` · `FilePicker`(날 `<input type=file>` 이 금지라) · `Stat` — 스토리 + `play` + SSR fixture. `AppShell` 이 현재 링크(`aria-current="page"`)를 칠하고 좁은 화면(≤640px)에서 메뉴가 둘째 줄로 내려간다(컨테이너 쿼리, props 불변). `Button` 라벨이 줄바꿈하지 않는다. `Dialog` 의 머리 · 바닥은 `<header>` · `<footer>` 가 아니라 `<div>`(대화상자 안에서는 최상위가 아닌 banner · contentinfo 랜드마크가 되어 axe 가 지적했다)
- 새 Pattern `Patterns/Dashboard page`(숫자 4칸 + 최근 항목 표 + 알림 카드 · 로딩 · 오류 · 첫 사용). 목록 · 상세 · 폼 · 설정 Pattern 이 `PageHeader` 로 시작한다
- `@skeleton/api-client`: `client.noContent(path, request)` — 204(백엔드 `Response.noContent()`: 삭제 · 명령 완료)는 본문이 없어 `basic` 이 검증에 실패했다. `@skeleton/theme`: `ThemedToaster({ position })`(기본 `top-right` 그대로, 헤더 액션을 덮지 않게 `bottom-right`)
- `scripts/new-project.sh`: 샘플은 **기본으로 넣지 않는다**, `--with-sample` 이면 남긴다(이름 `sample` 예약). 루트 스크립트 `dev:sample` · `e2e:sample`, CLAUDE.md 「새 기능의 정본 예시」

### Changed — 백엔드 모듈이 받은편지함 · 업로드 HTTP 를 연다: 기본 경로가 생겼다 · 풀스택 한 줄 실행 (2026-10-05)

새 프로젝트 드릴(스켈레톤 두 개로 찍어 브라우저에서 알림 · 업로드 · 잡 · 시간 · 인증을 눌러 봄)에서 앱이 직접 써야 했던 컨트롤러(받은편지함 142줄 · presign 70줄)를 kotlin-skeleton 모듈로 옮겼고, 패키지는 그 경로를 기본으로 한다.

- `@skeleton/storage`: `storageEndpoints(basePath = '/storage')`(모듈의 `/api/v1/storage/*` 전부) · `createStorageApi(client)` 의 `endpoints` 기본값이 그것 — 한 줄로 presign · validate · download · multipart 가 모두 생긴다. 새 `download` 엔드포인트 → `api.presignDownload(key)` · `publicUrlFromDownload(api)`(비공개 버킷에 올린 파일을 짧은 수명 GET 주소로 연다). 기존 `endpoints` 를 직접 주는 호출은 그대로 동작한다
- `@skeleton/notifications`: 기본 `basePath`(`/notifications`)는 그대로이고, 이제 그 경로를 워크벤치 데모가 아니라 백엔드 `modules/notification` 이 연다(README · 주석)
- `@skeleton/api-client`: `ErrorCodes` 에 `STORAGE_FILE_REJECTED`(`data.errors` 에 사유) · `STORAGE_OBJECT_NOT_FOUND` · `STORAGE_UNAUTHENTICATED`
- `scripts/new-project.sh`: 레포 안에서 `../내-프로젝트` 처럼 상대 경로로 부르면 "target must be outside the skeleton repo" 로 거부되던 것을 고쳤다(경로를 정리한 뒤 비교)
- 앱(`starter` · `workbench`): Vite proxy 목적지를 `API_PROXY_TARGET` 으로 바꿀 수 있다(기본 `http://localhost:8080`)
- README 「백엔드와 나란히」: 작업 폴더에 `api` · `web` 으로 두고 백엔드 `scripts/dev.sh` 로 DB · 로컬 S3 · 백엔드 · 이 프론트를 한 번에 띄운다. `new-project.sh` 의 안내도 같다

### Added — Storybook: 스토리가 부품의 정본(보이는 모습 · 정본 사용법 · 실행되는 테스트)

- `apps/storybook`(Storybook 10 · `@storybook/react-vite` · Vite 8 에서 그대로 동작) — 설정 `.storybook/`(토큰 · `base.css` 로드, 도구 모음의 라이트/다크 스위치 = `<html data-theme>`, autodocs, a11y 위반이 실패인 `a11y: { test: 'error' }`), **Patterns** 6개(목록 · 폼 · 상세 · 로그인 · 403 · 설정 — `@skeleton/ui` 만으로 짠 복사용 한 파일 화면 틀, 도우미 파일 없음, 다크 변형 포함), 토큰 문서(`tokens.json` 에서 읽은 색 · 간격 · 모서리 · 글자 크기 · 그림자, 라이트 · 다크 나란히 — 쇼케이스의 토큰 페이지를 옮김)
- 스토리는 부품 옆(`packages/*/src/**/*.stories.tsx`, CSF3 · `satisfies Meta`): `@skeleton/ui` 의 모든 export(상태별 + `play` — 클릭 · 키보드 · 포커스 링 · 라벨/오류 연결 · 탭 화살표 · 다이얼로그 Esc 와 포커스 복귀 · 쪽 이동 끝), `theme` · `notifications` · `captcha-turnstile` · `auth`(`RequireAuth`) · `storage`(`useUpload`) · `time`. 가짜(받은편지함 · Turnstile · 인증 · 업로드 전송)는 각 패키지의 `src/stories/`(쇼케이스의 `fakes/` 를 옮김)
- 루트 스크립트 `storybook` · `storybook:build` · `test:stories`(진짜 브라우저 headless — Vitest 애드온 + Playwright chromium). `pnpm test` 는 그대로 빠른 단위 테스트. CI 에 `stories` 잡(브라우저 캐시 · 타임아웃)
- ESLint(`apps/**`): 날 `<button>` · `<input>` · `<select>` · `<textarea>` · `<dialog>` 와 인라인 style 의 색 · 간격 · 모서리 · 글자 크기 날값을 막고, 메시지가 대신 쓸 `@skeleton/ui` 부품을 말한다. `packages/ui` 와 다른 패키지는 제외, `apps/workbench` 는 명시적 예외(`UI_ONLY_EXEMPT`)
- 루트 테스트 `tests/stories.test.ts`(모든 `@skeleton/ui` export 에 스토리 + `play` · 모든 스토리가 CSF3 · 모든 Patterns 가 CLAUDE.md 안내에 적힘 + `@skeleton/ui` 만 import · `docs/ui-catalog.md` 일치) · `tests/eslint.uiOnly.test.ts`. 의존 규칙: 스토리(`*.stories.tsx` · `src/stories/`)는 테스트 쪽 파일로 세어 devDependencies · 루트 Storybook 도구로 충분
- `docs/ui-catalog.md`(부품 → 스토리 → 언제 쓰는가) · CLAUDE.md 의 「UI 를 만들기 전에」(스토리 먼저 · Patterns 에서 시작 · 날 요소/값 금지 · 부품을 바꾸면 스토리 + play)
- `scripts/new-project.sh`: 스토리집 · 남는 패키지의 스토리 · Patterns · 카탈로그 · 에이전트 안내 · CI 잡이 **기본으로 따라온다**, `--without-storybook` 이면 깨끗이 뗀다. `test-new-project.sh --full` 의 조합 2 가 `storybook:build` · `test:stories` 를 돈다

### Changed

- **`apps/showcase` 를 없앴다** — 부품 상태는 스토리로, 토큰 페이지는 `apps/storybook` 으로, 가짜는 각 패키지의 `src/stories/` 로 옮겼다(시간 포맷 표는 `time` 스토리로). api-client · payment · realtime 데모(컴포넌트가 없는 패키지)는 옮기지 않았다 — 각 패키지 README 가 있다. `pnpm dev:showcase` · `new-project.sh --with-showcase` 는 없어졌다(`--with-showcase` 는 안내와 함께 exit 2)
- `auth` · `captcha-turnstile` · `storage` · `theme` · `time` 이 스토리에서 `@skeleton/ui` 를 쓰므로 devDependency 로 선언하고(`auth` · `captcha-turnstile` · `storage` · `time` 은 tsconfig `types: ["vite/client"]` — ui 의 CSS Modules 타입), 루트 devDependencies 에 Storybook · `@vitest/browser-playwright`(vitest 와 같은 버전) · `playwright`
- 이름 `storybook` · `storybook-app` 은 앱 이름으로 예약

### Added — 서버 렌더 스타터 · 쇼케이스 · SSR 안전

- `apps/starter-ssr` — 서버가 첫 응답을 그리고 브라우저가 이어받는 스타터(plain Vite SSR: `server/` Node 서버 · `src/entry-server.tsx` · `src/entry-client.tsx`, 새 런타임 의존 없음). 홈(`GET /hello` 를 서버가 시간 제한 안에 가져와 TanStack Query `dehydrate`/`hydrate` 로 넘김 — 백엔드가 죽으면 데이터 없이 200) · 로그인 · 보호 `/account`(토큰은 브라우저에만 — 서버는 중립 자리 표시, `createDeferredTokens`) · 404(실제 상태 코드), 라우트별 `<title>` · 설명(`handle`), 테마 스크립트가 `<head>` 맨 앞. `pnpm --filter starter-ssr dev|build|start`, Dockerfile(런타임에 node_modules 없음). 테스트: 서버 렌더 · 하이드레이션 마크업 일치 · 핸들러 · 빌드한 서버를 띄우는 통합 테스트
- `apps/showcase` — (이후 Storybook 으로 대체되어 없어졌다 — 위 Unreleased 참고)
- `scripts/new-project.sh --ssr`(`apps/starter-ssr` 를 앱으로) · `--with-showcase`(`apps/showcase` 유지). `scripts/test-new-project.sh --full` 에 `--ssr --with-showcase` 조합 추가
- 루트 테스트 `tests/ssr.safety.test.ts` — 모든 패키지 entry 가 브라우저 전역 없는 Node 에서 import 되고(import 시점에 아무것도 건드리지 않음), export 한 모든 컴포넌트 · 훅이 서버에서 경고 없이 그려진다(목록은 `exports` 에서 만들어 새 export 를 잊을 수 없다)
- `@skeleton/theme`: `initTheme()` · `getServerTheme()`
- `@skeleton/tokens`: 테마 속성이 `<html>` 만이 아니라 아무 요소에서나 동작(`:root, [data-theme='light']` · `[data-theme='dark']`) — 라이트 · 다크를 나란히 보일 수 있다

### Changed (SSR 안전)

- **`@skeleton/theme` 는 import 시점에 저장소를 읽거나 `<html>` 을 건드리지 않는다.** 앱 진입점이 `initTheme()` 을 불러야 한다(`apps/starter` · `apps/workbench` 는 이미 부른다; 루트 테스트가 확인). `useTheme` 의 서버 스냅샷은 항상 `system`(하이드레이션 일치)
- 루트 devDependencies 에 `react` `react-dom` `react-router-dom` `@tanstack/react-query`(SSR 안전 테스트용)
- `tokens.css` 의 `html[data-theme='dark']` 셀렉터가 `[data-theme='dark']` 로 — `pnpm tokens` 로 다시 생성

### Added — 프론트 조각 보강 · 프로젝트 찍기

- **새 패키지 4개** (각자 `package.json` · 테스트 · README, 서로는 이름으로만):
  - `@skeleton/notifications` — 받은편지함 클라이언트(`GET /notifications` 페이지 · `PATCH …/{eventId}/read` · `PATCH …/read-all`, 경로는 `basePath`) · TanStack Query 훅 · 안 읽은 수(= `unreadOnly&size=1` 의 `totalElements`) · `useNotificationIngest` 로 `@skeleton/realtime` 이벤트를 캐시에 반영(중복 id 한 번만) · `NotificationBell`/`NotificationList`
  - `@skeleton/storage` — 프리사인 업로드: 클라이언트 검증(백엔드 `StorageFileValidator` 와 같은 규칙 · 코드) → presign → XHR 직접 PUT(진행률 · 취소) → 키(+ 공개 주소), 큰 파일 멀티파트(조각 presign · 동시성 · ETag · 실패/취소 시 abort) · `useUpload`. 백엔드 모듈이 HTTP 를 열지 않아 경로는 `endpoints` 로 받는다(기본 경로 없음)
  - `@skeleton/payment` — `PaymentContracts` 타입 · `createPaymentApi`(준 경로만) · `confirmRequestFromTossRedirect` · `isPaymentError`. 모듈 계약이 얇아 결제 흐름은 만들지 않았다(README 에 한계)
  - `@skeleton/captcha-turnstile` — `loadTurnstile`(한 번만 · 재시도) · `<Turnstile>` · `useTurnstileToken` · `attachTurnstileToken`(`cf-turnstile-response`)
- `@skeleton/auth`: 소셜 로그인 도우미 — `buildAuthorizeUrl`(google · kakao · naver 프리셋) · `createSocialLoginFlow`(state 보관 · 검증 · 한 번만 → `socialLogin(provider, code, redirectUri)`) · `parseSocialCallback` · `useSocialLoginCallback`
- `@skeleton/ui`: `Textarea` `Checkbox` `Switch` `Tabs`(WAI-ARIA · roving tabindex · 화살표/Home/End) `Table` `Pagination`(0 기반 `PaginationMeta`) `EmptyState` · `toastPromise`(로딩 → 성공/실패가 한 토스트에서)
- `@skeleton/tokens`: 간격(`--space-xs…3xl`) · 모서리(`--radius-sm…full`) · 글자 크기/줄 높이(`--font-size-caption…title` · `--line-height-*`) 토큰(원시 → 의미) + 테스트 도구 `findRawLayout`
- `scripts/new-project.sh <target-dir> <name> [--packages a,b,c] [--with-workbench] [--scope @acme]` — 복사 → 필요한 패키지만(스타터가 쓰는 것 + `--packages` 의 의존 닫힘) → `apps/starter` 를 `apps/<name>` 으로 → 루트 `package.json` · eslint · 문서 → (선택) 스코프 바꾸기. `scripts/test-new-project.sh --quick`(`pnpm test` 가 부름) · `--full`(세 조합을 찍어 install · lint · typecheck · test · build — `.github/workflows/new-project.yml`)
- `apps/workbench`: `/packages` 예제 화면(`src/modules/demos`) · `apps/starter` 404 페이지는 `EmptyState`
- 루트 테스트: 간격 · 모서리 · 글자 크기 날값 금지(`tests/usage.test.ts`), 이 레포의 앱 · 패키지 목록은 `tests/skeleton.repo.test.ts` 로 분리(찍을 때 지워진다) — 일반 규칙(`workspace` · `usage` · `contrast`)은 이름을 하드코딩하지 않는다

### Changed

- `@skeleton/ui` · `theme` · starter 의 CSS 는 간격 · 모서리 · 글자 크기에 토큰만 쓴다. 4px 격자에 없던 6 · 10 · 14px 은 가까운 단계로 맞췄다(안쪽 여백이 최대 2px 달라짐), 제목 `line-height` 1.15 · 1.2 · 1.25 → 1.2(`tight`), `code` · `pre` 1.35 · 1.45 → 1.35(`snug`). 예외: `apps/workbench` CSS(토큰으로 옮기려면 540줄 — `tests/support/layoutExempt.ts` 가 명시한다)
- 루트 `pnpm test` 가 `scripts/test-new-project.sh --quick` 도 돈다

### Migration — 단일 Vite 앱 → pnpm 워크스페이스 (앱 2 + 패키지 7)

기존 프로젝트(이 스켈레톤에서 시작한 레포)가 이 변경을 가져올 때의 옮김표. 백엔드 `modules/` 처럼 프로젝트가 필요한 패키지만 한 줄(`"@skeleton/<이름>": "workspace:*"`)로 골라 쓴다.

| 예전 위치                                                                           | 지금 위치                                                                                                                                                                            |
| ----------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 앱 전체(`src/` · `index.html` · `vite.config.ts` · `public/`)                       | `apps/workbench/`(데모 그대로) · `apps/starter/`(복사해 가는 출발점)                                                                                                                 |
| `src/api/{types,errorCodes,traceContext}.ts` · `src/modules/http/*`                 | `@skeleton/api-client` — `createSkeletonHttpClient({ baseURL })` → `createApiClient({ baseUrl })`                                                                                    |
| `src/api/client.ts`(`api` · `apiList` … 전역 함수 + `import.meta.env`)              | 앱의 `src/api/` (패키지는 `import.meta.env` 도 싱글턴도 없다). 환경변수는 `apiConfigFromEnv(import.meta.env)`                                                                        |
| `accessToken` · `devLogin` · `breakGlass` 요청 옵션                                 | `headers` + `@skeleton/auth` 의 `requestAuthHeaders(...)` / `getAuthHeaders` · `skipAuth`. (워크벤치는 요청 옵션 그대로 받는 얇은 어댑터를 `apps/workbench/src/api/client.ts` 에 둠) |
| `src/modules/auth/authSession.ts`                                                   | `@skeleton/auth`(`parseDevIdentity` · `applyAuthHeaders` · `decodeTokenPrincipal` 그대로)                                                                                            |
| `src/modules/notifications/*` + HomePage 안의 SSE/STOMP 코드                        | `@skeleton/realtime`                                                                                                                                                                 |
| `src/lib/time/*`                                                                    | `@skeleton/time`                                                                                                                                                                     |
| `src/lib/theme.ts` · `ThemeToggle` · `ThemedToaster` · `index.html` 인라인 스크립트 | `@skeleton/theme`(스크립트는 `@skeleton/theme/vite` 의 `themePrePaint()` 플러그인이 `<head>` 에 넣는다)                                                                              |
| `design/tokens/*` · `src/styles/tokens.css`                                         | `packages/tokens/{tokens.json,build.mjs,tokens.css}` — `pnpm tokens` · `pnpm tokens:check` 는 루트에서 그대로                                                                        |
| `src/index.css`                                                                     | `@skeleton/ui/base.css`(리셋 + 요소 타이포) + `apps/workbench/src/workbench.css`(워크벤치 전용)                                                                                      |
| `src/components/ErrorBoundary.tsx` · `src/lib/showApiError.tsx`                     | `@skeleton/ui` — 문구는 prop(기본 영어). 워크벤치는 한국어 문구를 넘긴다                                                                                                             |
| `src/styles/{contrast,usage}.test.ts` · `src/test/*`                                | 루트 `tests/` (두 앱 + 모든 패키지를 훑음) · 도구는 `@skeleton/tokens`                                                                                                               |
| `.env` · `.env.example`                                                             | 각 앱 폴더(`apps/*/.env`) — Vite 가 앱 폴더에서 읽는다                                                                                                                               |

- 루트 명령은 그대로: `pnpm lint` · `tokens:check` · `typecheck` · `test` · `format:check` · `build`(이제 워크스페이스 전체). 새로: `pnpm dev`(= starter) · `pnpm dev:workbench`.
- CI 의 Node 를 24 로(`vite.config.ts` 가 `@skeleton/theme/vite` 의 `.ts` 를 Node 로 직접 읽는다 — 22.18+ 도 가능).

### Added

- `pnpm-workspace.yaml`(`apps/*` · `packages/*`) · `tsconfig.base.json` · 단일 `eslint.config.js`(경계 규칙: `@skeleton/*/src/**` 딥 임포트 금지, 패키지/앱이 앱 코드 import 금지)
- 패키지 7개(`@skeleton/api-client` `auth` `realtime` `time` `theme` `tokens` `ui`) — 각자 `package.json`(`exports` = `src/index.ts`, 소스 수준 해석, 빌드 단계 없음) · 옆 테스트 · `README.md`
- `@skeleton/api-client`: `createApiClient(config)`(baseUrl · timeoutMs · retry · `getAuthHeaders` · `getTimeZone` · `onResponseDate`(서버 시각 연결점) · `onError` · `debug`), `apiConfigFromEnv`, 요청 옵션 `skipAuth`
- `@skeleton/auth`: 토큰 저장소(메모리 + 주입하는 storage) · `createAuthApi`(`login` · `me` · `socialLogin(provider, authorizationCode, redirectUri)` — 백엔드 `/auth/login` · `/auth/me` · `/auth/social/{provider}/login`) · `createAuthSession` · `AuthProvider`/`useAuth` · `<RequireAuth>` · dev-login/break-glass 헤더 helper · `createAuthHeadersProvider` · `createUnauthorizedHandler`(401 연결점)
- `@skeleton/realtime`: `createSseClient`(fetch streaming) · `createStompNotificationClient`(WebSocket + STOMP 프레임, 재연결 정책) · `useSseClient` · `useNotificationSocket`
- `@skeleton/ui`: `Button` `Input` `Field` `Select` `Card` `Dialog` `Spinner` `AppShell`(CSS Modules, 의미 토큰만, 문구는 prop)
- `@skeleton/tokens`: 출력 경로가 옵션(`build({ root, source, cssOut, docOut })` · `--source` `--css` `--doc`), 문서 표 생성은 `docOut` 을 줄 때만
- `apps/starter`: 라우터(홈 · 로그인 · `RequireAuth` 아래 `/account` · 404) · `AppShell` + `ThemeToggle` · `VITE_*` 환경변수 배선 · `QueryClient` + 에러 토스트 · `GET /hello` 예시 훅
- 루트 `tests/`: 선언한 `@skeleton/*` 의존 = 소스 import(= 패키지를 지울 수 있다) · `starter` 가 워크벤치에 의존하지 않음 · 외부 import 선언 · 패키지의 `import.meta.env` 금지 · ESLint 경계 규칙 · 토큰 사용 검사가 두 앱 + 모든 패키지를 덮음
- 모든 앱 · 패키지에 `typecheck` 스크립트(루트 `pnpm typecheck` 가 전부 돈다)

### Changed

- 워크벤치의 SSE/WebSocket 연결을 `@skeleton/realtime` 훅으로 교체(UI · 호출 엔드포인트 동일). 화면 로그 변환은 `apps/workbench/src/modules/workbench/realtimeExchanges.ts` 로 분리(테스트 추가)
- 패키지 tsconfig 는 `types: []` — 패키지에서 `import.meta.env` 를 쓰면 타입 에러

### Fixed

- SSE · WebSocket 시작 버튼이 클릭 이벤트를 `attempt` 인자로 받던 문제: 수동 시작 때 이벤트 목록이 비워지지 않고, 첫 재연결 지연이 `NaN`(즉시)이던 것을 설계대로(목록 비움 · 1s 지수 백오프)로. 상태는 바뀔 때만 보고
- `createQueryClient`(starter): 캐시 `onError` 가 넘기는 추가 인자(query · mutation …)가 토스트 핸들러로 새지 않게 에러만 전달

> 아래 `Changed` · `Added` · `Fixed` 는 워크스페이스 전환 이전부터 쌓여 있던 Unreleased 항목이다.

### Changed

- `ApiError` 타입을 백엔드 `ApiError` 와 1:1 로 맞춤: `type` 제거, `code` 추가, `data` 추가, `detail`/`traceId`/`spanId`/`errors`/`FieldError.message` 는 `?: T | null`. `AuthPrincipal.username`/`email` 도 백엔드처럼 nullable(`decodeTokenPrincipal` 는 빠진 claim 을 `'-'` 대신 `null` 로 돌려줌)
- 응답을 못 해석한 4xx/5xx 는 `CLIENT.HTTP_ERROR`, 네트워크 실패는 `CLIENT.NETWORK_ERROR` 코드로 `ApiRequestError` 가 됨. body 에 `code` 가 없으면 ApiError 로 보지 않고 `CLIENT.HTTP_ERROR` 로 처리
- `pnpm typecheck` 가 `tsc -b --noEmit` 으로 app + node 설정을 실제로 검사(전엔 `files: []` 라 아무것도 검사하지 않음). CI 가 lint · tokens:check · typecheck · test · format:check · build 를 실행
- `newIdempotencyKey()` 를 `modules/workbench/workbenchUtils` 에서 `modules/http/idempotencyKey` 로 이동(워크벤치 import 는 re-export 로 유지)
- `package.json` version 을 CHANGELOG/태그에 맞춰 1.1.0 으로

### Added

- `src/api/errorCodes.ts`: 백엔드 Kotlin 에 정의된 에러 코드 상수 `ErrorCodes`(Platform · Auth · AuthSocial · Payment), 클라이언트 합성 코드 `ClientErrorCodes`, 분기 헬퍼 `isErrorCode(error, code | codes[])`
- HTTP 클라이언트 4xx/5xx · 전송 실패 경로 테스트, `isErrorCode` · `newIdempotencyKey` · nullable principal 테스트

### Fixed

- `pnpm format:check` 실패 4개 파일 포맷(동작 변경 없음)
- CLAUDE.md(`client.ts` 는 axios · `hooks/` 없음 · `modules/` 누락) 와 README 템플릿 명령(`turong92/react-skeleton`) 을 실제와 맞춤

### Added

- 디자인 토큰 메커니즘 + 라이트/다크 테마: `design/tokens/tokens.json`(W3C Design Tokens 형식, `$extensions.skeleton`) → `design/tokens/build.mjs`(의존성 없음) → `src/styles/tokens.css` + `docs/design-tokens.md` 표 구역. 층은 원시 `--p-*` → 의미(`--bg`, `--text`, …) 둘. `pnpm tokens`(쓰기) · `pnpm tokens:check`(비교, 어긋나면 1, CI 에 추가). 테마는 `<html data-theme="light|dark">`, 없거나 `system` 이면 `prefers-color-scheme` 을 CSS 만으로 따름(`color-scheme` 포함)
- `src/lib/theme.ts`(`getTheme`/`setTheme`/`useTheme`, localStorage 저장 · 막혀도 동작) + 헤더 `ThemeToggle`(system → light → dark) + `index.html` 인라인 스크립트(첫 칠 전 적용) + sonner 토스트 테마 연동
- 테스트: 생성물 일치 · 날 색 금지(CSS · 인라인 style) · `--p-*` 직접 사용 금지 · `var()` 정의 확인 · 두 테마 WCAG AA 글자/바탕 짝 · 생성기 CLI(`--check` 어긋남 1, 모르는 인자 2)
- `docs/design-tokens.md`(층 · 이름 · 토큰/테마/부품 층 추가법), `design/README.md`

### Changed

- `src/index.css` 의 `:root` 색 · 그림자 · 서체 변수 18개를 `tokens.json` 으로 옮김(이름 그대로, 라이트 화면 변화 없음). `index.css` · `ErrorBoundary` 의 날 색(`#fff`, `#17201c`, `#fbfcfb`, `rgba(...)` 등)을 토큰으로 교체(`--inverse`/`--on-inverse`, `--surface-alt`, `--surface-sunken`, `--header-bg`, `--teal-wash`, `--red-border` 신설)
- `--amber` `#a86612` → `#975c0f`: 옛 값은 `--amber-soft` · `--code-bg` 위에서 AA 4.5:1 미달(4.08 · 3.84)이라 한 단계 어둡게
- `.prettierignore` 에 생성물(`src/styles/tokens.css`, `docs/design-tokens.md`) 추가

- `src/lib/time`: 글로벌 시간 처리 (백엔드 `modules:time` 짝) — `formatInstant`/`formatDate`(변환 없음)/`formatDual`(이벤트+내 시간대, `GMT+9` 표기)/`formatRelative`/`toZonedMoment`(DST 틈·중복 정책 백엔드와 동일)/`zoneLabel`, `createServerClock`(응답 `Date` 헤더로 서버 시각 보정), `defaultZoneOf`/`zonesOf`(국가→시간대, 생성 파일). `Intl` 만 사용. 테스트 9개
- API 클라이언트가 요청마다 `X-Time-Zone`(기기 시간대) 헤더를 붙이고 응답 `Date` 헤더로 `serverClock` 을 보정
- `ErrorBoundary`: 렌더링 에러를 fallback UI로 격리
- `VITE_API_BASE_URL` support in the shared API client for direct backend/CORS verification.
- Standard REST response DTO helpers: `apiValue`, `apiList`, `apiPage`, and `apiEnvelope`.
- `sonner` 기반 전역 API 에러 토스트: `ApiRequestError`의 `traceId`를 표시하고 클릭 복사 지원
- W3C `traceparent` 생성/전파: `traceId`는 전체 플로우, `spanId`는 개별 요청 단계로 사용
- 콘솔/토스트에 `traceId`, `spanId`, `traceparent` 디버깅 정보 출력

## [1.1.0] - 2026-04-20

### Added

- **React Router v7** 도입: `src/routes/` 에 페이지, `src/layouts/RootLayout.tsx` 에 공통 레이아웃
- **TanStack Query DevTools** (dev 모드에서만 로드)
- **api/client.ts 강화**: 요청마다 UUID 기반 `X-Request-Id` 헤더 자동 부착, 에러 응답의 `ApiError` 파싱, 개발 모드 콘솔 그룹 로그 (traceId 포함)
- **api/types.ts**: `ApiError`, `ApiRequestError` — 백엔드 `ApiError`와 1:1 매칭
- **디렉토리 구조**: `src/api/`, `src/routes/`, `src/layouts/`, `src/components/`, `src/hooks/`, `src/lib/` 경계 CLAUDE.md에 명시

### Changed

- `src/App.tsx` 제거 → 라우트 기반 구조로 전환 (`HomePage`, `NotFoundPage`)
- `main.tsx` 가 `QueryClientProvider` + `RouterProvider` + `ReactQueryDevtools` 조합으로 재구성

## [1.0.0] - 2026-04-20

### Added

- Vite + React 19 + TypeScript (strict) 기본 구성
- TanStack Query 5 프로바이더 세팅 (`src/main.tsx`)
- 공통 fetch 래퍼 `src/api/client.ts` (baseURL `/api/v1`)
- Vite dev proxy → `http://localhost:8080/api/v1`
- ESLint + Prettier 설정
- GitHub Actions CI 워크플로 (lint + typecheck + build)
