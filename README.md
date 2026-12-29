# react-skeleton

React + TypeScript + Vite 프론트엔드 스켈레톤 — **pnpm 워크스페이스**. Kotlin modular skeleton 백엔드(`modules/`)와 같은 방식으로, 프로젝트가 필요한 조각만 한 줄씩 골라 쓴다.

## 기능 한눈에

상태 표기 — **기본**: 스타터가 이미 쓴다 · **선택**: `--packages` 로 폴더를 가져온다 · **서버가 켠 앱만**: 짝 백엔드 스위치가 꺼져 있으면 경로가 없으니 쓰지 않으면 아무것도 바뀌지 않는다 · **제한**: 아래에 적은 한계가 있다.
정본 목록은 [`docs/capabilities.md`](docs/capabilities.md)(`capabilities.json` 에서 생성), 패키지마다의 API 는 `packages/<이름>/README.md`, 바뀐 이력은 [`CHANGELOG.md`](CHANGELOG.md) 의 `[Unreleased]`. 짝 백엔드는 [kotlin-skeleton](https://github.com/turong92/kotlin-skeleton) 이고 계약은 그쪽 `docs/*-http-contract.md` 가 정본이다.

| 영역                         | 들어 있는 것                                                                                                                                                                                                                                                                                                                                                 | 상태                                                                                                                                                                                                                                  | 자세히                                                                                        |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| **인증 · 계정**              | 로그인 · 가입(메일로 받은 6자리 코드를 같은 화면에서 입력) · 비밀번호 재설정 · 링크 로그인 · 토큰 자동 갱신(401 → 한 번만 갱신 → 재시도, 탭 사이 락) · 설정 화면(카드 3장 · 항목 한 줄씩 · 입력은 대화상자) · 로그인 기기 목록 · 탈퇴 · 운영자 계정 표(`@skeleton/auth/admin`)                                                                               | 기본 (스타터 `/account`)                                                                                                                                                                                                              | [`packages/auth`](packages/auth/README.md)                                                    |
|                              | **로그인 아이디**(가입 칸 · 실시간 중복 확인 · 아이디 찾기) · **이메일 필수 / 처음 쓰기 때 받기**(등록 게이트 · 「나중에 하기」) · 연락받을 이메일                                                                                                                                                                                                           | 서버가 켠 앱만                                                                                                                                                                                                                        | [`packages/auth`](packages/auth/README.md)                                                    |
|                              | 소셜 로그인 도우미(Google · Kakao · Naver · LINE · X · 범용 OIDC — 제공자 목록은 서버가 알려 준다). 같은 이메일이 다른 계정에 있으면 병합하지 않고 "거기서 로그인해 연결"로 안내                                                                                                                                                                             | 기본 (제공자가 켜진 서버)                                                                                                                                                                                                             | [`packages/auth`](packages/auth/README.md)                                                    |
|                              | 약관 · 개인정보 동의(가입 체크리스트 · 새 판 재동의 · 동의 설정) · 작성자 프로필(닉네임 여러 개) · 게시판(글 · 대댓글 · 반응)                                                                                                                                                                                                                                | 선택                                                                                                                                                                                                                                  | `packages/legal` · `author-profile` · `board`                                                 |
| **결제 · 구독 (토스, 한국)** | 결제 장부 화면 한 벌: 주문 만들기 · 토스 결제창 · 돌아온 주소 읽기 · 내 결제 내역 · 환불 요청 / 거둠. 결과를 모르면 같은 키로 알아서 다시 보내고(두 번 결제되지 않는다) 화면은 「확인이 늦어지고 있어요」로 말한다                                                                                                                                           | 선택 (`payment`)                                                                                                                                                                                                                      | [`packages/payment`](packages/payment/README.md)                                              |
|                              | **구독(자동결제)**: 플랜 카드 → 카드 등록 창 → 첫 결제 → 내 구독 → 해지 예약. **플랜 올리기**(지금 결제될 금액 미리보기 → 확인). **지금 해지하고 환불**(환불액 미리보기, 정책이 닫힌 나라에서는 단추가 안 나온다)                                                                                                                                            | 서버가 켠 앱만 (`subscription` · `plan-change`). 지금 해지 부품의 사용법은 패키지 README 에 아직 없다(코드 · 견본 앱 `SubscriptionPage` 참고)                                                                                         | [`packages/payment`](packages/payment/README.md) 「구독」                                     |
|                              | **운영자 결제 화면**(`@skeleton/payment/admin`): 목록 · 한 건 · 직접 환불 · 환불 요청 승인 (**금액을 고쳐 승인**) · 결제사가 답하지 않은 구독 결제 **「결제 안 됨으로 닫기」** · 「확인 필요」 표시                                                                                                                                                          | 선택 (서버의 운영자 경로가 켜져 있어야 한다)                                                                                                                                                                                          | [`packages/payment`](packages/payment/README.md)                                              |
| **해외 결제**                | **Paddle** 오버레이 결제창(Paddle.js 를 누른 그때 불러온다). 서버가 만든 거래 id 로만 열고 가격은 브라우저가 넘기지 않는다. 결과는 웹훅으로 서버에 닿으므로 돌아온 화면은 서버를 되묻는다(`untilPaid` · `untilActive`). 구매자 통화의 가격 표시(`usePaddlePrices`)                                                                                           | 선택 · **제한**: 가짜 Paddle 서버로 e2e 를 돌렸고, Paddle 샌드박스에서 단건 · 구독 첫 결제를 실측했다(2026-10-13 — 갱신 · 해지 · 환불은 미실측)                                                                                       | [`packages/payment`](packages/payment/README.md) 의 Paddle 항목                               |
| **접속 나라**                | 결제사 · 해지 / 환불 규칙은 **서버가 접속 나라로 정한다**. 화면은 읽기 전용으로 보여 줄 뿐이다(견본 `CountryPolicyNotice`: 결제 국가 + 그 나라의 해지 · 환불 두세 줄 + 환불 정책 링크) — 주문 · 구독에 `provider` · `country` 를 보내지 않는다                                                                                                               | 서버가 켠 앱만                                                                                                                                                                                                                        | 견본 앱 `src/payment/`                                                                        |
|                              | **개발용 나라 고르기**(견본): 결제 화면에서 나라를 바꾸면 API 클라이언트가 `X-Dev-Country` 를 붙여 재기동 없이 토스 ↔ Paddle 화면을 본다. 첫 언어는 개발 나라나 브라우저 설정에서 정한다                                                                                                                                                                     | 로컬 전용 (서버의 `dev-country-switch` 가 꺼진 곳에서는 헤더가 무시된다)                                                                                                                                                              | [`apps/sample`](apps/sample/README.md)                                                        |
| **멀티 프로젝트**            | 백엔드 하나가 요청 Host 로 프로젝트를 고르는 구성에 맞춘다. **개발**: `<이름>.localhost` 로 열면 그 Host 가 백엔드까지 그대로 간다(`apps/sample/devProxy.ts`). **정적 빌드**: `vite build --mode <프로젝트>` 가 `.env.<프로젝트>` 로 프로젝트별 산출물을 낸다. **서버 렌더**: `starter-ssr` 한 Node 서버가 Host 로 프로젝트별 번들을 고른다(`PROJECTS_FILE`) | **제한 · 초기** — 설정이 없으면 지금과 같다. 백엔드가 아직 결제 · 소셜 로그인 등을 프로젝트 둘 이상으로 받지 못하므로 그 기능을 쓰는 프로젝트는 하나만 둔다. SSR 개발 서버(`pnpm dev:ssr`)와 Docker 이미지는 프로젝트 하나짜리 그대로 | [`docs/multi-project.md`](docs/multi-project.md)                                              |
| **화면 부품 · 틀**           | 부품 + 스토리(스토리 = 동작 · 접근성 테스트, 진짜 브라우저) + 복사해 시작하는 화면 틀(Patterns) · 디자인 토큰(라이트 / 다크, 모든 글자 / 바탕 짝이 WCAG AA) · 다국어(ICU 문구 · 언어 감지) · 랜딩 · 요금제 · 약관 · 쿠키 동의 · 404 / 500 / 점검                                                                                                             | 기본 / 선택                                                                                                                                                                                                                           | [`docs/ui-catalog.md`](docs/ui-catalog.md) · [`docs/design-tokens.md`](docs/design-tokens.md) |
| **알림 · 파일 · 기타**       | 알림 종 · 목록 · 실시간(SSE · WebSocket) · 파일 업로드(presign · 진행률 · 취소) · Cloudflare Turnstile · SEO(제목 · OG · JSON-LD · sitemap) · 시간대 표시                                                                                                                                                                                                    | 선택                                                                                                                                                                                                                                  | `packages/notifications` · `realtime` · `storage` · `captcha-turnstile` · `seo` · `time`      |
| **앱**                       | `starter`(SPA) · `starter-ssr`(서버 렌더) · `storybook` · `workbench`(백엔드 눌러 보기) · `sample`(참조 제품 Notes + 응원하기 · 구독 · 게시판 …)                                                                                                                                                                                                             | 기본 / 참조용 (`sample` 은 `--with-sample`)                                                                                                                                                                                           | [아래 「앱」](#앱)                                                                            |
| **시험**                     | `pnpm test`(단위) · `pnpm test:stories`(브라우저) · `pnpm e2e:sample`(진짜 백엔드 + 브라우저, 가짜 토스 · Paddle · 소셜). 같은 e2e 를 **네이티브 백엔드**에 대고 돌릴 수도 있다(`E2E_NATIVE=1`)                                                                                                                                                              | e2e 는 Docker · JDK 필요. 네이티브 e2e 는 선택이고 첫 빌드가 몇 분 걸린다                                                                                                                                                             | [`apps/sample/README.md`](apps/sample/README.md)                                              |

```
apps/
├── starter/       # SPA 스타터 — 새 프로젝트가 복사해 가는 앱: 라우터 · AppShell · 테마 토글 · API 클라이언트 배선 · 예시 쿼리 · 보호 라우트 (일부러 비어 있다)
├── starter-ssr/   # SSR 스타터 — 같은 페이지를 서버가 첫 응답으로 그려 보내고 브라우저가 이어받는다(plain Vite SSR + Node 서버 · Dockerfile)
├── sample/        # 참조 앱 Notes — Patterns 로 조립한 작지만 실제 같은 제품(로그인 → 대시보드 → 목록 → 상세 → 폼 → 첨부 업로드 → 알림 → 설정). 백엔드 kotlin-skeleton `apps/sample` 과 짝, 새 기능의 정본 예시. 기본 `new-project.sh` 에는 안 따라간다(`--with-sample`)
├── storybook/     # 스토리집(Storybook) — 설정 · Patterns(복사해서 시작하는 화면 틀) · 토큰 문서. 부품 스토리는 부품 옆(packages/*/src/**/*.stories.tsx). 기본으로 찍힌다(--without-storybook)
└── workbench/     # 백엔드 확인용 워크벤치(예전 데모 그대로) + `/packages` 예제 화면. 시각적 테스트 벤치이지 복사 대상이 아니다
packages/
├── api-client/          # REST 클라이언트 — envelope · ApiError · 에러 코드 · traceparent · 멱등 키 · 서버 시각 연결점
├── auth/                # 토큰 저장소 · login/me/socialLogin · 소셜 로그인 도우미 · dev-login/break-glass 헤더 · 401 훅 · AuthProvider · RequireAuth
├── realtime/            # SSE(fetch streaming · 탭 숨김 일시정지 · 유휴 감시 · 401/403/404 중지 · 429/503 느린 재시도) · STOMP WebSocket 클라이언트 · 재연결 정책 · React 훅
├── i18n/                # 화면 문구 — ICU 메시지 · createI18n(감지 · 저장 · 지연 사전) · I18nProvider/useT · 카탈로그 짝 맞춤 테스트 도구
├── dashboard/           # 관리자 대시보드 — 숫자 타일 + 추이 그래프(SVG) · 순위 카드 · 퍼널 · DashboardView
├── rewards/             # 보상 사용자 화면 — 출석 · 친구초대(?ref= 보관) · 쿠폰함 · 쿠폰 고르기 · 포인트 잔액과 내역
├── inquiry/             # 문의 · 의견 받기 — 한 줄 폼(종류 · 내용 · 답장 이메일 · 앱이 꽂는 사람 확인) · 자주 묻는 질문 접기 목록. 문항 · 「보냈어요」 화면은 앱이 준다. 운영 화면(`@skeleton/inquiry/admin`) — 목록 · 상세 · 답장
├── waiting-room/        # 대기열(가상 대기실) — 오픈 전 줄 · 순번 · 입장권. 페이지 앞 문 / 버튼 앞 문 · 대기 화면 · 운영 화면. 로그인한 사람만 줄을 선다
├── app-control/         # 재배포 없이 끄고 켜기 — 점검 화면 · 최소 버전 미만이면 새로고침 화면 · 기능 스위치 읽기(useFeature). 앱 맨 위의 AppControlGate 한 줄
├── booking/             # 좌석 지정 예약 — 배치도에서 자리 찍기(실시간 반영) · 내 보류(남은 시간 · 결제 시작 · 나가기) · 운영 화면. 대기실 입장권은 waiting-room 에서
├── video/               # 영상 올리기 · 재생 — 저장소로 직접 올리기(이어 올리기) · 처리 단계 표시 · 재생 순서(마스터 → 원본 → 호환) · 화질 칩 · hls.js 지연 로드
├── preview/             # 기기 틀(폰 · 태블릿 · PC) 안 미리보기 — 무대(PreviewStage) · 방문자처럼 크게 보기(PreviewViewer) · 기기 고르기, 화면은 iframe 다리나 직접 렌더
├── search/              # 전문 검색 — 검색창 · 결과(종류 칩 · 쪽 이동 · 2글자 안내) · 일치한 글자 강조(<mark>) · 입력 늦춤. 종류 이름/링크는 앱이 준다
├── reviews/             # 리뷰 · 평점 — 별점 표시/고르기 · 평균 + 분포 막대(누르면 거름) · 정렬 · 거르기 · 쪽 이동 · 구매 인증 · 도움돼요 · 신고 · 숨겨짐 · 운영자 답글 · ReviewForm(사진 칸은 renderPhotos)
├── notifications/       # 알림 받은편지함 클라이언트 · TanStack Query 훅 · 안 읽은 수(실시간 갱신) · NotificationBell/List
├── board/               # 게시판 — 글 · 대댓글 · 타입이 있는 반응(좋아요 · 공감 … 서버가 알려 주는 코드, 문구 · 아이콘은 맵 prop) · 낙관적 반응 · PostList/PostDetail/PostEditor/CommentThread/ReactionBar
├── author-profile/      # 작성자 프로필 — 한 계정의 여러 닉네임(서로 이어지지 않는다) · AuthorPicker(board 의 authorPicker 에 꽂는 선택기) · AuthorProfileManager · createAuthorMemory(기기 기억) · 클라이언트와 훅
├── workspace/           # 워크스페이스(팀) — 주소 `/w/<slug>` 에서 팀을 읽는 WorkspaceProvider/useWorkspace(탭마다 독립) · createWorkspaceHeaders(X-Workspace-Id) · WorkspaceSwitcher · CreateWorkspaceForm · WorkspaceSettings(이름 · 주소 이름 · 멤버 · 역할 · 소유권 이전 · 탈퇴) · WorkspaceInvitations · AcceptInvitation(`/invite`) · 선택 `@skeleton/workspace/admin`(AdminWorkspaces). 라우터를 모른다
├── storage/             # 프리사인 업로드 — 검증 · presign · 직접 PUT(진행률 · 취소) · 멀티파트 · useUpload
├── payment/             # 결제 한 벌 — 장부 API · 훅 · 토스 결제창 · Paddle 오버레이 · 구독(카드 등록 · 플랜 올리기 · 지금 해지) · 돌아온 주소 읽기 + 운영자 부품(@skeleton/payment/admin) + 장부 없이 쓰는 얇은 호출
├── push/                # 웹 푸시 — 앱 안 띠(PushPrompt) → 클릭 안에서 권한 · 구독(usePush) · 로그인 뒤 구독 맞추기(usePushSync) · 로그아웃 해지(unregisterPush) · PushSettings(기기 · 시험 · 종류별 스위치) + 서비스 워커를 내는 Vite 플러그인(@skeleton/push/vite)
├── captcha-turnstile/   # Cloudflare Turnstile 로더 · <Turnstile> · 토큰 붙이기
├── seo/                 # 문서의 머리(제목 템플릿 · 설명 · canonical · OG/Twitter · JSON-LD · robots) — SPA(effect)와 SSR(문자열)이 같은 규칙 · 빌드 때 sitemap.xml · robots.txt(Vite 플러그인)
├── legal/               # 법적 문서 · 동의(백엔드 legal 짝) — 가입 체크리스트 · 새 판 재동의(403) · 동의 설정 · 서버 문서 페이지
├── marketing/           # 공개 페이지 조립 부품 — Hero · FeatureGrid · PricingTable(데이터로) · FaqAccordion · Testimonial · CtaBand · SiteFooter · 동의 배너(+ 저장소 · onChange) · LegalDocumentPage(판 바꾸기) · 404/500/점검 + Patterns 4개
├── moderation/          # 신고 운영 화면(`@skeleton/moderation/admin`) — 대기열(인정 · 기각) · 대상 목록(가리기 · 풀기), 기준 경로 주입 · `can`
├── job-queue/           # 작업 큐 운영 화면(`@skeleton/job-queue/admin`) — 상태 · 종류로 거르는 목록 · 상세 · 멎은(DEAD) 작업 다시 시도
├── tagging/             # 정해 둔 태그 — 묶음별로 고르기(TagPicker, 상한) · 보이기(TagList, 링크는 앱이) · 한 줄 거르기(TagFilter)
├── follow/              # 팔로우 · 대상별 알림 — useFollow(바로 바뀌고 실패하면 되돌림) · FollowButton · FollowAlertToggle
├── screening/           # 금칙어 검수 운영 화면(`@skeleton/screening/admin`) — 사전(낱말 더하기 · 빼기) · 검수 통계 · 거절 기록, 기준 경로 주입 · `can`
├── time/                # 글로벌 시간(시각 3종 포맷 · 서버 시각 보정 · 국가→시간대 · 오늘의 달력 날짜)
├── theme/               # system·light·dark 테마 · ThemeToggle · ThemedToaster · 첫 칠 전 스크립트(Vite 플러그인)
├── tokens/              # 디자인 토큰 정본(tokens.json: 색 · 간격 · 모서리 · 글자 크기) + 생성기 + tokens.css(라이트/다크) + 문서 표 생성
└── ui/                  # base.css · Button · Input · Field · Select · Textarea · Checkbox · Switch · Tabs · Table · Pagination · EmptyState · Card · Dialog · Spinner · AppShell · ErrorBoundary · showApiError · toastPromise
scripts/           # new-project.sh(새 프로젝트 찍기) · test-new-project.sh
tests/             # 워크스페이스를 가로지르는 테스트(토큰 층 · 의존 규칙 · ESLint 경계)
docs/design-tokens.md
docs/ui-catalog.md  # 부품 → 스토리 파일 → 언제 쓰는가(스토리와 어긋나면 루트 테스트가 실패)
docs/ui-motion-terms.md  # UI · 움직임 용어와 시키는 공식(무엇이 + 언제 + 어떻게 + 얼마나) — 팁
```

**스켈레톤은 메커니즘을 주고 취향은 주지 않는다.** 색 값 · 문구 · 레이아웃 취향은 프로젝트가 정한다(부품의 문구는 prop, 색은 `tokens.json`).

## 무엇이 준비돼 있는가 (사람 · LLM 이 먼저 보는 곳)

- `llms.txt` — 짧은 색인(LLM 이 여기서 시작). `capabilities.json` — **기능 카탈로그 정본**: 패키지 · 앱 · 화면 틀 · 도구마다 한 줄 요약 · `new-project.sh` 로 켜는 법 · 짝 백엔드 모듈 · 진입점 · 쓰지 않는 경우 · 한국어/영어 키워드(스키마 `docs/capabilities.schema.json`).
- `docs/capabilities.md` — 「필요한 것 → 고를 것」 결정표(로그인 · 게시판 · 결제 · 다국어 · 랜딩 · 약관 · 알림 · 파일 업로드 … → 패키지 → 명령 조각 → 손으로 써야 하는 것). `docs/new-project-recipe.md` — 제품 한 문단에서 돌아가는 프로젝트까지의 레시피와 작업 예 3개.
- 생성물은 `pnpm capabilities`, 검사는 `pnpm capabilities:check`(CI). 찍은 프로젝트에는 고른 것만 걸러서 따라간다.

## 빠른 시작

```bash
pnpm install
pnpm dev              # starter  http://localhost:5173
pnpm dev:ssr          # starter-ssr  http://localhost:3000 (Node 서버 + Vite)
pnpm storybook        # 스토리집  http://localhost:6006 (백엔드 불필요)
pnpm dev:workbench    # workbench (백엔드 :8080 필요)
pnpm dev:sample       # 참조 앱 Notes (백엔드 apps/sample :8080 필요 — 한 줄 풀스택은 백엔드 레포 scripts/dev-sample.sh)
pnpm e2e:sample       # 참조 앱 브라우저 e2e — 진짜 백엔드를 스스로 올렸다 내린다(Docker · JDK 필요). E2E_NATIVE=1 이면 네이티브 백엔드로
pnpm lint
pnpm typecheck        # 모든 앱 · 패키지 + 루트 테스트
pnpm test             # 모든 앱 · 패키지 + 루트 tests/ + new-project 빠른 검사 (빠른 단위 테스트 — 스토리는 안 돈다)
pnpm test:stories     # 스토리의 play · 접근성을 진짜 브라우저(Playwright chromium, headless)에서 — 처음 한 번 pnpm exec playwright install chromium
pnpm storybook:build  # 정적 스토리집(apps/storybook/storybook-static)
pnpm format:check
pnpm build            # 앱을 빌드(각 apps/*/dist) — 스토리집은 storybook:build
pnpm tokens           # packages/tokens/tokens.json → tokens.css + docs/design-tokens.md 표 구역
pnpm tokens:check     # 생성물이 정본과 같은지 확인 (CI)
pnpm capabilities       # capabilities.json → docs/capabilities.md · llms.txt 생성 + 카탈로그 가드
pnpm capabilities:check # 생성물 · 카탈로그가 레포와 같은지 확인 (CI)
bash scripts/test-new-project.sh --core   # 서로 겹치지 않는 조합만(push/PR 의 CI) — 전부(--full)는 하루 한 번 nightly 워크플로
bash scripts/test-new-project.sh --full   # 조합 전부를 찍어 각각 install · lint · typecheck · test · build (+ 한 조합은 test:stories) (네트워크 필요, 수 분 — 별도 CI 워크플로)
bash scripts/test-new-project.sh --full --only 1-defaults # 조합 하나만 — 이름은 --full --list
```

Node 24(또는 22.18+), pnpm 10.

## 새 프로젝트 시작

백엔드 `scripts/new-project.sh` 처럼, 프론트도 **한 줄로 찍어 낸다**:

```bash
scripts/new-project.sh <target-dir> <name> [--packages a,b,c] [--ssr] [--without-storybook] [--with-workbench] [--with-sample] [--scope @acme]

scripts/new-project.sh ~/work/acme acme                                      # 스타터 + 스타터가 쓰는 패키지
scripts/new-project.sh ~/work/acme acme --packages realtime,notifications,storage
scripts/new-project.sh ~/work/acme acme --packages board                     # 게시판(→ ui · api-client · time 으로 닫힌다)
scripts/new-project.sh ~/work/acme acme --scope @acme --packages payment  # 패키지 스코프도 바꾼다
scripts/new-project.sh ~/work/acme acme --ssr                                 # 서버 렌더 스타터(스토리집은 기본으로 따라온다)
scripts/new-project.sh ~/work/acme acme --without-storybook                   # 스토리집 · 스토리 · 에이전트 안내 없이
scripts/new-project.sh ~/work/acme acme --with-sample                         # 참조 앱 apps/sample(Notes)도 함께 — 기본은 뗀다
```

- 이 레포를 복사해(`node_modules` · `dist` · `.git` 제외) `apps/starter` 를 `apps/<name>` 으로 바꾼다(package.json 이름 · `index.html` 제목 · 헤더 브랜드 · `.env.example`). `apps/workbench` 는 `--with-workbench` 일 때만(그러면 모든 패키지가 따라온다).
- 패키지 = 스타터가 쓰는 것 + 루트 도구(`theme` · `tokens`) + `--packages`, 패키지끼리의 의존으로 **닫은** 집합. 나머지 `packages/<p>` 와 그것을 보던 루트 테스트 항목은 지운다. 모르는 패키지 이름이면 유효한 목록과 함께 exit 2, 대상이 이미 있어도 exit 2(아무것도 만들지 않는다).
- 루트 `package.json`(이름 · `dev`) · eslint 의 앱 이름 막기 · 문서(README · AGENTS · CHANGELOG)를 새 프로젝트용으로 다시 쓰고, `--scope` 가 있으면 모든 `@skeleton/` 을 바꾼다. `pnpm-workspace.yaml` 은 `apps/*` · `packages/*` 글롭이라 그대로.
- 끝나면 다음 단계를 출력한다: `pnpm install --no-frozen-lockfile`(잠금 파일은 스켈레톤의 것 — 맞춰서 고친다) → `pnpm format`(스코프 · 이름으로 줄바꿈이 달라질 수 있다) → `pnpm dev`.
- 고른 패키지는 **폴더만** 복사된다. 쓰기 시작할 때 앱 `package.json` 에 한 줄(`"@skeleton/<이름>": "workspace:*"`)을 더한다 — 안 쓰는 의존을 선언하면 루트 `pnpm test` 가 막는다(선언한 의존 = 실제 import).
- `--with-sample`: 참조 앱 `apps/sample`(Notes — 백엔드 kotlin-skeleton 의 `apps/sample` 과 짝)을 이름 그대로 `apps/<name>` 옆에 남긴다. 기본은 떼고 찍는다(그 앱이 쓰는 패키지 · 샘플 전용 루트 스크립트 · CI e2e 잡도 함께 빠진다). `--ssr` · `--without-storybook` · `--scope` 와 함께 쓸 수 있다. 이름 `sample` 은 예약.
- `--ssr`: `apps/starter` 대신 `apps/starter-ssr` 가 `apps/<name>` 이 된다(이름은 `src/appName.ts` 한 줄). 스토리집은 기본으로 따라온다 — `apps/storybook` · 남는 패키지의 스토리 · Patterns · `docs/ui-catalog.md` · AGENTS.md 의 에이전트 안내 · 스토리 테스트 · CI `stories` 잡(**참조가 프로젝트와 함께 간다**). `--without-storybook` 이면 이 전부를 깨끗이 뗀다.
- 검증: `scripts/test-new-project.sh --quick`(인자 검증 · 닫힘 · 구조 · 이름/스코프 · 남는 흔적, 수 초 — `pnpm test` 가 부른다), `--full`(여섯 조합 `기본값` · `--packages realtime,notifications,storage` · `--packages board` · `--scope @acme --packages payment` · `--ssr --without-storybook`(서버를 띄우는 통합 테스트 포함) · `--with-sample` 을 찍어 각각 install · lint · typecheck · test · build — 조합 2 는 `storybook:build` · `test:stories` 도, CI 의 `new-project` 워크플로).

폴더 복사로 직접 가져가도 된다: 패키지는 각자 `package.json` · 테스트 · README 를 가진 자족 단위이고 서로는 이름으로만 이어져 있다. 이때 `pnpm-workspace.yaml` · 루트 `tsconfig.base.json` · `eslint.config.js` 도 가져온다.

**패키지 내부는 고치지 않는다.** 바꾸고 싶은 것은 설정(옵션) · prop · `tokens.json` 값으로 바꾼다. 안쪽(`@skeleton/*/src/**`)으로 파고드는 import 는 ESLint 가 막는다.

### 패키지 ↔ 백엔드 모듈 ↔ 한 줄 사용

| 패키지              | 의존하는 `@skeleton/*`                    | 짝인 백엔드(kotlin-skeleton)                                                                                                                                        | 한 줄 사용                                                                                                                                                                                                                            |
| ------------------- | ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `api-client`        | —                                         | `platform`(envelope · `ApiError` · traceparent)                                                                                                                     | `createApiClient({ ...apiConfigFromEnv(import.meta.env), getAuthHeaders, onError })`                                                                                                                                                  |
| `auth`              | api-client                                | `auth` · `auth-social*`                                                                                                                                             | `<AuthProvider session={createAuthSession({ api: createAuthApi(apiClient), store })}>` · `<RequireAuth />` · `createSocialLoginFlow({ providers, session })`                                                                          |
| `realtime`          | api-client                                | `notification-sse` · `notification-websocket`                                                                                                                       | `useSseClient({ url, getAuthHeaders })` · `useNotificationSocket({ url, getAccessToken })`                                                                                                                                            |
| `notifications`     | api-client · time · ui                    | `notification`(받은편지함 HTTP `/api/v1/notifications` 를 모듈이 연다) + `notification-jdbc`(저장소)                                                                | `createNotificationsApi(apiClient)` → `<NotificationBell api={api} />` · `useNotificationIngest()` 를 realtime 훅에 건다                                                                                                              |
| `push`              | api-client · time · ui                    | `notification-push` + `-jdbc` + `notification-webpush`(HTTP `/api/v1/push` 를 모듈이 연다)                                                                          | `createPushApi(apiClient)` → `usePushSync(api, { accountId })` · `<PushPrompt>` · `<PushSettings>` · 로그아웃 때 `await unregisterPush(api)` · vite 에 `pushServiceWorker()`                                                          |
| `dashboard`         | api-client · time · ui                    | `dashboard`(관리 HTTP `/api/v1/admin/dashboard`, `dashboard.read`) + 선택 `dashboard-jdbc` · `dashboard-cloudflare` · `dashboard-ga`                                | `createDashboardApi(apiClient)` → `<DashboardView api={api} labels={koDashboardLabels} />`(`QueryClientProvider` 아래, 라우트는 `RequirePermission('dashboard.read')`)                                                                |
| `rewards`           | api-client · time · ui                    | `campaign` · `coupon` · `point`(사용자 HTTP `/api/v1/campaigns` · `/referrals` · `/coupons` · `/points` 를 모듈이 연다, 붙인 갈래만) + `*-jdbc` · `reward`          | `createRewardsApi(apiClient)` → `<AttendanceCard>` · `<CouponWallet>` · `<PointBalance>` · 가입 근처에서 `useReferralCapture`                                                                                                         |
| `search`            | api-client · ui                           | `search`(HTTP `/api/v1/search` 를 모듈이 연다) + `search-jdbc`(색인)                                                                                                | `createSearchApi(apiClient)` → `<SearchBox onSearch>` · `<SearchResults api query describe renderLink>`                                                                                                                               |
| `inquiry`           | api-client · time · ui                    | `inquiry`(HTTP `/api/v1/inquiries` 를 모듈이 연다) + `inquiry-jdbc`(저장) · 선택 `captcha-turnstile` · `alert`                                                      | `createInquiryApi(apiClient)` → `<FaqList sections>` · `<ContactForm api captcha onSent>` · 운영 `@skeleton/inquiry/admin` → `<AdminInquiries api>` · `<AdminInquiryDetail api id>`                                                   |
| `job-queue`         | api-client · time · ui                    | `job-queue-jdbc`(`JobAdmin` 서비스만 — HTTP 는 앱이 연다)                                                                                                           | 운영 `@skeleton/job-queue/admin` → `<AdminJobs api onOpen>` · `<AdminJobDetail api id>` (DEAD 다시 시도)                                                                                                                              |
| `waiting-room`      | api-client · ui                           | `waiting-room`(HTTP `/api/v1/waiting-rooms` 를 모듈이 연다) + `waiting-room-jdbc`(저장)                                                                             | `createWaitingRoomApi(apiClient)` → `<WaitingRoomGate api roomId>` · `useWaitingRoom(id).enter()` · `createEntryHeaders(entryToken)`                                                                                                  |
| `app-control`       | api-client · ui                           | `app-control`(클라이언트 HTTP `/api/v1/app/config` 를 모듈이 연다, 운영자 경로 `/api/v1/admin/app-control`) + `app-control-jdbc`(저장)                              |
| `booking`           | api-client · realtime · ui · waiting-room | `booking`(HTTP `/api/v1/booking` 를 모듈이 연다) + `booking-jdbc`(저장) · 선택 `waiting-room` · `payment` · `redis-core`(여러 대)                                   | `createBookingApi(apiClient)` → `<WaitingRoomGate>` 안에 `<SeatBooking api pool sse renderPayment>`                                                                                                                                   |
| `video`             | api-client · ui                           | `storage` + `storage-s3` + `video`(HTTP `/api/v1/videos` 를 모듈이 연다) + `video-jdbc`(저장소) · 변환은 별도 일꾼 앱 · 선택 `video-cloudrun`                       | `createVideoApi(apiClient)` → `<VideoUploadField api purpose>` · `<VideoPlayer grant refreshGrant>` (`grant` = `api.playback(id)`)                                                                                                    |
| `preview`           | ui                                        | —(프런트만)                                                                                                                                                         | `deviceViewport('phone')` · `outerSize('pc', 1280)` (기기 치수 · 틀 크기) · `<PreviewStage source={{ kind: 'render', content }} device="phone"/>` · `<PreviewViewer source as="dialog" title onClose/>`                               |
| `reviews`           | api-client · time · ui                    | `review`(HTTP `/api/v1/reviews` 를 모듈이 연다) + `review-jdbc`(저장소)                                                                                             | `createReviewsApi(apiClient)` → `useReviewSummary` · `<ReviewSummary>` + `<ReviewList>`(`useReviewFilters()` 한 벌을 둘에 건넨다) · `<ReviewForm renderPhotos>`                                                                       |
| `board`             | api-client · time · ui                    | `board`(글 · 댓글 · 반응 HTTP `/api/v1/boards` 를 모듈이 연다) + `board-jdbc`(저장소)                                                                               | `createBoardApi(apiClient)` → `usePosts` · `<PostList>` · `<BoardComments api … config>` · 반응 종류는 서버 설정, 문구는 `labels` 맵(공감 = 맵 한 줄)                                                                                 |
| `storage`           | api-client                                | `storage`(업로드 HTTP `/api/v1/storage/*` 를 모듈이 연다) + `storage-s3`                                                                                            | `createUploader({ api: createStorageApi(apiClient) })` → `useUpload(uploader)`                                                                                                                                                        |
| `payment`           | api-client                                | 장부: `payment` + `payment-jdbc` + `payment-toss` · `payment-paddle`(HTTP `/api/v1/payments`). 얇은 호출: `payment` + `payment-toss` · `payment-stripe`, HTTP 는 앱 | 장부 `createPaymentLedgerApi(apiClient)` → `useCreateOrder` · `openCheckout(checkout, { successUrl, failUrl })` · `readCheckoutReturn(location.search)` · `useOrder`. 얇은 호출 `createPaymentApi(apiClient, { paths: { confirm } })` |
| `captcha-turnstile` | —                                         | `captcha-turnstile`(`TurnstileVerifier`). HTTP 는 앱                                                                                                                | `<Turnstile siteKey {...useTurnstileToken().widgetProps} />` · `attachTurnstileToken(body, token)`                                                                                                                                    |
| `i18n`              | —                                         | — (화면 전용)                                                                                                                                                       | `createI18n({ catalogs, defaultLocale, storageKey })` + 시작할 때 `await i18n.init()` + `useT()` · `<LanguageMenu>`(ui) · 테스트 `catalogProblems`                                                                                    |
| `seo`               | —                                         | — (화면 전용)                                                                                                                                                       | `<SeoProvider defaults>` + 화면마다 `<Seo title canonical jsonLd />` · 서버 렌더는 `renderHeadHtml(buildHeadSpec(meta, defaults))` · 빌드 `seoFiles({ baseUrl, routes })`                                                             |
| `legal`             | api-client · ui                           | `legal` · `legal-jdbc`                                                                                                                                              | `createLegalApi` · `<SignUpConsents>`(가입 슬롯) · `createReconsentController` + `<ReconsentGate>` · `<ConsentSettings>` · `<ApiLegalDocumentPage>`                                                                                   |
| `marketing`         | time · ui                                 | — (화면 전용)                                                                                                                                                       | `<Hero>` `<FeatureGrid>` `<PricingTable plans …>` `<FaqAccordion>` `<SiteFooter>` · `createConsentStore()` + `<ConsentBanner>` · `<LegalDocumentPage versions …>` · `<NotFoundPage>`                                                  |
| `moderation`        | api-client · time · ui                    | `moderation` + `moderation-jdbc`(운영 HTTP `/api/v1/admin/moderation`, `skeleton.moderation.admin.enabled=true`)                                                    | `createModerationAdminApi(client, { basePath })` → `<AdminModerationQueue api can />` · `<AdminModerationTargets api can />` (`@skeleton/moderation/admin`)                                                                           |
| `tagging`           | api-client · ui                           | `tagging` + `tagging-jdbc`(HTTP `GET /api/v1/tags/{kind}`)                                                                                                          | `createTagsApi(client)` → `<TagPicker groups value onChange max />` · `<TagList tags renderLink />` · `<TagFilter tags value onChange />`                                                                                             |
| `follow`            | api-client · ui                           | `follow` + `follow-jdbc`(HTTP `/api/v1/follows`)                                                                                                                    | `createFollowsApi(client)` → `useFollow(api, { kind, id, accountId, state, onChange })` → `<FollowButton follow onSignInRequired />` · `<FollowAlertToggle follow />`                                                                 |
| `screening`         | api-client · time · ui                    | `screening` + `screening-jdbc`(운영 HTTP `/api/v1/admin/screening`, `skeleton.screening.admin.enabled=true`)                                                        | `createScreeningAdminApi(client, { basePath })` → `<AdminScreeningTerms api can />` · `<AdminScreeningStats api />` · `<AdminScreeningRejections api />` (`@skeleton/screening/admin`)                                                |
| `time`              | —                                         | `time`                                                                                                                                                              | `formatInstant(iso)` · `formatDual(zoned)` · `createServerClock()`                                                                                                                                                                    |
| `theme`             | —                                         | —                                                                                                                                                                   | `plugins: [themePrePaint()]` + 시작할 때 `initTheme()` + `<ThemeToggle />` + `<ThemedToaster />`                                                                                                                                      |
| `tokens`            | —                                         | —                                                                                                                                                                   | `import '@skeleton/tokens/tokens.css'` (색 · 간격 · 모서리 · 글자 크기는 `tokens.json` 에서)                                                                                                                                          |
| `ui`                | api-client · time                         | —                                                                                                                                                                   | `import '@skeleton/ui/base.css'` + `<Button>` `<Field>` `<Input>` `<Textarea>` `<Checkbox>` `<Tabs>` `<Table>` `<Pagination>` …                                                                                                       |

`notifications` · `storage` · `board` 의 HTTP 엔드포인트는 백엔드 모듈이 연다(인증 필요) — 기본 경로가 그것이라 한 줄이면 되고, 앱이 다른 경로로 열었다면 `basePath` · `storageEndpoints('/files')` 로 바꾼다. 「HTTP 는 앱」인 패키지(`captcha-turnstile`, 그리고 장부 없이 쓰는 `payment` 의 얇은 호출)는 백엔드 모듈이 서비스 계약만 주고 엔드포인트를 열지 않아 **경로를 앱이 알려 준다**(기본 경로 없음 — 없는 엔드포인트를 가정하지 않는다). 자세한 API 표 · 어느 파일의 어느 계약인지 · 테스트가 재지 않는 것은 각 `packages/<이름>/README.md`. `ui` · `theme` 의 색은 `tokens` 의 `tokens.css` 가 로드되어야 나온다(JS import 의존은 아니라 `package.json` 에 적지 않는다 — `main.tsx` 맨 앞에서 한 번 import).

## 앱

| 앱            | 무엇                                                                     | 언제                                                                                 | 실행                                                                                                                 |
| ------------- | ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------- |
| `starter`     | SPA 출발점(빈 껍데기)                                                    | 로그인 뒤 앱 · 대시보드 · 내부 도구. **기본값**                                      | `pnpm dev`                                                                                                           |
| `starter-ssr` | 서버 렌더 출발점                                                         | 검색 노출(SEO) · 링크 미리보기 · 첫 화면 속도가 필요한 공개 페이지                   | `pnpm dev:ssr` · `pnpm --filter starter-ssr build && … start` · Dockerfile                                           |
| `storybook`   | 스토리집 — 부품 · 화면 틀 · 토큰의 정본                                  | 화면을 짜기 전에 부품 사용법을 볼 때 · 에이전트가 따라 할 기준                       | `pnpm storybook` · `pnpm test:stories`                                                                               |
| `workbench`   | 백엔드 확인용 시각적 테스트 벤치                                         | 백엔드 모듈을 눌러 볼 때                                                             | `pnpm dev:workbench`                                                                                                 |
| `sample`      | 참조 앱 Notes(화면 → Pattern 지도 · 조립 메모는 `apps/sample/README.md`) | 「이 스켈레톤으로 이런 제품이 나온다」를 보고 싶을 때 · 새 기능을 짤 때 따라 할 정본 | `pnpm dev:sample` · `pnpm e2e:sample`(진짜 백엔드 + 브라우저) · 한 줄 풀스택은 백엔드 레포의 `scripts/dev-sample.sh` |

SPA vs SSR: 둘은 같은 패키지 · 같은 페이지다. SPA 는 정적 파일로 호스팅하고 서버가 없다. SSR 은 Node 프로세스 1개를 운영하고(렌더 규칙 · 느린 백엔드 대비 시간 제한), 대신 첫 응답에 내용 · 제목 · 설명이 이미 들어 있다. 필요가 실제로 생긴 앱만 SSR 로 시작한다 — `scripts/new-project.sh <dir> <name> --ssr`.

### `apps/starter-ssr`

서버 렌더 스타터 — 자세한 구조 · 인증(토큰은 브라우저에만, 쿠키 방식으로 바꾸려면) · 하이드레이션 규칙 · 테스트는 [`apps/starter-ssr/README.md`](apps/starter-ssr/README.md).

- 첫 데이터: 서버가 `GET /hello` 를 시간 제한 안에 가져와 HTML 에 그리고 TanStack Query `dehydrate` 로 넘긴다(깜빡임 · 재요청 없음). 백엔드가 죽으면 데이터 없이 200 으로 그린다.
- 상태 코드(200 · 404) · `<html lang>` · 라우트별 `<title>` · 설명, 테마 스크립트는 `<head>` 맨 앞(깜빡임 없음), 보호 라우트는 서버에서 중립 자리 표시.
- `pnpm --filter starter-ssr dev|build|start`. 환경변수 `HOST` `PORT` `API_BASE_URL` `SSR_API_TIMEOUT_MS`.

### `apps/storybook` — 스토리가 부품의 정본이다

화면을 짤 때마다 결과가 달라지지 않도록, **보고 따라 할 정본**을 Storybook 으로 둔다. 부품마다 스토리 하나가 「보이는 모습 · 정본 사용법 · 실행되는 테스트」이고, 테스트가 돌기 때문에 낡지 않는다.

```bash
pnpm storybook        # http://localhost:6006 — 도구 모음에 라이트/다크 스위치(<html data-theme>), 컨트롤 · 문서(autodocs) · 접근성 패널
pnpm test:stories     # 모든 스토리를 진짜 브라우저(headless chromium)에서 렌더하고 play(상호작용 테스트) + 접근성 검사 — 위반이면 실패
pnpm storybook:build  # 정적 빌드(apps/storybook/storybook-static)
```

- **어디에 있나**: 부품 스토리는 부품 옆 — `packages/ui/src/Button/Button.stories.tsx`(CSF3, `satisfies Meta`). 다른 패키지의 컴포넌트(`ThemeToggle` · `NotificationBell` · `Turnstile` · `RequireAuth` · 업로드 …)도 그 패키지 안에, 그 스토리가 쓰는 가짜(받은편지함 · 전송 · 위젯)는 그 패키지의 `src/stories/`. `apps/storybook` 에는 설정(`.storybook/`) · **Patterns**(`@skeleton/ui` 만으로 짠 화면 틀 6개: 목록 · 폼 · 상세 · 로그인 · 403 · 설정 — 에이전트와 사람이 복사해 시작하는 템플릿) · 토큰 문서가 있다. 전체 색인: [`docs/ui-catalog.md`](docs/ui-catalog.md).
- **스토리 = 테스트**: `play` 가 클릭 · 키보드(Tab 순서 · Enter/Space · 탭 화살표) · 포커스 링 · 라벨 연결 · 쪽 이동의 끝 같은 동작을 실제로 실행한다. 접근성(axe) 위반은 `pnpm test:stories` 를 실패시킨다(`.storybook/preview.tsx` 의 `a11y: { test: 'error' }` — 끄는 규칙은 스토리 옆에 이유와 함께). 합성 키 입력이 못 하는 브라우저 몫(`<dialog>` 의 Esc)은 `requestClose()` 로 같은 경로를 탄다.
- **에이전트는 이렇게 쓴다**: 부품을 쓰기 전에 카탈로그에서 스토리를 열어 사용법을 그대로 따르고, 새 화면은 Patterns 에서 가장 가까운 것을 복사해 시작하고, 날 `<button>` · `<input>` · 인라인 색/간격 날값은 쓰지 않는다(`apps/**` 의 ESLint 규칙이 대신할 부품 이름과 함께 막는다 — 워크벤치만 예외). 부품을 더하거나 바꾸면 스토리와 `play` 를 더하거나 고친다. 규칙은 [`AGENTS.md`](AGENTS.md) 의 「UI 를 만들기 전에」.
- **지키는 테스트**(`pnpm test`, 브라우저 불필요): 모든 `@skeleton/ui` export 에 스토리 + `play` 가 있고, 모든 Patterns 가 AGENTS.md 안내에 적혀 있고 도우미 파일 없이 `@skeleton/ui` 만 import 하며, `docs/ui-catalog.md` 가 디스크의 스토리와 일치한다(`tests/stories.test.ts`).
- **시각 스냅샷은 넣지 않았다**: 글꼴이 시스템 글꼴이라 macOS 와 Linux CI 에서 픽셀이 달라 기준 이미지가 흔들린다 — 같은 CI 이미지에서 만든 기준으로 따로 도입한다.
- 스토리집은 `--without-storybook` 이 아니면 새 프로젝트에 그대로 따라간다.

### `apps/starter`

복사해 가는 출발점. 워크벤치 코드가 없다(루트 테스트가 확인).

- `src/main.tsx` — `QueryClient`(에러 토스트 배선) · `AuthProvider` · `RouterProvider` · `ThemedToaster` · `ErrorBoundary`
- `src/api/createAppApiClient.ts` — `VITE_*` 환경변수 · 토큰 · 시간대 · 서버 시각 · 401 처리를 `createApiClient` 에 잇는 곳. `src/api/client.ts` 가 인스턴스
- `src/hooks/useHello.ts` — `GET /api/v1/hello` 를 부르는 TanStack Query 예시. 새 엔드포인트는 이 모양을 복사
- `src/routes/routes.tsx` — 홈 · 로그인 · `RequireAuth` 아래 `/account` · 404. `src/layouts/RootLayout.tsx` — `AppShell` + `ThemeToggle`
- `.env.example` — `VITE_API_BASE_URL` · `VITE_API_TIMEOUT_MS` · `VITE_API_RETRY_*`(앱 폴더의 `.env` 에 둔다)

### `apps/workbench`

백엔드 모듈을 눌러 보는 시각적 테스트 벤치(REST · SSE · WebSocket · 인증 · break-glass · 모듈 맵). 같은 백엔드 엔드포인트를 그대로 부른다.

- `GET /hello`, `GET /examples/items`, `POST /examples/items`, `POST /examples/jobs`, `POST /auth/login`, `GET /auth/me`(bearer/dev-login/break-glass)
- `GET /notifications/sse?topic=demo`(fetch streaming) · `/ws/notifications`(STOMP). WebSocket 인증을 켠 백엔드는 `auth.login` 으로 받은 bearer token 이 필요하고 dev-login 헤더는 REST/SSE 전용
- `POST /skeleton/notifications` 로 publish 한 뒤 SSE/WebSocket 수신 확인, 요청/응답/status/header trace 를 화면 로그로
- SSE · WebSocket 연결은 `@skeleton/realtime` 훅이 맡고, 화면 로그 변환은 `src/modules/workbench/realtimeExchanges.ts`
- `/packages` — 새 패키지 예제 화면(탭 하나에 패키지 하나): `notifications`(받은편지함 + SSE 로 안 읽은 수) · `storage`(서버/클라이언트 검증) · `payment`(라우팅 확인) · `captcha-turnstile`(테스트 키) · `auth` 소셜 · `ui` 새 부품. `src/modules/demos/`

## 백엔드 연결

- 개발 시 기본값은 `/api/v1/*` 요청을 Vite dev 서버가 `http://localhost:8080` (Kotlin 백엔드)로 proxy(각 앱 `vite.config.ts`)
- 백엔드를 다른 포트로 띄웠다면 `API_PROXY_TARGET=http://localhost:<port> pnpm dev`(Vite proxy 의 목적지, 기본 8080 — CORS 가 필요 없다)
- CORS 를 직접 검증할 때는 `VITE_API_BASE_URL=http://localhost:<port>/api/v1` 로 실행
- 프로덕션에선 Caddy 가 프론트 정적 번들 + `/api/v1/*` 백엔드 프록시를 같은 origin 으로 합침 → **CORS 불필요**. 컨테이너 하나로 올리려면(Cloud Run 등) nginx 판 `deploy/nginx/`(`/api/` · `/ws/` 프록시, README 참고)
- `VITE_API_TIMEOUT_MS`, `VITE_API_RETRY_ATTEMPTS`, `VITE_API_RETRY_DELAY_MS` 로 timeout/retry 기본값을 조정

WebSocket URL 은 `VITE_API_BASE_URL` 에서 자동 파생된다. 예: `VITE_API_BASE_URL=http://localhost:18080/api/v1` → `ws://localhost:18080/ws/notifications`.

### 백엔드와 나란히 — 풀스택 한 줄 실행

백엔드(kotlin-skeleton 에서 찍은 프로젝트)와 프론트를 **같은 작업 폴더에 `api` · `web` 으로** 둔다. 백엔드의 `scripts/dev.sh` 가 DB(+ 로컬 S3) 컨테이너 → 백엔드 → 옆의 `../web` 의 `pnpm dev` 를 한 번에 띄우고 Ctrl-C 로 같이 내린다.

```
~/work/acme/
├── api/    # kotlin-skeleton/scripts/new-project.sh 로 찍은 것
└── web/    # react-skeleton/scripts/new-project.sh 로 찍은 것
```

```bash
cd ~/work/acme/api && scripts/dev.sh   # http://localhost:5173 (프론트) · :8080 (백엔드)
```

스타터 백엔드(`apps/api`)에는 시드 계정이 없다 — 화면에서 가입한다(`APP=sample scripts/dev.sh` 나 `scripts/dev-sample.sh` 로 샘플 백엔드를 띄우면 시드 `user@example.com` / `password` 로 로그인된다). 프론트 폴더가 다른 곳이면 `WEB_DIR=…`, 프론트 없이는 `WEB_DIR= scripts/dev.sh`.

## API 응답 규칙

- 단건: `client.value<T>('/path')` → 백엔드 `{ value, meta }` 에서 `value`
- 기본: `client.basic('/path')` → `{ meta }`
- 리스트: `client.list<T>('/path')` → `{ values, meta }` 에서 `values`
- 페이지: `client.page<T>('/path')` → `{ values, pagination, meta }` 전체
- 커서: `client.cursor<T>('/path')` → `{ values, cursor, meta }` 전체
- status/header/trace 까지: `client.response<TEnvelope>('/path')`

```ts
await apiClient.response<ApiValueResponse<OrderResponse>>('/orders', {
  method: 'POST',
  idempotencyKey: newIdempotencyKey(),
  traceId,
  json: { productId: 'prod-1' },
})
```

## 디자인 토큰 · 테마

- 색 · 그림자 · 서체 · **간격 · 모서리 · 글자 크기**는 `packages/tokens/tokens.json` 한 곳에서 정하고 `pnpm tokens` 가 `tokens.css` 를 만든다. 층은 셋: 원시(`--p-*`, 화면 CSS 에서 직접 쓰지 않음) → 의미(`--bg` · `--text` · `--teal` · `--space-md` · `--radius-md` · `--font-size-body` …) → 부품(`--button-radius` · `--card-bg` · `--overlay-backdrop` … — `@skeleton/ui` 부품 모양의 손잡이, 값을 바꿔 부품 모양을 정한다). 부품 토큰은 `@skeleton/ui` 부품에만 닿고, 기능 패키지(dashboard · rewards · marketing · payment · booking · video · preview 등)는 의미 토큰으로 직접 그린다(옮기는 건 후속).
- 화면 CSS · 인라인 style 에는 색 날값을 쓰지 않고 `var(--bg)` 처럼 의미 토큰만 쓴다 — 두 앱과 모든 패키지를 루트 `tests/` 가 막는다. `padding` · `margin` · `gap` · `border-radius` · `font-size` 의 px/rem/em 날값도 같다(`--space-*` · `--radius-*` · `--font-size-*`). **예외는 `apps/workbench` CSS 뿐**(540줄 — 옮기려면 `tests/support/layoutExempt.ts` 를 비운다).
- 라이트 + 다크. `<html data-theme="light|dark">`, 없거나 `system` 이면 OS 설정을 따른다. 토글은 `@skeleton/theme`, 저장은 `localStorage`.
- 프로젝트는 `tokens.json` 의 값만 바꿔 자기 색을 입힌다. 모든 글자/바탕 짝이 두 테마에서 WCAG AA 인지는 `pnpm test` 가 잰다.
- 규칙 · 토큰/테마 추가법 · 생성된 표: [`docs/design-tokens.md`](docs/design-tokens.md), 패키지 설명: [`packages/tokens/README.md`](packages/tokens/README.md)

## 경계 규칙 (테스트가 지킨다)

- 패키지는 서로를 **이름**(`@skeleton/<이름>`)으로만 부르고 barrel(`src/index.ts`)과 `exports` 에 적힌 하위 경로만 쓴다. `@skeleton/*/src/**` 딥 임포트 · 폴더를 벗어나는 상대 경로 · 앱 코드 import 는 ESLint(`eslint.config.js`) 와 `tests/workspace.test.ts` 가 막는다.
- 패키지에는 `import.meta.env` 도 모듈 전역 싱글턴도 없다. 환경변수 읽기와 인스턴스 만들기는 앱이 한다.
- 각 앱 · 패키지가 `package.json` 에 선언한 `@skeleton/*` 의존은 소스가 실제로 import 하는 것과 정확히 같아야 한다(= 지울 수 있다). 워크벤치가 아닌 앱(`starter` 와 거기서 찍은 앱)은 워크벤치 코드에 의존하지 않는다.

## 알려진 함정 — 빌드 · 테스트가 0% CPU 로 영원히 멈출 때

Vite 8 은 번들러로 rolldown 을 쓴다. 초기 버전(vite 8.0.x · rolldown 1.0.0-rc.x)에는 macOS 에서 `vite build` · `vitest run` · 개발 서버 기동이 **드물게 교착**으로 멈추는 결함이 있었다 — 모든 rolldown 워커 스레드가 `_pthread_cond_wait` 에서 자고 CPU 0%, 출력 없음, 끝나지 않는다(`sample <pid>` 로 보인다). 이 레포에서 `pnpm build` 가 약 8%(5/65) 멈췄고 vite 8.3.2 · rolldown 1.2.12 로 올린 뒤 재현되지 않아 **`vite ^8.3.2` 아래로 내리지 않는다**(CHANGELOG 에 측정).

그래도 같은 모양의 멈춤이 다시 생길 수 있어 가둬 둔다.

- `scripts/with-watchdog.mjs [--wall 초] [--idle 초] [--retries n] -- <명령>` — 한 시도가 `--wall` 을 넘기거나, `--idle` 동안 출력도 CPU 도 없으면 프로세스 그룹째 죽이고 다시 돈다(끊긴 경우만 — 스스로 실패한 명령은 재시도하지 않고 종료 코드를 그대로 준다. 재시도가 다 끝나면 124). 의존성 없음. `test-new-project.sh --full` 의 단계들과 `pnpm e2e:sample` 이 이것을 거친다.
- 손으로 돌릴 때: `node scripts/with-watchdog.mjs --wall 300 --retries 2 -- pnpm build`. macOS 에는 `timeout` 이 없다.
- `e2e:sample` 의 Vite 서버는 30초 안에 응답이 없으면 죽이고 새로 띄운다(최대 3번).

## 새 프로젝트를 GitHub Template 으로

이 레포는 **GitHub Template**. 새 프로젝트 시작:

1. GitHub 레포 페이지 → **Use this template**
2. 또는 `gh repo create <name> --template turong92/react-skeleton --private`
3. 쓰지 않을 앱 · 패키지는 `scripts/new-project.sh` 로 가려 찍거나(권장 — 위 「새 프로젝트 시작」), 폴더를 직접 지운다.

## Vite → Next.js 전환 고려 시

SSR/SEO 요구가 실제로 생긴 앱은 이 스켈레톤 대신 별도 `react-next-skeleton` 기반으로 시작. 기존 Vite 앱 강제 이주는 안 함. 배경/전환 비용 설명은 `homeserver/docs/SETUP.md` Step 9 참고.
