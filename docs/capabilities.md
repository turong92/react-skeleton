<!-- 생성물 — capabilities.json 에서 `pnpm capabilities` 가 만든다. 손으로 고치지 않는다 -->

# 기능 카탈로그 — react-skeleton

React + TypeScript + Vite 프런트 스켈레톤(pnpm 워크스페이스) — 새 프로젝트가 필요한 패키지만 골라 찍어 가는 부품 · 화면 틀 · 패키지 모음. 백엔드는 형제 레포 kotlin-skeleton.

정본은 `capabilities.json`(스키마 `docs/capabilities.schema.json`)이고 이 문서 · `llms.txt` 는 거기서 만든다. 항목마다 한 줄 요약 · 켜는 법 · 짝 백엔드 · 진입점 · 따라 할 스토리 · 쓰지 않는 경우 · 한국어/영어 키워드가 있다.

## 읽는 법

- **무엇이 필요하다는 말을 받으면** 아래 결정표에서 그 말(키워드)을 찾아 id · 명령 조각을 고른다. 표에 없으면 「전체 목록」의 키워드 열을 훑는다. 만들기 전에 이미 있는지 먼저 본다.
- 명령 조각은 카탈로그의 `stampFlag` · `backend` 에서 계산한 것이다. 한 줄로 합치는 완성된 예는 `docs/new-project-recipe.md`.

## new-project.sh 인터페이스

- react: `scripts/new-project.sh <target-dir> <name> [--packages a,b,c] [--ssr] [--without-storybook] [--with-workbench] [--with-sample] [--scope @acme]`
- kotlin: `scripts/new-project.sh <target-dir> <root-package> <config-prefix> <ClassPrefix> [--modules a,b,c] [--db postgresql|mysql] [--with-workbench] [--with-sample] [--dry-run]`
- 조각을 합치는 법: `--packages` 는 하나로 합치고(쉼표), 다른 옵션(`--ssr` · `--with-sample` · `--scope` …)은 그대로 덧붙인다. 의존으로 닫히는 패키지는 적지 않아도 따라온다.

## 필요한 것 → 고를 것

| 필요한 것 | 고를 것(id) | react `new-project.sh` 조각 | kotlin `new-project.sh` 조각 | 그래도 손으로 써야 하는 것 |
|---|---|---|---|---|
| 로그인 (이메일 · 비밀번호) · 로그인한 사람만 보는 화면 | `auth` | (기본 포함 — 덧붙일 것 없음) | (모듈 없음) | 기본 포함. 로그인 · 가입 · 메일 확인 · 비밀번호 재설정 · 계정 설정은 createAuthRoutes 한 번(account-lifecycle). 어떤 방법이 열려 있는지는 백엔드(GET /auth/methods)가 알려 준다. 화면의 모양은 Patterns/Auth/* 스토리를 보고 labels · 설정으로 맞춘다. |
| 소셜 로그인 (구글 · LINE · X · 카카오 · 네이버) | `social-login` | (기본 포함 — 덧붙일 것 없음) | `--modules auth-social-google` — `auth-social-google` \| `auth-social-kakao` \| `auth-social-naver` \| `auth-social-oidc` \| `auth-social-x` 중 고른다 | 백엔드가 켠 제공자와 공개 clientId 는 GET /auth/methods 가 알려 줘 로그인 화면에 버튼이, /auth/callback 라우트가 생긴다(백엔드가 clientId 를 모르면 VITE_SOCIAL_<제공자>_CLIENT_ID). clientSecret 은 백엔드 skeleton.auth-social.providers.* 에만. |
| 게시판 · 글쓰기 · 댓글 · 대댓글 · 공감(반응) | `board` | `--packages board` | `--modules board,board-jdbc` | 게시판 코드 만들기(운영자 API), 목록 · 상세 · 글쓰기 라우트(apps/sample 의 BoardPage · BoardPostPage · BoardFormPage 를 복사), 반응 라벨 · 아이콘 맵, 반응 종류는 백엔드 yml(skeleton.board.reaction.types). |
| 한 사람이 여러 닉네임(프로필)으로 글 · 댓글을 쓰고, 서로 같은 사람인 줄 모르게 (팬덤 · 익명 커뮤니티) | `board` + `author-profile` | `--packages board,author-profile` | `--modules board,board-jdbc,author-profile,author-profile-jdbc` | 백엔드에 author-profile 모듈을 끼우면(board 는 빈의 유무가 스위치) GET /boards/config 의 authorRequired 가 켜진다. 글쓰기 · 댓글 폼의 authorPicker 렌더 prop 에 <AuthorPicker {...args} api boardCode memory/> 를 꽂고, 설정 화면에 <AuthorProfileManager alsoInvalidate={[boardKeys.all]}/>, 로그아웃 때 memory.forget(). 전역 오류 토스트는 isAuthorProfileFormError 를 건너뛴다. 문구(ko/en)는 labels prop 으로 앱이 공급. |
| 사용자가 팀(워크스페이스)을 만들고 멤버를 두고 역할(소유자 · 관리자 · 멤버)로 나눠 쓰며, 앱 데이터가 그 팀 안에 묶인다 (팀 전환 · 소유권 이전 · 탈퇴) | `workspace` | `--packages workspace` | `--modules workspace,workspace-jdbc` | 백엔드에 workspace 모듈을 끼운다. 라우트 /w/:slug/* 를 <WorkspaceProvider api slug current onCanonicalSlug> 로 감싸 팀을 주소에서 읽고(탭마다 독립), 앱의 getAuthHeaders 에 createWorkspaceHeaders(current)() 를 합쳐 앱 데이터 요청에 X-Workspace-Id 를 싣는다. 머리줄에 WorkspaceSwitcher, 첫 화면은 pickLandingSlug 로 보내고, 설정에 WorkspaceSettings. 앱 데이터의 캐시 키에는 팀 id 를 넣는다. 문구(ko/en)는 labels prop 으로 앱이 공급. |
| 편집 화면 옆 미리보기 · 폰/태블릿/PC 로 크게 보기 | `preview` | `--packages preview` | (모듈 없음) | iframe 이면 앱 제어기를 PreviewFrameBridge 로 감싸 source={{ kind: 'frame', bridge }}, 같은 번들 화면이면 source={{ kind: 'render', content }}. 무대는 PreviewStage, 크게 보기는 PreviewViewer(as='dialog'), 보기 조건은 extra 로. |
| 알림 (종 · 목록 · 안 읽은 수) | `notifications` | `--packages notifications` | `--modules notification,notification-jdbc` | 헤더에 NotificationBell 배치와 알림 API 인스턴스(앱이 한 번 만든다). 알림을 만드는 쪽은 백엔드 코드(NotificationPublisher.publish). |
| 알림이 즉시 뜬다 (실시간) | `live-notifications` | `--packages notifications,realtime` | `--modules notification,notification-jdbc,notification-sse` — `notification-sse` \| `notification-websocket` 중 고른다 | 연결 훅 한 개(apps/sample/src/notifications/useLiveNotifications.ts 를 복사)와 백엔드의 SSE 또는 WebSocket 모듈 선택. |
| 탭을 닫아도 알림이 온다 (웹 푸시 · 브라우저 알림) | `push` | `--packages push` | `--modules notification-push,notification-push-jdbc,notification-webpush` | 서비스 워커(vite 플러그인 pushServiceWorker) · 권한 요청 UX(PushPrompt) · 구독 등록과 로그아웃 해지를 직접 짜야 하고, 백엔드는 notification-push(+ -jdbc) · notification-webpush 에 VAPID 키가 필요하다. |
| 다국어 (한국어 · 영어 전환) | `i18n` | `--packages i18n` | (모듈 없음) | 문구 사전(ko.ts · en.ts)과 부품 prop 에 t() 로 문구 넘기기, 헤더의 LanguageMenu 배치(apps/sample/src/i18n 을 복사). |
| 랜딩 페이지 + 검색 노출 | `landing-page` + `seo` | `--packages marketing,seo` | (모듈 없음) | 문구 · 이미지 · 요금제 데이터 · 푸터 링크, 라우트마다 handle.seo(제목 · 설명). 첫 HTML 노출이 중요하면 서버 렌더(다음 줄). |
| 서버 렌더링 (크롤러 · 링크 미리보기가 내용을 본다) | `app-starter-ssr` | `--ssr` | (모듈 없음) | 라우트마다 handle(제목 · 설명 · prefetch), 렌더 중 window · localStorage 금지, SITE_URL(공개 주소) — apps/starter-ssr/README.md. |
| 요금제 페이지 | `pricing-page` | `--packages marketing` | (모듈 없음) | 요금제 데이터(plans) · 통화 · 선택(onSelect) 이후의 결제 연결. |
| 이용약관 · 개인정보처리방침 | `legal-documents` | `--packages marketing` | (모듈 없음) | 법률 검토한 본문과 사실(facts) 채우기 — 템플릿은 법적 효력이 없다. |
| 쿠키 · 개인정보 동의 배너 | `cookie-consent` | `--packages marketing` | (모듈 없음) | 동의 범주 정의와 분석 스크립트를 동의에 따라 붙이는 코드(스켈레톤에는 추적 코드가 없다). |
| 404 · 500 · 점검 화면 | `error-pages` | `--packages marketing` | (모듈 없음) | 문구와 갈 곳 링크. SPA 는 HTTP 404 를 못 낸다. |
| 파일 업로드 (이미지 · 첨부) | `storage` | `--packages storage` | `--modules storage,storage-s3` | 업로더 인스턴스(검증 규칙을 백엔드와 같게)와 업로드 화면 조각(FilePicker + Progress + useUpload — apps/sample 의 AttachmentPanel). |
| 결제 (토스 · 스트라이프) | `payment` | `--packages payment` | `--modules payment,payment-jdbc,payment-toss` — `payment-toss` \| `payment-stripe` 중 고른다 | 결제 위젯(토스 SDK) · 주문/금액 검증 컨트롤러(백엔드 앱) · 성공/실패 리다이렉트 라우트(confirmRequestFromTossRedirect). 백엔드 모듈이 HTTP 를 열지 않는다. |
| 봇 방지 (캡차) | `captcha-turnstile` | `--packages captcha-turnstile` | (모듈 없음) | 가입 · 로그인 폼에 <Turnstile> 을 놓고 attachTurnstileToken 으로 요청에 붙인다. 검증은 백엔드. |
| 웹에서 광고를 보면 보상(포인트 · 1회 사용권)을 주는 보상형 광고 | `ads` | `--packages ads` | `--modules ads-web-rewarded,ads-web-rewarded-jdbc` | 앱 버튼에서 useRewardedAd(...).start() 를 부르고 <RewardedAdPrompt ad reward="…" /> 를 한 번 둔다. 광고 단위(adUnitPath)와 목적(purpose)은 앱이 정한다. rewarded 가 되면 앱이 자기 쿼리를 무효화한다. 로컬 · 시험은 loadGoogletag 에 createFakeGoogletag().loader 를 끼운다. 보상 처리(point 적립 / 1회용 토큰)와 하루 상한은 백엔드 설정이다. |
| 관리자 · 대시보드 · 목록 · 상세 · 폼 · 설정 화면 | `screen-patterns` | (기본 포함 — 덧붙일 것 없음) | (모듈 없음) | 기본 포함. 화면마다 가장 가까운 Pattern 을 복사하고 데이터 훅(TanStack Query)을 잇는다(apps/sample/src/notes 를 보고). |
| 다크 모드 · 테마 | `theme` | (기본 포함 — 덧붙일 것 없음) | (모듈 없음) | 기본 포함. 색 값은 tokens.json 에서. |
| 브랜드 색 · 간격 · 글자 크기 바꾸기 | `tokens` | (기본 포함 — 덧붙일 것 없음) | (모듈 없음) | 기본 포함. packages/tokens/tokens.json 만 고치고 pnpm tokens. |
| 시간대 · 날짜 표시 · 카운트다운 | `time` | (기본 포함 — 덧붙일 것 없음) | (모듈 없음) | 기본 포함. 달력 날짜(YYYY-MM-DD)는 formatDate, 순간은 formatInstant. |
| 백엔드 호출 · 에러 코드 · 멱등 키 | `api-client` | (기본 포함 — 덧붙일 것 없음) | (모듈 없음) | 기본 포함. 앱의 api/client.ts 한 곳에서 인스턴스를 만든다. |
| 서버가 밀어 주는 실시간 연결만 (SSE · WebSocket 클라이언트) | `realtime` | `--packages realtime` | `--modules notification-sse` — `notification-sse` \| `notification-websocket` 중 고른다 | 연결 훅을 앱이 만든다(apps/sample/src/notifications/useLiveNotifications.ts 참고). 보내는 쪽은 백엔드 notification-sse 또는 notification-websocket. |
| 공개 페이지 부품 (Hero · 기능 · FAQ · 후기 · 푸터) | `marketing` | `--packages marketing` | (모듈 없음) | 문구 · 이미지 · 링크는 프로젝트가 채운다 — 한 장으로 묶인 Pattern 은 랜딩 · 요금제 · 약관 · 404 행. |
| 화면 부품 (버튼 · 입력 · 표 · 모달 · 탭 · 날짜 선택) | `ui` | (기본 포함 — 덧붙일 것 없음) | (모듈 없음) | 기본 포함. 쓰기 전에 docs/ui-catalog.md 에서 그 부품의 스토리를 읽고 같은 사용법으로 쓴다. 날 요소를 쓰지 않는다. |
| 참조 앱을 같이 가져가서 보고 따라 하기 | `app-sample` | `--with-sample` | `--modules alert-jdbc,api-key,api-key-jdbc,auth-magic-link,auth-mfa,auth-mfa-jdbc,auth-social-apple,auth-social-google,auth-social-kakao,auth-social-naver,auth-social-oidc,auth-social-x,auth-web-handoff,author-profile,author-profile-jdbc,authz,authz-jdbc,badge,badge-jdbc,board,board-jdbc,booking,booking-jdbc,campaign,campaign-jdbc,catalog,catalog-jdbc,coupon,coupon-jdbc,crypto,dashboard,dashboard-cloudflare,dashboard-ga,dashboard-jdbc,idempotency-jdbc,inquiry,inquiry-jdbc,inquiry-read,json,moderation,moderation-jdbc,notification,notification-broadcast,notification-broadcast-jdbc,notification-fcm,notification-jdbc,notification-legal,notification-push,notification-push-jdbc,notification-push-legal,notification-sse,notification-webpush,payment,payment-appstore,payment-googleplay,payment-iap,payment-jdbc,payment-kakaopay,payment-naverpay,payment-paddle,payment-toss,point,point-jdbc,redis-core,review,review-jdbc,reward,reward-jdbc,scheduler,search,search-jdbc,storage,storage-image,storage-image-imageio,storage-image-jdbc,storage-s3,user-block,user-block-jdbc,video,video-jdbc,waiting-room,waiting-room-jdbc,workspace,workspace-jdbc` | 샘플은 참조다 — 쓰지 않을 화면은 지운다. 백엔드는 kotlin-skeleton apps/sample 과 짝. |
| 백엔드 모듈을 눌러 보는 확인 벤치 | `app-workbench` | `--with-workbench` | `--modules admin-access-cloudflare,admin-service-caller,admin-service-relay,ads-admob,ads-web-rewarded,ads-web-rewarded-jdbc,ai,ai-anthropic,ai-gemini,ai-usage-jdbc,alert-jdbc,api-key,api-key-jdbc,app-control,app-control-jdbc,async,async-notification,audit-jdbc,auth-magic-link,auth-mfa,auth-mfa-jdbc,auth-social-apple,auth-social-google,auth-social-kakao,auth-social-naver,auth-social-oidc,auth-social-x,auth-web-handoff,author-profile,author-profile-jdbc,authz,authz-jdbc,badge,badge-jdbc,board,board-jdbc,booking,booking-jdbc,campaign,campaign-jdbc,catalog,catalog-jdbc,config-aws-ssm,coupon,coupon-jdbc,crypto,dashboard,dashboard-cloudflare,dashboard-ga,dashboard-jdbc,event-kafka,follow,follow-jdbc,idempotency-jdbc,inquiry,inquiry-jdbc,inquiry-read,job-queue-wake-cloudtasks,json,moderation,moderation-jdbc,notification,notification-broadcast,notification-broadcast-jdbc,notification-fcm,notification-jdbc,notification-legal,notification-push,notification-push-jdbc,notification-push-legal,notification-scheduled,notification-scheduled-jdbc,notification-slack,notification-sse,notification-webpush,notification-websocket,payment,payment-appstore,payment-danal,payment-googleplay,payment-iap,payment-jdbc,payment-kakaopay,payment-naverpay,payment-paddle,payment-portone,payment-portone-v1,payment-stripe,payment-toss,persistence-jpa,point,point-jdbc,redis-cache,redis-core,redis-lock,redis-rate-limit,request-routing,request-routing-jdbc,review,review-jdbc,reward,reward-jdbc,scheduler,screening,screening-jdbc,search,search-jdbc,storage,storage-image,storage-image-ffmpeg,storage-image-imageio,storage-image-imgproxy,storage-image-jdbc,storage-image-pdfbox,storage-s3,tagging,tagging-jdbc,user-block,user-block-jdbc,video,video-cloudrun,video-jdbc,waiting-room,waiting-room-jdbc,workspace,workspace-jdbc` | 복사 대상이 아니다 — 백엔드 개발자가 모듈을 눈으로 확인하는 용도. |
| 회원가입 · 이메일 인증 · 비밀번호 재설정 · 계정 설정(비밀번호 · 이메일 · 세션 · 삭제) | `auth` + `account-lifecycle` + `session-refresh` | (기본 포함 — 덧붙일 것 없음) | (모듈 없음) | 백엔드는 account · auth-session(+ -jdbc) 모듈과 메일(notification-mail) · 링크 주소 설정. 프런트는 createAuthRoutes 한 번(apps/starter 의 auth/routes.tsx 를 따른다), 켜는 로그인 방법은 백엔드가 알려 준다(고정하려면 new-project.sh --auth-methods 또는 VITE_AUTH_METHODS), 문구는 labels(koAuthLabels). |
| 이메일 링크(매직링크) 로그인 | `magic-link-login` | (기본 포함 — 덧붙일 것 없음) | `--modules auth-magic-link` | 백엔드 auth-magic-link + 메일. 로그인 화면의 링크 버튼 · /magic-link 도착 화면은 백엔드가 그 방법을 열었을 때(GET /auth/methods)만 보인다. |
| 운영자 계정 관리 표 (검색 · 정지 · 복구 · 역할) | `account-admin` | (기본 포함 — 덧붙일 것 없음) | (모듈 없음) | 백엔드 skeleton.account.admin.enabled=true. 프런트는 apps/sample 의 AdminAccountsPage 와 RequirePermission 라우트를 복사한다. |
| 출석 · 친구초대 이벤트, 쿠폰함, 포인트 (사용자 화면) | `rewards` | `--packages rewards` | (모듈 없음) | 백엔드 campaign · coupon · point 모듈을 붙인 갈래만 쓴다(skeleton.<module>.* 설정). 프런트는 createRewardsApi(apiClient) 한 줄 + AttendanceCard · CouponWallet · PointBalance 를 라우트에 놓고, 가입 화면 근처에서 useReferralCapture 를 한 번 부른다. |
| 관리자 대시보드 (방문 · 가입 · 매출 · 퍼널 · 순위) | `admin-dashboard` | `--packages dashboard` | `--modules dashboard,dashboard-jdbc` | 백엔드 skeleton.dashboard.admin.enabled=true(Cloudflare · GA 는 키를 넣은 만큼). 프런트는 apps/sample 의 AdminDashboardPage 와 RequirePermission('dashboard.read') 라우트를 복사한다. |
| 리뷰 · 별점 (상품 후기 · 평균 별점 · 구매 인증 · 포토 리뷰 · 도움돼요 · 신고) | `reviews` | `--packages reviews` | `--modules review,review-jdbc` | 백엔드 review + review-jdbc 를 붙이고(skeleton.review.http.* · 대상 종류와 ReviewTargets 는 앱이 준다) 프런트는 Packages/reviews/ReviewsPage 스토리를 복사한다: useReviewFilters 한 벌을 ReviewSummary 와 ReviewList 에 건네고, summary.canWrite 면 ReviewForm 아니면 writeBlockedMessage. 사진 칸은 renderPhotos 에 @skeleton/storage 업로더를 꽂는다. 구매 인증은 앱이 결제 이벤트에서 서버의 구매 신호를 넣는다. |
| 전문 검색 (머리말 검색창 · 결과 화면 · 일치한 글자 강조 · 종류별 거르기) | `search` | `--packages search` | `--modules search,search-jdbc` | 백엔드 search + search-jdbc 를 붙이고(skeleton.search.http.* · 문서는 catalog 나 앱이 SearchIndexer 로 밀어 넣는다) 프런트는 apps/sample 의 HeaderSearch(SearchBox → /search?q=)와 SearchPage(SearchResults + describe: 종류 → {label, href(id)} + renderLink 로 라우터 링크)를 복사한다. 검색은 로그인한 사람만(서버 기본). |
| 문의 · 의견 받기 · 도움말 (질문 · 기능 제안 · 오류 신고 · 자주 묻는 질문 · 고객센터) | `inquiry` | `--packages inquiry` | `--modules inquiry` | 백엔드 inquiry + inquiry-jdbc 를 붙이고(skeleton.inquiry.* · 운영자 목록은 skeleton.inquiry.admin.enabled) 프런트는 apps/sample 의 HelpPage(FaqList + ContactForm)를 복사한다: 문항은 앱이 sections 로 주고, 로그인하지 않은 사람에게 서버가 사람 확인을 켰다면 captcha 에 @skeleton/captcha-turnstile 의 useTurnstileToken + Turnstile 을 꽂는다. 「잘 받았어요」 화면과 개인정보 고지는 앱이 정한다. |
| 재배포 없이 끄고 켜기 — 점검 모드 · 기능 스위치(킬 스위치) · 강제 업데이트 · 새 버전 안내 | `app-control` | `--packages app-control` | `--modules app-control` | 백엔드 app-control + app-control-jdbc 를 붙이고(skeleton.app-control.enabled · 클라이언트 설정은 …config.enabled · 운영은 …admin.enabled) 프런트는 앱 맨 위를 AppControlGate 로 감싼다(appVersion 은 빌드 때 넣는 상수). 스위치는 useFeature(api, key) 로 읽는다 — 운영자가 클라이언트에 보이기로 한 것만 온다. 웹의 「새 버전」은 배포 스크립트가 platforms/web 의 recommendedVersion 을 한 번 올린다. 모바일은 flutter-skeleton 의 app-control. |
| 대기열 · 가상 대기실 (오픈 때 몰리는 접속을 앞에서 줄 세우기 · 순번 · 선착순 · 티켓팅) | `waiting-room` | `--packages waiting-room` | `--modules waiting-room` | 백엔드 waiting-room + waiting-room-jdbc 를 붙이고(skeleton.waiting-room.http.enabled · 운영은 …admin.enabled · 토큰 키 SKELETON_WAITING_ROOM_TOKEN_KEYS_*) 프런트는 줄이 필요한 페이지를 WaitingRoomGate 로 감싸거나(페이지 앞 문) 버튼 핸들러에서 useWaitingRoom(id).enter() 를 기다린다(버튼 앞 문). 입장권은 입장권이 필요한 요청마다 createEntryHeaders 로 보낸다. 줄은 로그인한 사람만 선다. |
| 영상 올리기 · 재생 (동영상 업로드 · 큰 파일 이어 올리기 · 영상 스트리밍 · 화질 선택 · 비공개 영상) | `video` | `--packages video` | `--modules storage,storage-s3,video,video-jdbc` | 백엔드 storage + storage-s3 + video + video-jdbc 를 붙이고(skeleton.video.enabled · 비공개 재생 토큰 비밀 SKELETON_VIDEO_PLAYBACK_SECRET · 저장소 CORS 에 PUT / GET / ExposeHeaders: ETag · 변환 일꾼 apps/video-worker 를 따로 띄운다) 프런트는 createVideoApi(apiClient) 로 VideoUploadField(올리기 칸, QueryClientProvider 안) 와 VideoPlayer(api.playback(id) 의 응답을 grant 로) 를 놓는다. 영상마다 공개 / 비공개는 올릴 때 앱이 정해 넘긴다. 비공개는 refreshGrant 에 api.playback(id) 를 다시 부르는 함수를 준다. |
| 좌석 지정 예약 · 공연 예매 · 자리 고르기 (배치도에서 자리 찍기 · 선착순 · 점유 후 결제) | `booking` + `waiting-room` | `--packages booking,waiting-room` | `--modules booking,waiting-room` | 백엔드 booking + booking-jdbc(+ 대기실 waiting-room, 결제 payment, 여러 대면 redis-core)를 붙이고(skeleton.booking.http.enabled · 운영은 …admin.enabled) 프런트는 대기실을 단 풀이면 WaitingRoomGate 안에 SeatBooking 을 둔다. 결제는 renderPayment 에서 앱이 @skeleton/payment 결제창을 끼운다(주문 itemType "booking" · itemRef holdId · Idempotency-Key). 흐름의 로그인 헤더는 sse 옵션에 넘긴다. |
| 약관 · 개인정보 동의 (가입 체크박스 · 새 판 재동의 · 선택 동의 철회) — 문서와 동의 기록은 서버가 쥔다 | `legal` | (기본 포함 — 덧붙일 것 없음) | (모듈 없음) | 백엔드 스타터는 legal 을 켠다(문서는 TEMPLATE — stage · prod 는 자기 문서가 있어야 기동). 프런트는 createLegalApi + createReconsentController(api-client 의 recoverForbidden 에 꽂는다) + <ReconsentGate> 를 앱 맨 위에, 가입 라우트의 signUp.renderConsents 에 <SignUpConsents>, 설정에 <ConsentSettings>. 서버 없이 정적 약관만이면 legal-documents(marketing). |
| 태그 달기 · 태그로 거르기 (정해 둔 목록에서 고르기) | `tagging` | `--packages tagging` | `--modules tagging,tagging-jdbc` | 백엔드 tagging + tagging-jdbc 의 설정에 종류 · 묶음 · 태그를 적고, 프런트는 createTagsApi(apiClient).groups(kind) 로 받은 묶음을 <TagPicker> 에 준다. 저장과 거른 목록은 앱의 API 가 코드 배열로 주고받는다. |
| 팔로우 · 새 글 알림 (사람 · 글 묶음 · 채널) | `follow` | `--packages follow` | `--modules follow,follow-jdbc` | 백엔드 follow + follow-jdbc 에 앱이 FollowTargetSource 를 구현하고 상세 응답에 내 팔로우 상태를 싣는다. 프런트는 useFollow(api, { kind, id, accountId, state, onChange }) 의 답을 <FollowButton> 과 <FollowAlertToggle> 에 같이 넘긴다. 조회 키에 계정 id 를 넣는다. |
| 신고 처리 운영 화면 (신고 대기열 · 인정 · 기각 · 대상 가리기 · 풀기) | `moderation` | `--packages moderation` | `--modules moderation,moderation-jdbc` | 백엔드 moderation(+ moderation-jdbc)에 skeleton.moderation.admin.enabled=true 를 켜고, 프런트는 @skeleton/moderation/admin 의 createModerationAdminApi(apiClient) + <AdminModerationQueue> · <AdminModerationTargets> 를 운영 화면에 둔다. 단추는 can(key) 로 숨기고 검사는 서버가 한다. 사용자 쪽 신고 단추는 앱이 만든다. |
| 금칙어 사전 운영 화면 (낱말 더하기 · 빼기 · 걸린 횟수 · 거절 기록) | `screening` | `--packages screening` | `--modules screening,screening-jdbc` | 백엔드 screening 에 skeleton.screening.admin.enabled=true 를 켜고, 프런트는 @skeleton/screening/admin 의 createScreeningAdminApi(apiClient) + <AdminScreeningTerms> · <AdminScreeningStats> · <AdminScreeningRejections> 를 운영 화면에 둔다. 단추는 can(key) 로 숨기고 검사는 서버가 한다. |
| 문의 · 작업 큐 운영 화면 (문의 읽기 · 답장 · 이메일 열람 / 멎은 작업 다시 시도) | `inquiry` + `job-queue` | `--packages inquiry,job-queue` | `--modules inquiry` | 프런트는 @skeleton/inquiry/admin 의 <AdminInquiries> · <AdminInquiryDetail> 과 @skeleton/job-queue/admin 의 <AdminJobs> · <AdminJobDetail> 에 InquiryAdminApi · JobAdminApi 를 채워 운영 화면에 둔다(경로 · 조회는 앱 몫, 서버의 job-queue-jdbc 는 JobAdmin 서비스만). 답장 · 다시 시도 단추는 can / canRetry 로 숨기고 판정은 서버가 한다. |

## 전체 목록

### 패키지 (`packages/*`)

| id | 무엇을 주는가 | 켜는 법 | 백엔드 | 상태 | 키워드 (ko / en) |
|---|---|---|---|---|---|
| `api-client` | 백엔드 REST 호출 한 곳 — 응답 envelope 벗기기 · 표준 에러(ApiRequestError · 에러 코드) · traceparent · 멱등 키 · 서버 시각 연결점을 갖춘 클라이언트. 사용자 기기의 오류(ErrorBoundary · window 오류 · 처리 안 된 거절)를 마지막 요청 traceId · 화면 경로 · 앱 버전과 함께 백엔드 alert 모듈로 보내는 보고처(createErrorReporter, 기본 꺼짐, 나중에 Sentry 로 교체 가능). | 항상 | platform | stable | API 호출, 백엔드 연결, 에러 처리, 에러 코드, 멱등 키, traceId / api client, rest, http client, error codes, idempotency key, trace id |
| `app-control` | 재배포 없이 끄고 켜기 — 점검 모드 · 기능 스위치 · 최소 버전. 앱 맨 위의 AppControlGate 가 점검 중이면 점검 화면(안내 문구 · 끝 예정), 최소 버전 미만이면 닫을 수 없는 새로고침 화면, 권장 버전 미만이면 닫을 수 있는 띠를 보이고 아니면 그대로 children. useFeature(api, key) 로 운영자가 클라이언트에 보이기로 한 스위치를 읽는다. 창에 돌아오면 다시 읽고 점검 중엔 풀릴 때까지 주기적으로 읽는다. 버전은 숫자 칸으로 비교한다(1.10 > 1.9). 설정을 못 읽어도 막지 않는다. 선택 내보내기 @skeleton/app-control/admin 은 운영자 화면 — AppControlAdmin(스위치 켜고 끄기 · 새 스위치 · 점검 모드 안내 문구와 끝 예정 · 플랫폼별 최소 · 권장 버전 · 스토어 주소)과 createAppControlAdminApi(기준 경로 주입). 단추는 can(key) 로 숨긴다(보기 app-control.read · 바꾸기 app-control.write). | --packages app-control | app-control | experimental | 점검 모드, 점검 화면, 기능 스위치, 기능 플래그, 강제 업데이트, 최소 버전 / maintenance mode, maintenance page, feature flag, feature toggle, kill switch, force update |
| `auth` | 로그인 · 계정 수명주기 — 토큰 갱신(401 → 갱신 한 번 → 재시도, 회전 안전 · 탭 락) · 가입(닉네임 칸: 끔 · 선택 · 필수) · 메일 인증 · 비밀번호 재설정 · 링크 로그인 · 소셜 · 계정 설정(비밀번호 · 계정 이메일 · 연락받을 이메일 · 로그인 수단 · 세션 · 삭제) · 이메일을 필수로 켠 앱의 「이메일을 등록해 주세요」 전면 화면(주소 없는 계정이 앱 대신 본다 — 받는 시점은 로그인 직후 또는 쓰기 때, 쓰기 때는 `useEmailBeforeWrite` 와 「나중에 하기」) · 로그인 아이디(서버가 켠 앱만 — 가입의 아이디 칸과 실시간 확인 · 「아이디 또는 이메일」 로그인 · 아이디 찾기 `/forgot-id` · 아이디 없는 계정의 「아이디를 정해 주세요」 막 · 설정의 아이디 줄 · 관리자 표의 아이디 열과 찾기, 키가 없으면 화면은 예전 그대로) · 탈퇴 유예 중 로그인의 「탈퇴를 취소할까요?」 화면과 라우트 한 벌, 방법은 설정으로 켜고 끈다. | 항상 | auth | stable | 로그인, 로그아웃, 인증, 토큰, JWT, 보호 라우트 / login, logout, auth, authentication, jwt, token |
| `realtime` | 서버가 밀어 주는 실시간 연결 — SSE(탭 숨김 일시정지 · 유휴 감시 · 재연결)와 STOMP WebSocket 알림 클라이언트. | --packages realtime | (경로만) | stable | 실시간, 실시간 알림, SSE, 웹소켓, 푸시, 연결 유지 / realtime, sse, server-sent events, websocket, stomp, push |
| `i18n` | 화면 문구 다국어 — ICU 메시지 · 브라우저 언어 감지/저장 · 지연 로딩 사전 · useT() · 사전 짝 맞춤 테스트 도구. | --packages i18n | — | stable | 다국어, 번역, 언어 전환, 한국어 영어, 국제화, 로케일 / i18n, internationalization, localization, translation, locale, multi-language |
| `notifications` | 알림 받은편지함 — 목록 · 안 읽은 수(전용 엔드포인트) · 읽음/모두 읽음 · 묶인 줄의 수 · 링크로 이동 · 종류별 끄기(NotificationPreferences) · 실시간 이벤트로 캐시 갱신, NotificationBell/List 부품과 TanStack Query 훅. | --packages notifications | notification, notification-jdbc | stable | 알림, 알림 목록, 알림 종, 안 읽은 알림, 읽음 처리, 받은편지함 / notifications, inbox, notification bell, unread count, mark as read, mute notifications |
| `moderation` | 신고 운영 화면(선택 내보내기 @skeleton/moderation/admin) — 신고 대기열(대상 · 신고 수 · 사유별 수 · 신고 때 본문 사본 · 인정 · 기각) · 대상 목록(상태로 거르기 · 가리기 · 풀기, 되살릴 수 없으면 풀기 막힘 · 409 안내) · 커서 더 보기. 단추는 can(key) 로 숨긴다(보기 moderation.read · 누르기 moderation.manage). API 기준 경로를 주입해 어드민이 앱별 접두사를 붙여 쓴다. | --packages moderation | moderation, moderation-jdbc | experimental | 신고 관리, 신고 대기열, 콘텐츠 숨김, 신고 처리, 운영자 숨기기 / moderation, report queue, content reports, hide content, admin moderation |
| `tagging` | 앱 설정이 정한 목록에서 고르는 태그 — createTagsApi(GET /tags/{kind}) · TagPicker(묶음별 알약, 값은 코드 배열, 상한에 닿으면 나머지를 못 누르고 이유를 말함, 목록에서 빠진 옛 코드는 다음에 고를 때 빠짐) · knownTagCodes(저장 직전에 옛 코드 거르기) · TagList(달린 태그, 링크는 앱의 renderLink) · TagFilter(한 줄에서 하나로 거르기). | --packages tagging | tagging, tagging-jdbc | experimental | 태그, 태그 고르기, 태그 필터, 주제 분류, 장르 태그 / tags, tag picker, tag filter, taxonomy, topics |
| `follow` | 대상(사람 · 글 묶음 · 채널) 팔로우와 대상별 알림 — createFollowsApi(/follows) · useFollow(누르면 바로 바뀌고 실패하면 되돌림, 연달아 눌러도 마지막 뜻, 계정마다 따로) · FollowButton(aria-pressed, 로그인 전 할 일은 prop) · FollowAlertToggle(팔로우 중일 때만). | --packages follow | follow, follow-jdbc | experimental | 팔로우, 구독 버튼, 작가 팔로우, 새 글 알림, 알림 켜기 / follow, follow button, subscribe to author, new post alerts, following list |
| `push` | 웹 푸시 — 앱 안 띠(PushPrompt, 「나중에」 14일) 뒤 클릭 안에서만 권한을 묻고 구독 · 서버 등록(usePush), 로그인 뒤 · 창이 보일 때 구독 다시 맞추기(usePushSync, 키가 바뀌면 재구독 · 권한이 거절로 바뀌면 기기 삭제), 로그아웃 직전 해지(unregisterPush), 설정 칸(PushSettings — 이 기기 스위치 · 거절됨 · 홈 화면 추가 필요 · 미지원 안내 · 시험 알림 · 내 다른 기기 표 · 종류별 푸시 스위치). 서비스 워커는 Vite 플러그인 pushServiceWorker(@skeleton/push/vite)가 낸다. 광고성 푸시를 보내는 앱은 광고 수신 동의 칸(@skeleton/push/advertising 의 AdvertisingSettings — 광고 · 야간(21~08시) 따로, 미리 체크 없음, 야간은 광고 동의 없이는 잠김, 2년 재확인 띠, 철회 확인; @skeleton/legal 의존)을 PushSettings 아래에 둔다. | --packages push | notification-push, notification-push-jdbc, notification-webpush | experimental | 푸시 알림, 웹 푸시, 브라우저 알림, 알림 권한, 알림 받기, 서비스 워커 / push notifications, web push, browser notifications, notification permission, service worker, push subscription |
| `rewards` | 보상 사용자 화면 — 출석 카드 · 친구초대 카드(링크의 ?ref= 를 보관했다가 로그인 뒤 한 번 claim) · 초대 현황 표 · 초대 코드 직접 입력 · 쿠폰함과 코드 등록 · 결제 때 쿠폰 고르기 · 포인트 잔액과 내역 · 내 배지 선반과 프로필 배지 줄(로그인 없이). 백엔드가 붙인 갈래(badge · campaign · coupon · point)만 골라 쓴다. | --packages rewards | (경로만) | experimental | 출석, 출석 체크, 친구 초대, 초대 코드, 쿠폰, 쿠폰함 / rewards, attendance, check-in, referral, invite friends, coupon |
| `reviews` | 리뷰 · 평점 — 아무 대상(종류 + id)에 별점 1~5 · 본문 · 사진 리뷰. 별점 표시(「5점 만점에 4.3점」)와 고르기(라디오 묶음 · 화살표 키) · 평균 + 분포 막대(누르면 그 별점으로 거름) · 정렬 · 거르기 칩(구매 인증 · 사진) · 쪽 이동 · 구매 인증 배지 · 도움돼요 · 신고 대화상자 · 운영자가 숨긴 내 리뷰 안내 · 운영자 답글 · 쓰기/고치기 폼(사진 칸은 renderPhotos 로 앱이 storage 를 꽂는다) · 쓸 수 없는 까닭 문구(구매한 분만 · 이미 씀 · 숨겨져 잠김 · 로그인). 작성자는 이름#꼬리표만 - 계정 id 는 응답에도 화면에도 없다. | --packages reviews | review, review-jdbc | experimental | 리뷰, 후기, 별점, 평점, 평균 별점, 구매 인증 / reviews, ratings, star rating, rating distribution, verified purchase, helpful |
| `inquiry` | 문의 · 의견 받기 — 한 줄 폼 ContactForm(종류 하나 고르기 · 내용 10~2000자 · 답장 받을 이메일(선택) · 앱이 꽂는 사람 확인 위젯 · 고지 자리) · useInquiryForm(상태 · 검증 · 전송, 문구를 모른다) · FaqList(자주 묻는 질문 접기 목록, 질문 · 답은 앱이 준다). 로그인 없이도 보내고 로그인했으면 계정이 붙는다. 「잘 받았어요」 화면 · 문항 · 개인정보 고지는 앱의 몫. 운영자 화면은 선택 내보내기 @skeleton/inquiry/admin — AdminInquiries(상태로 거르는 목록 · 쪽) · AdminInquiryDetail(본문 · 가린 이메일을 「보기」로 열람 · 답장 · 처리 표시, can('inquiry.handle')). | --packages inquiry | inquiry | experimental | 문의, 문의하기, 의견 보내기, 피드백, 기능 제안, 오류 신고 / inquiry, contact form, feedback, feature request, bug report, faq |
| `job-queue` | 작업 큐 운영 화면(선택 내보내기 @skeleton/job-queue/admin) — AdminJobs(상태 · 종류로 거르는 목록 · 쪽) · AdminJobDetail(시도 횟수 · 마지막 오류 · 멎은 DEAD 작업 다시 시도). 데이터는 JobAdminApi(list · get · retry)로 받는다 - 경로 · HTTP 는 앱이 채운다. payload 는 개인정보가 섞일 수 있어 싣지 않는다. | --packages job-queue | job-queue-jdbc | experimental | 작업 큐, 작업 큐 운영, 다시 시도, 실패한 작업, 잡 큐 / job queue, background jobs, dead jobs, retry job, admin jobs |
| `waiting-room` | 대기열(가상 대기실) — 오픈 전 줄 · 오픈 순간 무작위 섞기 · 그 뒤 온 순서로 줄을 세워 입장권을 받은 사람만 들여보내는 화면. WaitingRoomGate(페이지 앞 문: 입장하기 전엔 대기 화면, 입장하면 children) · useWaitingRoom(id).enter()(버튼 앞 문: 입장권을 기다렸다 돌려준다) · WaitingScreen(오픈 카운트다운 · 「내 앞에 N명」 · 예상 시간 · 진행 막대 · 「새로고침해도 순서는 그대로예요」) · createEntryHeaders(입장권을 X-Entry-Token 으로). 서버가 정한 간격으로 묻고 순번표는 새로고침해도 유지된다. 운영은 @skeleton/waiting-room/admin 의 AdminWaitingRoom(분당 입장 수 · 멈춤 / 다시 시작 · 닫기 · 5초 갱신 현황). 로그인한 사람만 줄을 선다. | --packages waiting-room | waiting-room | experimental | 대기열, 대기실, 가상 대기실, 줄 서기, 오픈 전 줄, 순번 / waiting room, queue, virtual queue, line, pre-queue, queue position |
| `booking` | 좌석 지정 예약(공연 · 수업 자리 고르기) — SeatMap(구역 → 열 → 번호 배치도, 선택 가능 · 내 자리 · 선택 불가) · useSeatFeed(SSE 사건 + 스냅샷을 자리별 버전 v 로 맞춘다, 다시 붙으면 스냅샷을 다시 읽고 heldUntil 이 지나면 스스로 열림, 끊긴 동안 「다시 연결하는 중」) · 누르면 잡기 / 다시 누르면 놓기 / 남이 잡은 자리는 바로 선택 불가 · HoldPanel(남은 시간 · 금액 · 무료 확정 또는 결제하기 · 나가기) · SeatBooking(한 벌) · MyBookings. 결제를 시작하면 자리를 고정하고 결제창은 앱이 renderPayment 로 끼운다(@skeleton/payment 와 서로 import 하지 않는다). 대기실을 단 풀은 @skeleton/waiting-room 의 입장권을 헤더로 보낸다. 운영은 @skeleton/booking/admin 의 AdminBookingPools(풀 만들기 · 자리 범위로 넣기 · 막기 / 풀기 · 멈춤 · 현황). | --packages booking | booking | experimental | 좌석 예약, 좌석 선택, 자리 고르기, 배치도, 좌석 배치도, 공연 예매 / seat booking, seat map, seat selection, reservation, ticket booking, hold seats |
| `video` | 영상 올리기 · 재생 — 큰 영상을 브라우저에서 저장소로 직접 올리고(조각 동시 올리기 · 실패한 조각만 다시 · 새로 고침 뒤 이어 올리기) 서버가 만드는 동안의 단계를 보인다. VideoUploadField(올리는 중 % → 준비 중 n% → 재생 가능 → 「다른 기기용 판 준비 중」 → 끝 / 실패 사유 문구 / 올리다 만 줄 안내 / 지우기) · useVideos(만드는 중이면 3초 폴링) · uploadVideo · VideoPlayer(포스터 + 재생 단추, 마스터 → 원본 단 → 호환 단 순서, 화질 칩 자동 / 720p / 원본, 네이티브 HLS 가 없으면 hls.js light 를 누를 때 지연 로드, 비공개 토큰이 끝나면 새 재생 허가로 같은 시각에서 이어 보기, 내려받기 단추 없음, 소리 판이 있으면 「영상 / 노래」 전환(노래 모드는 영상 조각을 받지 않고 같은 시각으로 잇는다 · 소리 판 실패 시 영상으로 복귀) · 화면이 꺼지면 자동으로 소리만(autoAudioWhenHidden) · 잠금화면 / 알림 / 이어폰 단추(Media Session, 이전 · 다음 또는 ±10초) · 전체 화면, 서버 허가 없이 같은 출처 주소 묶음(PlayerSource)으로도 재생, 재생 대기열이 엮는 onEnded · onPrevious · onNext). 재생 대기열 · 작은 재생기(PlayQueueProvider · usePlayQueue(currentIndex · 음량 volume / muted / canSetVolume) · MiniPlayer · QueueProgress / useQueueProgress 진행 막대 · QueueStage controls — 반복 · 셔플 · 다음 곡 목록 · 이 기기 저장 · 곡마다 같은 audio 요소를 다시 써서 화면이 꺼진 채 다음 곡으로 · 잠금화면 이전/다음)와 유튜브 항목(QueueStage · YoutubeStage, 영상으로만 · 오류는 자동으로 다음 곡 · 유튜브 자막 captions)과 곡 이름 바꾸기 retitle · 내용 바꾸기 update. 변환은 서버의 별도 일꾼이 하고 화면은 그 결과만 읽는다. hls.js 는 이 패키지의 의존이라 영상을 안 쓰는 앱은 받지 않는다. | --packages video | storage, storage-s3, video, video-jdbc | experimental | 영상, 동영상, 영상 올리기, 영상 업로드, 영상 재생, 스트리밍 / video, video upload, video player, hls, audio only, play queue |
| `preview` | 기기 틀(폰 · 태블릿 세로/가로 · PC) 안 미리보기 무대 PreviewStage — 화면은 iframe 다리(PreviewFrameBridge)나 직접 렌더(content)로 · 맞추기 · PC 실제 크기 가로 밀기 · 펴기. 기기 치수 · 틀 크기 계산과 ko/en 문구. 크게 보기 PreviewViewer(넓은 결 막대 · 좁은 결 알약/판 · 배율 · 만지기 · 다시 재생 · 새 창 · 앱 보기 조건 칸). | --packages preview | — | experimental | 미리보기, 기기 틀, 폰 미리보기, 크게 보기, 방문자처럼 보기 / preview, device frame, phone preview, zoom preview, responsive preview |
| `screening` | 금칙어 검수 운영 화면(선택 내보내기 @skeleton/screening/admin) — 사전 목록(종류 · 원문 · 다듬은 꼴 · 종류로 거르기) · 낱말 더하기 / 빼기(길이 밖 400 안내) · 검수 통계(날 · 종류 · 낱말별 표) · 거절 기록(커서 더 보기). 단추는 can(key) 로 숨긴다(보기 screening.read · 바꾸기 screening.manage). API 기준 경로를 주입해 어드민이 앱별 접두사를 붙여 쓴다. | --packages screening | screening, screening-jdbc | experimental | 금칙어, 금칙어 사전, 욕설 필터, 검수 통계, 거절 기록 / screening, banned words, profanity filter, word blocklist, admin screening |
| `search` | 전문 검색 — 검색창(SearchBox: 입력 + 제출 단추) · 결과 화면(SearchResults: 종류 칩 · 개수 · 제목 링크 + 발췌 · 쪽 이동 · 빈/로딩/오류 · 「2글자 이상」 안내) · useSearch(입력 늦춤 · 이전 쪽 유지) · Highlight(서버가 준 [시작,끝) UTF-16 위치를 <mark> 로, 문자열은 글자로만). 종류 이름과 링크는 앱이 describe(type) 로 준다 - 패키지는 노트 · 상품을 모른다. | --packages search | search, search-jdbc | experimental | 검색, 검색창, 검색 결과, 전문 검색, 하이라이트, 강조 표시 / search, search box, search results, full-text search, highlight, mark matches |
| `admin-dashboard` | 관리자 대시보드 — 기간 · 직전 기간 비교 · 숫자 타일 + 누르면 바뀌는 추이 그래프(SVG) · 탭 달린 순위 카드 · 퍼널 · 출처 배지와 신선도. DashboardView 한 덩어리와 부품, 60초 갱신 훅, 실시간 「지금 N명」 배지와 패널 편집 모드(카드 · 타일 끄기, 순서 바꾸기, 계정별 저장). | --packages dashboard | dashboard, dashboard-jdbc | experimental | 대시보드, 관리자 대시보드, 통계, 지표, 방문자 수, 퍼널 / dashboard, admin dashboard, analytics, metrics, kpi, funnel |
| `board` | 게시판 — 글 · 중첩 댓글(대댓글) · 서버 설정으로 늘어나는 반응(좋아요 · 공감 …) · 운영자 숨김/고정, 작성자 표시(닉네임 · 탈퇴한 사용자 · 익명 — 작성자 id 는 그리지 않는다) · 내 것 판정(서버의 mine) · 작성자 선택기 자리(authorPicker 렌더 prop — 작성자 프로필을 쓰는 서버에서 authorRequired 가 켜지면 고른 authorId 를 싣는다) · 목록 · 상세 · 편집기 · 댓글 · 반응 부품과 훅(반응은 낙관적 갱신). | --packages board | board, board-jdbc | stable | 게시판, 커뮤니티, 글쓰기, 댓글, 대댓글, 공감 / board, forum, community, post, comment, reply |
| `author-profile` | 작성자 프로필 — 한 계정의 여러 닉네임(서로 이어지지 않는다)을 글 · 댓글마다 골라 쓰기. AuthorPicker(게시판 authorPicker 렌더 prop 에 꽂는 선택기 — 접힌 상태는 고른 이름#꼬리표 하나 · 처음 값은 이 스레드 → 이 기기 기억 → 비어 있음 · 이 스레드에서 쓴 닉네임과 다른 것으로 바꿀 때만 확인(한 문장 + 「이대로 쓰기」 · 「되돌리기」)) · AuthorProfileManager(목록 · 추가 · 이름 바꾸기 · 삭제 확인 · 상한 · 오류) · useProfileDialog(선택기의 「닉네임 정하기」가 여는 관리 대화상자 — 쓰던 글 유지 · 닫으면 포커스가 선택기로) · createAuthorMemory(기기 기억 — 계정 id 는 저장소 키에만) · 클라이언트와 TanStack Query 훅. 계정 id 는 화면 어디에도 그리지 않는다. | --packages author-profile | author-profile, author-profile-jdbc | stable | 작성자 프로필, 프로필 선택, 부계정, 다중 닉네임, 익명 닉네임, 닉네임 여러 개 / author profile, profile picker, multiple nicknames, alias, pseudonym, persona |
| `workspace` | 워크스페이스(팀) 사용자 화면 — 주소 `/w/<slug>/…` 에서 팀을 읽는 WorkspaceProvider/useWorkspace(탭마다 독립 · 옛 slug 는 새 주소로 replace · 풀린 id 를 X-Workspace-Id 헤더로: createWorkspaceHeaders) · WorkspaceSwitcher(머리줄 팀 고르기 + 새 워크스페이스) · CreateWorkspaceForm(이름 + 주소 이름) · WorkspaceSettings(이름 · 주소 이름 · 멤버 표: 역할 고르기 · 내보내기 · 소유권 이전 · 탈퇴, 단추는 역할로 숨김) · 「마지막에 쓴 팀」 기억은 첫 화면으로 보낼 때만. 라우터를 모른다(앱이 slug 와 이동 콜백을 준다). WorkspaceInvitations(여러 주소 초대 · 한 번에 20개 · 대기 표 · 만료 표시 · 재발송 · 취소 · 좌석 n / 상한 · 결과 invited / alreadyInvited / seatLimited) · AcceptInvitation(/invite — 미리보기 → 로그인 안 했으면 「로그인 · 가입 후 수락」, 토큰은 주소창에서 지우고 이 탭 저장소에, 돌아와 수락 → 앱이 그 워크스페이스로 이동 · 오류 코드별 문장). 운영자 목록은 @skeleton/workspace/admin(항목 workspace-admin). | --packages workspace | workspace, workspace-jdbc | experimental | 워크스페이스, 팀, 조직, 멤버 관리, 소유권 이전, 팀 전환 / workspace, team, organization, org, tenant, multi-tenant |
| `storage` | 파일 업로드 — 검증 → presign → 브라우저에서 스토리지로 직접 PUT(진행률 · 취소 · 멀티파트)과 useUpload 훅, 올린 뒤 서버 검사(완료 호출)와 사진 부품(ImageUploadField · StoredImage · useFilePreview). | --packages storage | storage, storage-s3 | stable | 파일 업로드, 이미지 업로드, 첨부파일, 프리사인, 대용량 업로드, 멀티파트 / file upload, image upload, attachment, presigned url, multipart, s3 |
| `payment` | 결제 한 벌 — 장부 API(주문 만들기 · 승인 · 내 결제 내역 · 환불 요청/거둠) · TanStack Query 훅(CONFIRMING 동안만 되묻는 useOrder) · 토스 결제창 열기(openCheckout) · 돌아온 주소 읽기(readCheckoutReturn) · 오류 코드, 화면 부품(상태 알약 · 결제 내역 · 결과 · 한 건 + 환불 줄 · 환불 요청 창 · 테스트 결제 표시 — 문구는 labels prop, 한국어는 koPaymentLabels, 카드는 「현대카드 ····1234」), 구독(자동결제 — 플랜 카드 · 카드 등록 창 열기 openBillingAuth · 내 구독 카드 · 해지 확인 창 · 백엔드 payment.subscription.enabled 가 켜진 앱만), 그리고 장부 없이 쓰는 얇은 호출(승인/취소/환불 경로는 앱이 정한다). | --packages payment | payment, payment-jdbc | experimental | 결제, 토스, 스트라이프, 환불, 카드 결제, 결제 승인 / payment, toss, stripe, checkout, refund, billing |
| `captcha-turnstile` | 봇 방지 — Cloudflare Turnstile 스크립트 로더 · <Turnstile> · 토큰 훅 · 요청에 토큰 붙이기. | --packages captcha-turnstile | captcha-turnstile | stable | 캡차, 봇 방지, 스팸 방지, 로봇 확인, 가입 폼 보호 / captcha, turnstile, bot protection, cloudflare, spam protection |
| `ads` | 웹 보상형 광고(Google Ad Manager GPT rewarded) — 앱 버튼 → 세션 열기 → 광고 준비 → 보상 내용을 적은 동의 창 → [보기] 클릭 안에서만 재생 → 보상 요청(세션당 한 번) → 보상 받음 / 중간에 닫음 / 광고 없음 / 하루 상한 / 실패. useRewardedAd · RewardedAdPrompt · createRewardedAd(React 없는 흐름 컨트롤러) · createWebRewardedApi · loadGoogletag(스크립트 한 번 · 재시도) · createFakeGoogletag(로컬 · 시험용 가짜, 미디어가 없어 소리가 나지 않는다). 광고 시청을 서버가 증명하지는 못하므로 남용은 서버의 1회용 세션 · 최소 경과 시간 · 하루 상한이 막는다. | --packages ads | ads-web-rewarded, ads-web-rewarded-jdbc | experimental | 보상형 광고, 광고 보고 보상, 리워드 광고, 광고 시청, 웹 광고, 구글 광고 / rewarded ad, rewarded web, watch ad for reward, google publisher tag, gpt, ad manager |
| `seo` | 검색 · 공유 미리보기 — 제목 · 설명 · canonical · OG/Twitter · hreflang · JSON-LD 를 SPA(effect)와 SSR(문자열)에서 같은 규칙으로, 빌드 때 sitemap.xml · robots.txt 까지. | --packages seo | — | stable | 검색 노출, SEO, 메타 태그, OG 이미지, 링크 미리보기, 사이트맵 / seo, meta tags, open graph, twitter card, canonical, sitemap |
| `marketing` | 공개 페이지 조립 부품 — Hero · 기능 · FAQ · 후기 · CTA · 푸터 · 요금제(월/연) · 쿠키 동의 · 약관 문서 페이지 · 404/500/점검 화면. | --packages marketing | — | stable | 랜딩, 랜딩 페이지, 홈페이지, 요금제, 가격표, FAQ / landing page, marketing site, pricing table, faq, terms of service, privacy policy |
| `legal` | 법적 문서 · 동의 — 서버의 약관 읽기(마크다운 · 판 · 효력일) · 가입 동의 체크리스트(필수/선택 · 전체 동의 · 문서 다이얼로그) · 첫 로그인과 새 판 재동의(403 LEGAL.RECONSENT_REQUIRED 를 api-client 계층에서 받아 동의 뒤 막힌 호출을 다시 보낸다) · 동의 설정(이력 · 선택 동의 철회). | 항상 | legal, legal-jdbc | stable | 약관 동의, 가입 동의 체크박스, 재동의, 개인정보 동의, 마케팅 수신 동의, 동의 철회 / terms consent, sign-up consent checkbox, re-consent, privacy consent, marketing opt-in, withdraw consent |
| `time` | 글로벌 시간 — 순간 · 달력 날짜 · 현지+내 시간대 3종 포맷, 서버 시각 보정(카운트다운), 국가→시간대, 오늘의 날짜. | 항상 | time | stable | 시간, 날짜 표시, 시간대, 타임존, 서버 시각, 카운트다운 / time, date format, timezone, server clock, countdown, relative time |
| `theme` | 라이트/다크/시스템 테마 — 토글 · 토스트 테마 · 첫 칠 전 스크립트(깜빡임 방지) · Vite 플러그인. | 항상 | — | stable | 다크 모드, 테마, 라이트 모드, 다크 테마 / dark mode, theme, light mode, color scheme |
| `tokens` | 디자인 토큰 — 색 · 간격 · 모서리 · 글자 크기의 단일 정본(tokens.json)과 생성기 → tokens.css(라이트/다크)와 Flutter 용 Dart 파일(--dart), 날값 검출 테스트 도구. | 항상 | — | stable | 디자인 토큰, 색상, 브랜드 색, 간격, 디자인 시스템, 색 바꾸기 / design tokens, colors, brand color, spacing, design system, css variables |
| `ui` | 화면 부품 — Button · Input/Field · Select · Table · Pagination · Dialog · Drawer(옆 · 아래 판) · Carousel · Tabs · AppShell · Combobox · DatePicker · MarkdownView 와 움직임 기본 훅(useReveal · useCountUp · startViewTransition — 모션 감소면 바로 끝 모양) 등, 모두 스토리 + play + 접근성 테스트. | 항상 | — | stable | 버튼, 입력창, 폼, 표, 테이블, 모달 / button, input, form, table, modal, dialog |

### 앱 (`apps/*`)

| id | 무엇을 주는가 | 켜는 법 | 백엔드 | 상태 | 키워드 (ko / en) |
|---|---|---|---|---|---|
| `app-starter` | SPA 스타터 — 라우터 · AppShell · 테마 토글 · API 클라이언트 · 로그인 · 보호 라우트가 이어진 출발점(새 프로젝트의 앱이 된다). | 항상 | account, account-jdbc, account-password, alert, auth, auth-password, auth-session, auth-session-jdbc, auth-social, captcha-turnstile, db-postgresql, idempotency, job-queue-jdbc, legal, legal-jdbc, migration, migration-flyway, notification-mail, persistence-jdbc, platform, time | stable | 스타터, SPA, 시작 템플릿, 새 앱, 프런트 시작 / starter, spa, boilerplate, vite react, frontend start |
| `app-starter-ssr` | 서버 렌더 스타터 — Node 서버가 첫 응답을 그리고 브라우저가 이어받는다(plain Vite SSR · Dockerfile · 라우트별 제목 · 설명 · 데이터 미리 가져오기). | --ssr | account, account-jdbc, account-password, alert, auth, auth-password, auth-session, auth-session-jdbc, auth-social, captcha-turnstile, db-postgresql, idempotency, job-queue-jdbc, legal, legal-jdbc, migration, migration-flyway, notification-mail, persistence-jdbc, platform, time | stable | 서버 렌더링, SSR, 검색 노출, 첫 화면 빠르게, 콘텐츠 사이트, 링크 미리보기 / ssr, server-side rendering, seo, node server, hydration, content site |
| `app-sample` | 참조 앱 Notes — Patterns 로 조립한 작지만 실제 같은 제품(랜딩 · 로그인 · 대시보드 · 목록 · 상세 · 폼 · 첨부 · 알림 · 게시판 · 응원하기 결제 · 구독 · 혜택(출석 · 쿠폰 · 포인트) · 다국어 · 설정 · 404 — 로그인 아이디를 켜고 이메일은 쓰기 때 받는 서버 짝), 새 기능은 이 앱의 한 조각을 따라 한다. | --with-sample | account, account-jdbc, account-password, alert, alert-jdbc, api-key, api-key-jdbc, auth, auth-magic-link, auth-mfa, auth-mfa-jdbc, auth-password, auth-session, auth-session-jdbc, auth-social, auth-social-apple, auth-social-google, auth-social-kakao, auth-social-naver, auth-social-oidc, auth-social-x, auth-web-handoff, author-profile, author-profile-jdbc, authz, authz-jdbc, badge, badge-jdbc, board, board-jdbc, booking, booking-jdbc, campaign, campaign-jdbc, captcha-turnstile, catalog, catalog-jdbc, coupon, coupon-jdbc, crypto, dashboard, dashboard-cloudflare, dashboard-ga, dashboard-jdbc, db-postgresql, idempotency, idempotency-jdbc, inquiry, inquiry-jdbc, inquiry-read, job-queue-jdbc, json, legal, legal-jdbc, migration, migration-flyway, moderation, moderation-jdbc, notification, notification-broadcast, notification-broadcast-jdbc, notification-fcm, notification-jdbc, notification-legal, notification-mail, notification-push, notification-push-jdbc, notification-push-legal, notification-sse, notification-webpush, payment, payment-appstore, payment-googleplay, payment-iap, payment-jdbc, payment-kakaopay, payment-naverpay, payment-paddle, payment-toss, persistence-jdbc, platform, point, point-jdbc, redis-core, review, review-jdbc, reward, reward-jdbc, scheduler, search, search-jdbc, storage, storage-image, storage-image-imageio, storage-image-jdbc, storage-s3, time, user-block, user-block-jdbc, video, video-jdbc, waiting-room, waiting-room-jdbc, workspace, workspace-jdbc | template-only | 참조 앱, 예제 앱, 샘플, 제품 모양, 노트 앱, 화면 조립 예 / reference app, sample app, example, demo product, notes app |
| `app-storybook` | 스토리집 — 모든 부품 · 복사해 시작하는 화면 틀(Patterns) · 토큰을 백엔드 없이 보고, 진짜 브라우저로 동작 · 접근성을 테스트한다. | 기본 | — | stable | 스토리북, 스토리집, 화면 틀, 컴포넌트 카탈로그, 접근성 테스트, 컴포넌트 문서 / storybook, component catalog, patterns, a11y test, component docs |
| `app-workbench` | 백엔드 확인용 시각적 테스트 벤치 — 백엔드 모듈을 눌러 보는 화면들과 /packages 예제 화면. | --with-workbench | account, account-jdbc, account-password, admin-access-cloudflare, admin-service-caller, admin-service-relay, ads-admob, ads-web-rewarded, ads-web-rewarded-jdbc, ai, ai-anthropic, ai-gemini, ai-usage-jdbc, alert, alert-jdbc, api-key, api-key-jdbc, app-control, app-control-jdbc, async, async-notification, audit-jdbc, auth, auth-magic-link, auth-mfa, auth-mfa-jdbc, auth-password, auth-session, auth-session-jdbc, auth-social, auth-social-apple, auth-social-google, auth-social-kakao, auth-social-naver, auth-social-oidc, auth-social-x, auth-web-handoff, author-profile, author-profile-jdbc, authz, authz-jdbc, badge, badge-jdbc, board, board-jdbc, booking, booking-jdbc, campaign, campaign-jdbc, captcha-turnstile, catalog, catalog-jdbc, config-aws-ssm, coupon, coupon-jdbc, crypto, dashboard, dashboard-cloudflare, dashboard-ga, dashboard-jdbc, db-postgresql, event-kafka, follow, follow-jdbc, idempotency, idempotency-jdbc, inquiry, inquiry-jdbc, inquiry-read, job-queue-jdbc, job-queue-wake-cloudtasks, json, legal, legal-jdbc, migration, migration-flyway, moderation, moderation-jdbc, notification, notification-broadcast, notification-broadcast-jdbc, notification-fcm, notification-jdbc, notification-legal, notification-mail, notification-push, notification-push-jdbc, notification-push-legal, notification-scheduled, notification-scheduled-jdbc, notification-slack, notification-sse, notification-webpush, notification-websocket, payment, payment-appstore, payment-danal, payment-googleplay, payment-iap, payment-jdbc, payment-kakaopay, payment-naverpay, payment-paddle, payment-portone, payment-portone-v1, payment-stripe, payment-toss, persistence-jdbc, persistence-jpa, platform, point, point-jdbc, redis-cache, redis-core, redis-lock, redis-rate-limit, request-routing, request-routing-jdbc, review, review-jdbc, reward, reward-jdbc, scheduler, screening, screening-jdbc, search, search-jdbc, storage, storage-image, storage-image-ffmpeg, storage-image-imageio, storage-image-imgproxy, storage-image-jdbc, storage-image-pdfbox, storage-s3, tagging, tagging-jdbc, time, user-block, user-block-jdbc, video, video-cloudrun, video-jdbc, waiting-room, waiting-room-jdbc, workspace, workspace-jdbc | experimental | 워크벤치, 백엔드 확인, 시각적 테스트, 모듈 데모 / workbench, backend smoke test, visual test bench, module demo |

### 패턴 (패키지 안의 한 기능 · 화면 틀)

| id | 무엇을 주는가 | 켜는 법 | 백엔드 | 상태 | 키워드 (ko / en) |
|---|---|---|---|---|---|
| `notifications-broadcast-admin` | 운영자 공지 화면(선택 내보내기 @skeleton/notifications/admin) — 공지 목록(상태 칩 · 진행 막대) · 쓰기(종류 · 제목 · 본문 · 링크 · 대상 + 대상 수 · 채널 - 푸시 불가 종류는 푸시 칸 잠김 · 즉시 / 예약 · 나에게 테스트) · 보내기는 대상 수 · 채널 · 시각을 다시 보여 주는 확인 창을 거친다 · 상세(예상 대상 · 알림함 저장 / 읽음 · 푸시 넣음 / 성공 / 실패 / 보내지 않음 / 클릭 · 예약 풀기 · 취소 · 이어 보내기 · 누가 언제). 단추는 can(key) 로 숨긴다. 푸시 클릭 열람은 @skeleton/push 의 서비스 워커가 보고한다. | --packages notifications | (경로만) | experimental | 공지 보내기, 공지 관리, 전체 공지, 푸시 공지, 예약 발송, 공지 통계 / broadcast, announcement, admin announcements, scheduled announcement, push click rate, mass notification |
| `rewards-admin` | 운영자 보상 화면(선택 내보내기 @skeleton/rewards/admin) — 이벤트(켜고 끄기 · 출석 / 초대 / 업적 설정 · 보상 목록 - 쿠폰 · 포인트 · 배지) · 배지(정의 · 보관 · 수동 수여 · 수여 내역과 회수) · 쿠폰 정의(단계 편집기 · 계정에 주기 · 공용 코드 · 회수) · 포인트 조정 · 지급 건(다시 지급 · 멈추기). 단추는 can(key) 로 숨긴다. 샘플 화면: /admin/campaigns · /admin/referrals · /admin/coupons · /admin/points · /admin/reward-grants · /admin/badges · /admin/badge-awards. | --packages rewards | (경로만) | experimental | 이벤트 관리, 쿠폰 관리, 포인트 조정, 지급 건, 다시 지급, 쿠폰 단계 편집 / admin campaigns, coupon definitions, point adjustment, reward grants, stage editor, badge admin |
| `reviews-admin` | 운영자 리뷰 화면(선택 내보내기 @skeleton/reviews/admin) — 신고 큐 · 숨김 · 전체 표(사유 칩 · 신고 수 · 최근 신고) · 숨기기(사유 필수 대화상자) · 문제없음 · 되살리기 · 운영자 답글(리뷰당 하나, 쓰기 · 고치기 · 지우기). 단추는 can(key) 로 숨긴다. 샘플 화면: /admin/reviews. | --packages reviews | (경로만) | experimental | 리뷰 관리, 리뷰 신고 큐, 리뷰 숨기기, 리뷰 답글, 문제없음, 운영자 답글 / review moderation, report queue, hide review, reply to review, operator reply |
| `workspace-admin` | 운영자의 워크스페이스 목록(선택 내보내기 @skeleton/workspace/admin) — 이름 · 주소 이름 검색 · 커서 「더 보기」 · 한 건의 상세(멤버 표 · 기다리는 초대 수). 읽기만 한다 — 만들기 · 고치기 · 닫기는 없다. can('workspace.read') 로 가린다. | --packages workspace | (경로만) | experimental | 워크스페이스 운영, 팀 목록 관리, 운영자 팀 조회 / admin workspaces, workspace admin, list all workspaces, operator team list |
| `payment-admin` | 운영자 결제 화면(선택 내보내기 @skeleton/payment/admin) — 결제 목록(상태 · 결제 번호로 찾기, 확인 필요 알약) · 한 건(환불 줄 · 이력 · 직접 환불 전액/부분 · 요청대로 환불하기 · 요청 거절하기 · 결제사와 맞추기) · 환불 요청 목록 · 웹훅 수신함. 돈이 나가는 행동은 늘 확인 창(AdminRefundDialog)을 거치고 금액은 남은 금액을 넘지 못하게 화면에서도 막는다. 샘플 화면: /admin/payments · /admin/payments/:id. 상품 · 가격 운영(백엔드 catalog 를 붙인 앱, 권한 catalog.manage): 상품 목록 · 상품 폼 · 통화별 가격 표 · 가격 더하기(행사가 포함) · 행사 기간 바꾸기 · 판매 중지(기존 구독자는 산 가격 그대로) · 결제사 가격 id 연결. 샘플 화면: /admin/catalog · /admin/catalog/:code. | --packages payment | payment, payment-jdbc | experimental | 운영자 결제, 환불 승인, 환불 처리, 결제 관리, 결제사와 맞추기, 웹훅 수신함 / payment admin, refund queue, operator refund, reconcile payment, webhook inbox, product catalog admin |
| `social-login` | 소셜 로그인의 프런트 절반 — GET /auth/methods 가 알려 준 제공자 · authorize 주소 · scope · pkce/nonce 로 인가 주소 만들기(Google · LINE · X · Kakao · Naver, PKCE S256 · nonce 는 시도마다), state 검증(탭에 묶임 · 한 번만) · 콜백의 code 를 백엔드로 보내 로그인 처리, 로그인한 계정에 제공자를 더하는 연결 흐름(createSocialLinkFlow), 제공자 마크 · 문구. 버튼 · 콜백 화면은 SignInScreen · createAuthRoutes 가 그린다. | 항상 | auth-social | stable | 소셜 로그인, 구글 로그인, 카카오 로그인, 네이버 로그인, 간편 로그인, OAuth / social login, google login, kakao login, naver login, oauth, sso |
| `account-lifecycle` | 계정 수명주기 화면 한 벌 — 가입(서버 정책 힌트 · 캡차 · 동의 슬롯 · 메일로 받은 6자리 인증번호를 같은 화면에서 입력하면 바로 로그인) · 비밀번호 재설정 · 링크 로그인 도착 · 로그인(방법은 백엔드가 알려 준다) · 계정 설정(이메일 변경 · 첫 비밀번호 · 소셜 연결/해제 · 삭제의 다시 인증은 비밀번호 · 메일 인증번호(그 자리에서 입력) · 제공자 동의 중 계정에 맞는 하나, 이메일 변경 대기는 서버가 말해 준다) · 오래된 메일 링크 안내 · 정지/차단 안내. createAuthRoutes 가 라우트까지 한 번에. | 항상 | account, account-jdbc, auth-session, auth-session-jdbc | stable | 회원가입, 가입 화면, 이메일 인증, 메일 확인, 비밀번호 재설정, 비밀번호 찾기 / sign up, registration screen, verify email, check your email, reset password, forgot password |
| `session-refresh` | 액세스 토큰 자동 갱신 — 401 이면 갱신을 한 번으로 합쳐(single-flight) 요청을 한 번만 다시 보낸다. 회전하는 리프레시 토큰을 안전하게 저장하고 탭 사이를 락 · storage 이벤트로 맞추며, 재사용 · 만료 때는 깨끗이 로그아웃. body · cookie 모드. | 항상 | auth-session, auth-session-jdbc | stable | 토큰 갱신, 리프레시 토큰, 자동 로그인 유지, 세션 만료, 탭 동기화 / token refresh, refresh token, silent refresh, session expiry, cross-tab sync |
| `magic-link-login` | 이메일 링크 로그인 — 로그인 화면의 「링크 받기」 · 메일 확인 안내 · 링크를 열면 로그인되는 도착 화면. 비밀번호 없이 쓰거나 비밀번호와 나란히 켠다. | 항상 | auth-magic-link | stable | 링크 로그인, 매직링크, 비밀번호 없는 로그인, 이메일 로그인 / magic link, passwordless, email sign in |
| `web-handoff-landing` | 앱에서 「웹 결제」로 넘어온 사람을 받는 문지기 — 주소의 #handoff=<코드> 를 읽어 주소창 · 히스토리에서 지우고, 한 번 바꿔 세션을 연 뒤 결제 화면을 보인다. 만료 · 이미 쓴 코드는 로그인 안내로. | 항상 | auth-web-handoff | experimental | 앱에서 웹으로, 웹 결제 이동, 자동 로그인 코드, 핸드오프 / app to web handoff, web checkout handoff, one-time login code, deep link login |
| `account-admin` | 운영자 계정 표(선택 내보내기 @skeleton/auth/admin) — 검색 · 상태 필터 · 정지 · 해제 · 삭제 유예 복구 · 역할 부여/회수. 역할 관리 화면(AdminRoles — 만들기 · 권한 고르기 · 고치기 · 지우기)은 백엔드 authz 모듈이 있을 때. | 항상 | account | stable | 운영자 도구, 계정 관리, 계정 정지, 관리자 화면 / admin tools, account management, suspend account, admin panel |
| `api-keys` | API 키 화면(선택 내보내기 @skeleton/auth/api-keys) — 설정 구역 ApiKeysSection: 내 키 목록(상태 ACTIVE · EXPIRED · REVOKED, 운영자가 회수한 키 표시) · 만들기 대화상자(이름 · 앱이 선언한 범위 체크 · 만료 30/90/365일/없음 · 다시 인증) → 토큰을 한 번만 보여 주고 복사 · 회수 확인. 운영자용 AdminApiKeys(@skeleton/auth/admin): 전체 키 표 · 주인/상태 필터 · 커서 · 사유 필수 회수. TanStack Query 훅 포함(선택 peer). | 항상 | api-key, api-key-jdbc | stable | API 키, 액세스 토큰 발급, 개인 액세스 토큰, 키 회수, 범위 선택, 외부 연동 키 / api key, personal access token, api token, revoke key, key scopes, developer settings |
| `two-factor` | 2단계 인증(TOTP) 화면 — 로그인의 두 번째 단계 TwoFactorChallengeScreen(6자리 인증 앱 코드 · 「복구 코드로 들어가기」 · 남은 시도 · 만료 · 한도 안내; 비밀번호 · 링크 · 소셜 · 탈퇴 취소 네 길이 모두 /login/two-factor 로 — mfaToken 은 라우터 state 에만) · 설정의 TwoFactorSection(켜기 마법사: 본인 확인 → 서버가 만든 QR 경로를 <svg><path> 로 + 비밀 문자열 + 앱에서 열기 → 6자리 확인 → 복구 코드 복사/내려받기, 「저장했어요」 전에는 안 닫힘 · 복구 코드 다시 만들기 · 인증 앱 바꾸기 · 끄기). createAuthRoutes 가 라우트를 두고 AccountSettings 의 twoFactor 가 줄을 연다. 2단계가 필수인 계정(운영자 등)이 등록 전이면 서버가 403 MFA.ENROLLMENT_REQUIRED 로 막고 MfaEnrollmentRequiredGate 가 「2단계 인증을 켜 주세요」 전면 화면으로 앱을 덮는다(이메일 필수 막과 같은 자리 · 같은 상태 기계 — 방금 로그인했으면 본인 확인 없이 바로 QR, 켜고 복구 코드를 저장하면 막혔던 호출이 이어진다). 운영자 해제는 @skeleton/auth/admin AdminAccounts 의 mfaReset(줄 메뉴 「2단계 해제」, 사유 필수 · 자기 자신/권한 상승/꺼짐 안내). | 항상 | auth-mfa, auth-mfa-jdbc | stable | 2단계 인증, 이중 인증, OTP, TOTP, 인증 앱, 복구 코드 / two-factor, 2fa, mfa, totp, authenticator app, recovery codes |
| `live-notifications` | 알림이 새로고침 없이 즉시 뜬다 — 실시간 연결(SSE 또는 WebSocket)로 받은 이벤트를 알림 캐시에 넣어 종 · 목록 · 안 읽은 수가 바로 바뀐다. | --packages notifications | (경로만) | stable | 실시간 알림, 알림 즉시 표시, 푸시 알림, 알림 종 실시간 / live notifications, realtime notifications, push notifications, sse notifications |
| `landing-page` | 공개 첫 화면 — Hero · 기능 · 한마디 · 요금제 · FAQ · 마지막 권유 · 푸터를 Patterns/Landing 한 장으로 조립해 시작한다. | --packages marketing | — | stable | 랜딩, 랜딩 페이지, 홍보 페이지, 첫 화면, 홈페이지 / landing page, homepage, marketing page, hero section |
| `pricing-page` | 요금제 페이지 — 월/연 토글 · 절약 % · 강조 요금제 · 문의형 · 결제 질문 FAQ 를 데이터(plans)로 그리고 선택은 onSelect 로 받는다. | --packages marketing | — | stable | 요금제, 가격표, 플랜, 월 연 결제 토글, 구독 요금 / pricing page, pricing table, plans, subscription pricing |
| `legal-documents` | 약관 · 개인정보처리방침 페이지 — 판(版) 바꾸기 · 효력일 · 옛 판 안내 · 「템플릿」 표시 · 사실({{키}}) 채우기, 문서는 마크다운. | --packages marketing | — | template-only | 약관, 이용약관, 개인정보처리방침, 법적 문서, 방침 / terms of service, privacy policy, legal document, tos |
| `cookie-consent` | 쿠키 · 추적 동의 — 동의 저장소(버전이 바뀌면 다시 묻기 · 필수 범주는 못 끈다)와 배너(모두 거부 = 모두 허용과 같은 무게). | --packages marketing | — | stable | 쿠키 동의, 동의 배너, 개인정보 동의, GDPR / cookie consent, consent banner, gdpr, privacy consent |
| `error-pages` | 없는 주소(404) · 서버 오류(500, 참조 번호) · 점검 화면 — 이유를 말하고 갈 곳을 준다. | --packages marketing | — | stable | 404, 오류 페이지, 점검 페이지, 500 에러, 없는 페이지 / 404 page, error page, maintenance page, 500 error, not found |
| `screen-patterns` | 제품 화면 틀 — 대시보드 · 목록 · 폼 · 상세 · 로그인 · 권한 없음 · 설정을 Patterns/… 스토리에서 복사해 문구 · 데이터 연결만 바꿔 시작한다. | 항상 | — | stable | 대시보드, 목록 화면, 폼 화면, 상세 화면, 설정 화면, 관리자 화면 / dashboard, list page, form page, detail page, settings page, admin screen |

### 스크립트 (`scripts/*`)

| id | 무엇을 주는가 | 켜는 법 | 백엔드 | 상태 | 키워드 (ko / en) |
|---|---|---|---|---|---|
| `script-new-project` | 새 프로젝트 한 줄 찍기 — 이 레포를 복사해 고른 패키지 · 앱만 남기고 이름 · 스코프를 바꾸고 문서와 이 카탈로그를 걸러 다시 쓴다. | — | — | stable | 새 프로젝트, 프로젝트 만들기, 찍어내기, 스캐폴딩, 프로젝트 시작 / new project, scaffold, stamp, template, project generator |
| `script-test-new-project` | new-project.sh 의 테스트 — 빠른 검사와 --full(여러 조합과 레시피의 예제 명령을 정말 찍어 install · lint · typecheck · test · build). | — | — | stable | 찍기 테스트, 조합 검증, 스캐폴딩 테스트 / stamp test, combination test, scaffold test |
| `script-with-watchdog` | 0% CPU 로 멈추는 빌드 · 테스트(rolldown 교착)를 시간으로 끊고 다시 돌리는 감시자 — 명령 앞에 붙인다. | 항상 | — | stable | 빌드 멈춤, 워치독, 교착, 멈춘 테스트 재시도 / watchdog, hang, stall, retry build, timeout |
| `script-build-capabilities` | capabilities.json 에서 docs/capabilities.md · llms.txt 를 생성하고(--check 로 어긋남 검사) 같은 가드를 돌린다. | 항상 | — | stable | 기능 카탈로그, 카탈로그 생성, 카탈로그 점검, 기능 목록 / capabilities catalog, generate docs, catalog check, feature list |

## 항목 상세

### `api-client` — 백엔드 REST 호출 한 곳 — 응답 envelope 벗기기 · 표준 에러(ApiRequestError · 에러 코드) · traceparent · 멱등 키 · 서버 시각 연결점을 갖춘 클라이언트. 사용자 기기의 오류(ErrorBoundary · window 오류 · 처리 안 된 거절)를 마지막 요청 traceId · 화면 경로 · 앱 버전과 함께 백엔드 alert 모듈로 보내는 보고처(createErrorReporter, 기본 꺼짐, 나중에 Sentry 로 교체 가능).

- 종류 · 상태: package · stable
- 위치: `@skeleton/api-client` (`packages/api-client`)
- 켜는 법: 모든 프로젝트에 들어간다
- 백엔드: 모듈 `platform` · 있으면 더 켜지는 `alert` · 경로 `/api/v1` · `/api/v1/client-errors`
- 주요 진입점: `createApiClient` · `apiConfigFromEnv` · `ApiRequestError` · `isErrorCode` · `ErrorCodes` · `newIdempotencyKey` · `createTraceContext` · `createErrorReporter` · `installGlobalErrorReporting` · `@skeleton/api-client/testing#memoryStorage`
- 문서: `packages/api-client/README.md`
- 쓰지 않는 경우: 실시간 스트림(SSE · WebSocket) → realtime / 페이지 · 컴포넌트에서 fetch/axios 를 직접 부르지 않는다 — 앱의 api/client.ts 인스턴스를 훅(useQuery)으로 쓴다
- 키워드: API 호출, 백엔드 연결, 에러 처리, 에러 코드, 멱등 키, traceId, 응답 형식, 화면 오류 보고, 프론트 에러 로그 / api client, rest, http client, error codes, idempotency key, trace id, axios, error reporting, client error report, sentry alternative

### `app-control` — 재배포 없이 끄고 켜기 — 점검 모드 · 기능 스위치 · 최소 버전. 앱 맨 위의 AppControlGate 가 점검 중이면 점검 화면(안내 문구 · 끝 예정), 최소 버전 미만이면 닫을 수 없는 새로고침 화면, 권장 버전 미만이면 닫을 수 있는 띠를 보이고 아니면 그대로 children. useFeature(api, key) 로 운영자가 클라이언트에 보이기로 한 스위치를 읽는다. 창에 돌아오면 다시 읽고 점검 중엔 풀릴 때까지 주기적으로 읽는다. 버전은 숫자 칸으로 비교한다(1.10 > 1.9). 설정을 못 읽어도 막지 않는다. 선택 내보내기 @skeleton/app-control/admin 은 운영자 화면 — AppControlAdmin(스위치 켜고 끄기 · 새 스위치 · 점검 모드 안내 문구와 끝 예정 · 플랫폼별 최소 · 권장 버전 · 스토어 주소)과 createAppControlAdminApi(기준 경로 주입). 단추는 can(key) 로 숨긴다(보기 app-control.read · 바꾸기 app-control.write).

- 종류 · 상태: package · experimental
- 위치: `@skeleton/app-control` (`packages/app-control`)
- 켜는 법: `--packages app-control` — 함께 따라오는 패키지 `api-client` · `auth` · `legal` · `theme` · `time` · `tokens` · `ui` — `--with-sample` 로도 따라온다
- 필요한 것: `api-client` · `ui`
- 백엔드: 모듈 `app-control` · 있으면 더 켜지는 `app-control-jdbc` · 경로 `/api/v1/app/config` · `/api/v1/admin/app-control`
- 주요 진입점: `createAppControlApi` · `useAppConfig` · `useFeature` · `appStateOf` · `AppControlGate` · `isBelow` · `parseVersion` · `defaultAppControlLabels` · `koAppControlLabels` · `mergeAppControlLabels` · `isMaintenanceError` · `watchMaintenance` · `@skeleton/app-control/deploy#installStaleChunkReload` · `@skeleton/app-control/deploy#reloadOnceForNewVersion` · `@skeleton/app-control/deploy#useNewBuild` · `@skeleton/app-control/vite#appBuild` · `@skeleton/app-control/admin#createAppControlAdminApi` · `@skeleton/app-control/admin#AppControlAdmin` · `@skeleton/app-control/admin#koAppControlAdminLabels`
- 보고 따라 할 스토리: `packages/app-control/src/AppControlGate.stories.tsx` · `packages/app-control/src/admin/AppControlAdmin.stories.tsx`
- 문서: `packages/app-control/README.md`
- 쓰지 않는 경우: 스위치 삭제 · 플랫폼 삭제 · 부분 수정(PATCH) — 운영자 화면은 서버 경로의 읽기 · PUT(스위치 · 점검 · 플랫폼 저장)만 부른다 / 사용자 · 비율 단위 단계적 공개 — 스위치는 켜짐 / 꺼짐 둘뿐이다 / 모바일 앱의 강제 업데이트(스토어로 보내기) — 모바일은 flutter-skeleton 의 app-control 패키지다. 이쪽의 「강제」는 새로고침이다 / 서버가 낡은 클라이언트의 요청을 거절하지는 않는다 — 최소 버전은 클라이언트가 설정을 읽어 판정한다 / 라우터를 모른다 — 게이트를 어디에 두는지(보통 앱 맨 위)는 앱이 정한다
- 키워드: 점검 모드, 점검 화면, 기능 스위치, 기능 플래그, 강제 업데이트, 최소 버전, 새 버전 안내, 재배포 없이 끄기, 킬 스위치 / maintenance mode, maintenance page, feature flag, feature toggle, kill switch, force update, minimum version, new version banner, remote config

### `auth` — 로그인 · 계정 수명주기 — 토큰 갱신(401 → 갱신 한 번 → 재시도, 회전 안전 · 탭 락) · 가입(닉네임 칸: 끔 · 선택 · 필수) · 메일 인증 · 비밀번호 재설정 · 링크 로그인 · 소셜 · 계정 설정(비밀번호 · 계정 이메일 · 연락받을 이메일 · 로그인 수단 · 세션 · 삭제) · 이메일을 필수로 켠 앱의 「이메일을 등록해 주세요」 전면 화면(주소 없는 계정이 앱 대신 본다 — 받는 시점은 로그인 직후 또는 쓰기 때, 쓰기 때는 `useEmailBeforeWrite` 와 「나중에 하기」) · 로그인 아이디(서버가 켠 앱만 — 가입의 아이디 칸과 실시간 확인 · 「아이디 또는 이메일」 로그인 · 아이디 찾기 `/forgot-id` · 아이디 없는 계정의 「아이디를 정해 주세요」 막 · 설정의 아이디 줄 · 관리자 표의 아이디 열과 찾기, 키가 없으면 화면은 예전 그대로) · 탈퇴 유예 중 로그인의 「탈퇴를 취소할까요?」 화면과 라우트 한 벌, 방법은 설정으로 켜고 끈다.

- 종류 · 상태: package · stable
- 위치: `@skeleton/auth` (`packages/auth`)
- 켜는 법: 모든 프로젝트에 들어간다
- 필요한 것: `api-client` · `ui`
- 백엔드: 모듈 `auth` · 있으면 더 켜지는 `account` · `account-jdbc` · `account-password` · `auth-magic-link` · `auth-password` · `auth-session` · `auth-session-jdbc` · 경로 `/api/v1/auth` · `/api/v1/account`
- 주요 진입점: `createTokenStore` · `createRefreshStore` · `createAuthApi` · `createAuthSession` · `createSessionRefresher` · `createAccountApi` · `createAuthRoutes` · `AuthProvider` · `useAuth` · `RequireAuth` · `RequireRole` · `RequirePermission` · `useCan` · `SignInScreen` · `SignUpScreen` · `AccountSettings` · `createAuthHeadersProvider` · `createUnauthorizedHandler` · `@skeleton/auth/in-app-browser#openInExternalBrowser` · `@skeleton/auth/in-app-browser#externalOpenTarget` · `@skeleton/auth/in-app-browser#openInAppHref`
- 보고 따라 할 스토리: `packages/auth/src/RequireAuth.stories.tsx` · `packages/auth/src/RequirePermission.stories.tsx`
- 복사해 시작할 Patterns: `apps/storybook/src/patterns/LoginPage.stories.tsx` · `apps/storybook/src/patterns/ForbiddenPage.stories.tsx` · `packages/auth/src/patterns/SignIn.stories.tsx` · `packages/auth/src/patterns/SignUp.stories.tsx` · `packages/auth/src/patterns/MailLinkLandings.stories.tsx` · `packages/auth/src/patterns/DeletionPending.stories.tsx` · `packages/auth/src/patterns/SocialEmailConflict.stories.tsx` · `packages/auth/src/patterns/EmailRequired.stories.tsx` · `packages/auth/src/patterns/LoginIdField.stories.tsx` · `packages/auth/src/patterns/LoginIdRequired.stories.tsx` · `packages/auth/src/patterns/AccountSettings.stories.tsx`
- 문서: `packages/auth/README.md`
- 쓰지 않는 경우: 권한(roles) 정책 자체는 백엔드 — 이 패키지는 토큰 · 라우트 가드(RequireAuth · RequireRole · RequirePermission)만 - 권한 문자열은 백엔드 GET /auth/me 가 주고 화면은 숨길 뿐이다 / 약관 동의 저장은 없다 — 가입 화면의 동의 슬롯은 체크한 판을 콜백으로 보고할 뿐(문서 · 저장은 @skeleton/legal) / 로그인 화면의 모양(색 · 로고 · 문구 톤)은 앱의 몫 — 문구는 labels prop(기본 영어, koAuthLabels 한국어)
- 키워드: 로그인, 로그아웃, 인증, 토큰, JWT, 보호 라우트, 로그인 상태, 세션, 회원가입, 가입, 이메일 인증, 비밀번호 재설정, 비밀번호 찾기, 계정 설정, 계정 삭제, 탈퇴 취소, 탈퇴 유예, 토큰 갱신, 리프레시 토큰, 세션 목록, 닉네임, 표시 이름, 로그인 아이디, 아이디 찾기, 이메일 쓰기 때 받기 / login, logout, auth, authentication, jwt, token, session, protected route, sign in, sign up, registration, email verification, password reset, forgot password, account settings, delete account, cancel deletion, deletion grace, refresh token, token refresh, active sessions, nickname, display name, login id, username login, find my id, email on write

### `realtime` — 서버가 밀어 주는 실시간 연결 — SSE(탭 숨김 일시정지 · 유휴 감시 · 재연결)와 STOMP WebSocket 알림 클라이언트.

- 종류 · 상태: package · stable
- 위치: `@skeleton/realtime` (`packages/realtime`)
- 켜는 법: `--packages realtime` — 함께 따라오는 패키지 `api-client` · `auth` · `legal` · `theme` · `time` · `tokens` · `ui` — `--with-sample` · `--with-workbench` 로도 따라온다
- 필요한 것: `api-client`
- 백엔드: `notification-sse` | `notification-websocket` 중 하나 이상 · 경로 `/api/v1/notifications/sse`
- 주요 진입점: `createSseClient` · `useSseClient` · `createStompNotificationClient` · `useNotificationSocket` · `websocketUrlFromApiBase`
- 문서: `packages/realtime/README.md`
- 쓰지 않는 경우: 알림 목록 · 안 읽은 수 화면 → notifications (이 패키지는 연결만 맡는다) / 일반 REST 호출 → api-client
- 키워드: 실시간, 실시간 알림, SSE, 웹소켓, 푸시, 연결 유지 / realtime, sse, server-sent events, websocket, stomp, push, live updates

### `i18n` — 화면 문구 다국어 — ICU 메시지 · 브라우저 언어 감지/저장 · 지연 로딩 사전 · useT() · 사전 짝 맞춤 테스트 도구.

- 종류 · 상태: package · stable
- 위치: `@skeleton/i18n` (`packages/i18n`)
- 켜는 법: `--packages i18n` — 함께 따라오는 패키지 `api-client` · `auth` · `legal` · `theme` · `time` · `tokens` · `ui` — `--with-sample` 로도 따라온다
- 백엔드: 없음(프런트만)
- 주요 진입점: `createI18n` · `I18nProvider` · `useT` · `detectLocale` · `@skeleton/i18n/testing#catalogProblems`
- 보고 따라 할 스토리: `packages/i18n/src/I18nProvider.stories.tsx` · `packages/ui/src/LanguageMenu/LanguageMenu.stories.tsx`
- 문서: `packages/i18n/README.md`
- 쓰지 않는 경우: 날짜 · 시간 표시 → time (i18n 은 문구만) / 검색용 hreflang · 언어별 머리 → seo / 번역 자체는 만들어 주지 않는다 — 사전(ko.ts · en.ts)을 프로젝트가 쓴다
- 키워드: 다국어, 번역, 언어 전환, 한국어 영어, 국제화, 로케일, 언어 메뉴 / i18n, internationalization, localization, translation, locale, multi-language, icu messages

### `notifications` — 알림 받은편지함 — 목록 · 안 읽은 수(전용 엔드포인트) · 읽음/모두 읽음 · 묶인 줄의 수 · 링크로 이동 · 종류별 끄기(NotificationPreferences) · 실시간 이벤트로 캐시 갱신, NotificationBell/List 부품과 TanStack Query 훅.

- 종류 · 상태: package · stable
- 위치: `@skeleton/notifications` (`packages/notifications`)
- 켜는 법: `--packages notifications` — 함께 따라오는 패키지 `api-client` · `auth` · `legal` · `theme` · `time` · `tokens` · `ui` — `--with-sample` · `--with-workbench` 로도 따라온다
- 필요한 것: `api-client` · `time` · `ui`
- 백엔드: 모듈 `notification` · `notification-jdbc` · 있으면 더 켜지는 `notification-broadcast` · `notification-broadcast-jdbc` · `notification-sse` · `notification-websocket` · 경로 `/api/v1/notifications`
- 주요 진입점: `createNotificationsApi` · `useNotifications` · `useUnreadCount` · `useMarkRead` · `useMarkAllRead` · `useNotificationIngest` · `usePreferences` · `useSetPreference` · `NotificationBell` · `NotificationList` · `NotificationPreferences`
- 보고 따라 할 스토리: `packages/notifications/src/NotificationBell.stories.tsx` · `packages/notifications/src/NotificationList.stories.tsx` · `packages/notifications/src/NotificationPreferences.stories.tsx`
- 문서: `packages/notifications/README.md`
- 쓰지 않는 경우: 공지 보내기 · 예약 · 통계 운영 — 운영 화면은 선택 하위 경로 @skeleton/notifications/admin(항목 notifications-broadcast-admin)에 있다 / 알림을 보내는 쪽(발행)은 백엔드 코드(NotificationPublisher) — 이 패키지는 받는 화면만 / 이메일 · Slack 알림 → 백엔드 notification-mail · notification-slack (프런트 짝 없음) / 실시간으로 즉시 뜨게 하려면 realtime 을 더한다(live-notifications)
- 키워드: 알림, 알림 목록, 알림 종, 안 읽은 알림, 읽음 처리, 받은편지함, 알림 끄기, 알림 링크 / notifications, inbox, notification bell, unread count, mark as read, mute notifications, notification link

### `moderation` — 신고 운영 화면(선택 내보내기 @skeleton/moderation/admin) — 신고 대기열(대상 · 신고 수 · 사유별 수 · 신고 때 본문 사본 · 인정 · 기각) · 대상 목록(상태로 거르기 · 가리기 · 풀기, 되살릴 수 없으면 풀기 막힘 · 409 안내) · 커서 더 보기. 단추는 can(key) 로 숨긴다(보기 moderation.read · 누르기 moderation.manage). API 기준 경로를 주입해 어드민이 앱별 접두사를 붙여 쓴다.

- 종류 · 상태: package · experimental
- 위치: `@skeleton/moderation` (`packages/moderation`)
- 켜는 법: `--packages moderation` — 함께 따라오는 패키지 `api-client` · `auth` · `legal` · `theme` · `time` · `tokens` · `ui`
- 필요한 것: `api-client` · `time` · `ui`
- 백엔드: 모듈 `moderation` · `moderation-jdbc` · 경로 `/api/v1/admin/moderation`
- 주요 진입점: `createModerationAdminApi` · `MODERATION_PERMISSIONS` · `@skeleton/moderation/admin#AdminModerationQueue` · `@skeleton/moderation/admin#AdminModerationTargets` · `@skeleton/moderation/admin#koModerationLabels`
- 보고 따라 할 스토리: `packages/moderation/src/admin/AdminModerationQueue.stories.tsx` · `packages/moderation/src/admin/AdminModerationTargets.stories.tsx`
- 문서: `packages/moderation/README.md`
- 쓰지 않는 경우: 신고하는 쪽(사용자 화면 · 신고 접수)은 이 패키지에 없다 — 앱이 자기 신고 단추를 둔다 / 백엔드 moderation(+ -jdbc)의 skeleton.moderation.admin.enabled=true 와 moderation.read · moderation.manage 권한이 있어야 열린다(검사는 서버, can 은 화면용) / 게시판 글 · 댓글의 자체 숨김 · 승인(board 의 moderation)은 board 가 맡는다
- 키워드: 신고 관리, 신고 대기열, 콘텐츠 숨김, 신고 처리, 운영자 숨기기 / moderation, report queue, content reports, hide content, admin moderation

### `tagging` — 앱 설정이 정한 목록에서 고르는 태그 — createTagsApi(GET /tags/{kind}) · TagPicker(묶음별 알약, 값은 코드 배열, 상한에 닿으면 나머지를 못 누르고 이유를 말함, 목록에서 빠진 옛 코드는 다음에 고를 때 빠짐) · knownTagCodes(저장 직전에 옛 코드 거르기) · TagList(달린 태그, 링크는 앱의 renderLink) · TagFilter(한 줄에서 하나로 거르기).

- 종류 · 상태: package · experimental
- 위치: `@skeleton/tagging` (`packages/tagging`)
- 켜는 법: `--packages tagging` — 함께 따라오는 패키지 `api-client` · `auth` · `legal` · `theme` · `time` · `tokens` · `ui`
- 필요한 것: `api-client` · `ui`
- 백엔드: 모듈 `tagging` · `tagging-jdbc` · 경로 `/api/v1/tags`
- 주요 진입점: `createTagsApi` · `TagPicker` · `knownTagCodes` · `TagList` · `TagFilter` · `koTagPickerLabels`
- 보고 따라 할 스토리: `packages/tagging/src/TagPicker.stories.tsx` · `packages/tagging/src/TagList.stories.tsx` · `packages/tagging/src/TagFilter.stories.tsx`
- 문서: `packages/tagging/README.md`
- 쓰지 않는 경우: 사용자가 새 태그를 만들어 넣는 자유 해시태그는 없다 — 목록은 앱의 백엔드 설정이 정한다 / 태그를 다는 요청과 태그로 거른 목록 조회는 앱의 API 다(모듈은 목록만 연다) / 개수가 붙는 단순 거르기 알약만 필요하면 @skeleton/ui 의 FilterChip 을 쓴다
- 키워드: 태그, 태그 고르기, 태그 필터, 주제 분류, 장르 태그 / tags, tag picker, tag filter, taxonomy, topics

### `follow` — 대상(사람 · 글 묶음 · 채널) 팔로우와 대상별 알림 — createFollowsApi(/follows) · useFollow(누르면 바로 바뀌고 실패하면 되돌림, 연달아 눌러도 마지막 뜻, 계정마다 따로) · FollowButton(aria-pressed, 로그인 전 할 일은 prop) · FollowAlertToggle(팔로우 중일 때만).

- 종류 · 상태: package · experimental
- 위치: `@skeleton/follow` (`packages/follow`)
- 켜는 법: `--packages follow` — 함께 따라오는 패키지 `api-client` · `auth` · `legal` · `theme` · `time` · `tokens` · `ui`
- 필요한 것: `api-client` · `ui`
- 백엔드: 모듈 `follow` · `follow-jdbc` · 경로 `/api/v1/follows`
- 주요 진입점: `createFollowsApi` · `useFollow` · `FollowButton` · `FollowAlertToggle` · `koFollowButtonLabels` · `koFollowAlertLabels`
- 보고 따라 할 스토리: `packages/follow/src/FollowButton.stories.tsx` · `packages/follow/src/FollowAlertToggle.stories.tsx`
- 문서: `packages/follow/README.md`
- 쓰지 않는 경우: 이 대상을 팔로우하는지 묻는 HTTP 는 없다 — 처음 상태는 앱의 상세 응답에 실어 state 로 준다 / 알림을 실제로 보내는 일은 백엔드 앱과 notifications · push 가 맡는다 / 친구 신청 · 수락처럼 서로 허락하는 관계는 없다
- 키워드: 팔로우, 구독 버튼, 작가 팔로우, 새 글 알림, 알림 켜기 / follow, follow button, subscribe to author, new post alerts, following list

### `push` — 웹 푸시 — 앱 안 띠(PushPrompt, 「나중에」 14일) 뒤 클릭 안에서만 권한을 묻고 구독 · 서버 등록(usePush), 로그인 뒤 · 창이 보일 때 구독 다시 맞추기(usePushSync, 키가 바뀌면 재구독 · 권한이 거절로 바뀌면 기기 삭제), 로그아웃 직전 해지(unregisterPush), 설정 칸(PushSettings — 이 기기 스위치 · 거절됨 · 홈 화면 추가 필요 · 미지원 안내 · 시험 알림 · 내 다른 기기 표 · 종류별 푸시 스위치). 서비스 워커는 Vite 플러그인 pushServiceWorker(@skeleton/push/vite)가 낸다. 광고성 푸시를 보내는 앱은 광고 수신 동의 칸(@skeleton/push/advertising 의 AdvertisingSettings — 광고 · 야간(21~08시) 따로, 미리 체크 없음, 야간은 광고 동의 없이는 잠김, 2년 재확인 띠, 철회 확인; @skeleton/legal 의존)을 PushSettings 아래에 둔다.

- 종류 · 상태: package · experimental
- 위치: `@skeleton/push` (`packages/push`)
- 켜는 법: `--packages push` — 함께 따라오는 패키지 `api-client` · `auth` · `legal` · `theme` · `time` · `tokens` · `ui` — `--with-sample` 로도 따라온다
- 필요한 것: `api-client` · `legal` · `time` · `ui`
- 백엔드: 모듈 `notification-push` · `notification-push-jdbc` · `notification-webpush` · 있으면 더 켜지는 `notification-fcm` · `notification-push-legal` · 경로 `/api/v1/push`
- 주요 진입점: `createPushApi` · `pushSupport` · `usePush` · `usePushSync` · `unregisterPush` · `PushPrompt` · `PushSettings` · `usePushPreferences` · `useSetPushPreference` · `koPushLabels` · `@skeleton/push/advertising#AdvertisingSettings` · `@skeleton/push/advertising#koAdvertisingLabels`
- 보고 따라 할 스토리: `packages/push/src/PushPrompt.stories.tsx` · `packages/push/src/PushSettings.stories.tsx` · `packages/push/src/advertising/AdvertisingSettings.stories.tsx`
- 문서: `packages/push/README.md`
- 쓰지 않는 경우: 알림을 보내는 쪽(발행)은 백엔드 코드(NotificationPublisher) — 푸시는 그 알림이 받는 사람의 기기로도 가는 채널이다 / 모바일 앱(안드로이드 · iOS)의 푸시 — 앱은 FCM 토큰을 같은 API(PUT /push/devices/{id})로 등록한다. 이 패키지는 브라우저 화면만 / 앱 안 알림함(목록 · 안 읽은 수 · 읽음)은 notifications / 광고를 안 보내는 앱(백엔드 advertising-types 가 비어 있음) — @skeleton/push/advertising 을 붙이지 않는다. 광고 문서(marketing · marketing-night)의 본문 · 전송자 정보는 앱 몫(@skeleton/legal 문서)
- 키워드: 푸시 알림, 웹 푸시, 브라우저 알림, 알림 권한, 알림 받기, 서비스 워커, 푸시 구독, 시험 알림 / push notifications, web push, browser notifications, notification permission, service worker, push subscription, vapid, test notification

### `rewards` — 보상 사용자 화면 — 출석 카드 · 친구초대 카드(링크의 ?ref= 를 보관했다가 로그인 뒤 한 번 claim) · 초대 현황 표 · 초대 코드 직접 입력 · 쿠폰함과 코드 등록 · 결제 때 쿠폰 고르기 · 포인트 잔액과 내역 · 내 배지 선반과 프로필 배지 줄(로그인 없이). 백엔드가 붙인 갈래(badge · campaign · coupon · point)만 골라 쓴다.

- 종류 · 상태: package · experimental
- 위치: `@skeleton/rewards` (`packages/rewards`)
- 켜는 법: `--packages rewards` — 함께 따라오는 패키지 `api-client` · `auth` · `legal` · `theme` · `time` · `tokens` · `ui` — `--with-sample` 로도 따라온다
- 필요한 것: `api-client` · `time` · `ui`
- 백엔드: 있으면 더 켜지는 `badge` · `badge-jdbc` · `campaign` · `campaign-jdbc` · `coupon` · `coupon-jdbc` · `point` · `point-jdbc` · `reward` · `reward-jdbc` · 경로 `/api/v1/badges` · `/api/v1/campaigns` · `/api/v1/referrals` · `/api/v1/coupons` · `/api/v1/points`
- 주요 진입점: `createRewardsApi` · `createCampaignApi` · `createCouponApi` · `createPointApi` · `createBadgeApi` · `useCampaigns` · `useAttendance` · `useAttendanceMonth` · `useCheckIn` · `useReferral` · `useClaimReferral` · `useInvitees` · `referralRejection` · `useReferralCapture` · `useCoupons` · `useRedeemCoupon` · `usePoints` · `usePointHistory` · `stageSummary` · `AttendanceCard` · `InviteCard` · `InviteList` · `ReferralCodeForm` · `CouponCard` · `CouponWallet` · `RedeemCodeForm` · `CouponPicker` · `PointBalance` · `PointHistory` · `useMyBadges` · `useSetBadgeVisible` · `useProfileBadges` · `BadgeTile` · `BadgeShelf` · `ProfileBadges` · `defaultRewardsLabels` · `koRewardsLabels`
- 보고 따라 할 스토리: `packages/rewards/src/campaign/AttendanceCard.stories.tsx` · `packages/rewards/src/campaign/InviteCard.stories.tsx` · `packages/rewards/src/campaign/InviteList.stories.tsx` · `packages/rewards/src/campaign/ReferralCodeForm.stories.tsx` · `packages/rewards/src/coupon/CouponWallet.stories.tsx` · `packages/rewards/src/coupon/CouponPicker.stories.tsx` · `packages/rewards/src/point/PointBalance.stories.tsx` · `packages/rewards/src/point/PointHistory.stories.tsx` · `packages/rewards/src/badge/BadgeShelf.stories.tsx` · `packages/rewards/src/badge/ProfileBadges.stories.tsx`
- 문서: `packages/rewards/README.md`
- 쓰지 않는 경우: 이벤트 · 쿠폰 · 포인트 운영(만들기 · 지급 · 회수) — 운영 화면은 선택 하위 경로 @skeleton/rewards/admin(항목 rewards-admin)에 있다 / 결제 화면 자체 — payment 가 그린다. 쿠폰을 결제에 적용하는 줄은 앱이 CouponPicker 와 payment 를 잇는다(두 패키지는 서로 import 하지 않는다) / 포인트를 쓰는 길 — 서버 API(PointWallet.spend)뿐이라 이 패키지에는 읽기만 있다
- 키워드: 출석, 출석 체크, 친구 초대, 초대 코드, 쿠폰, 쿠폰함, 쿠폰 코드, 포인트, 적립, 배지, 업적, 뱃지 / rewards, attendance, check-in, referral, invite friends, coupon, coupon wallet, points, loyalty, badge, badges, achievement

### `reviews` — 리뷰 · 평점 — 아무 대상(종류 + id)에 별점 1~5 · 본문 · 사진 리뷰. 별점 표시(「5점 만점에 4.3점」)와 고르기(라디오 묶음 · 화살표 키) · 평균 + 분포 막대(누르면 그 별점으로 거름) · 정렬 · 거르기 칩(구매 인증 · 사진) · 쪽 이동 · 구매 인증 배지 · 도움돼요 · 신고 대화상자 · 운영자가 숨긴 내 리뷰 안내 · 운영자 답글 · 쓰기/고치기 폼(사진 칸은 renderPhotos 로 앱이 storage 를 꽂는다) · 쓸 수 없는 까닭 문구(구매한 분만 · 이미 씀 · 숨겨져 잠김 · 로그인). 작성자는 이름#꼬리표만 - 계정 id 는 응답에도 화면에도 없다.

- 종류 · 상태: package · experimental
- 위치: `@skeleton/reviews` (`packages/reviews`)
- 켜는 법: `--packages reviews` — 함께 따라오는 패키지 `api-client` · `auth` · `legal` · `theme` · `time` · `tokens` · `ui` — `--with-sample` 로도 따라온다
- 필요한 것: `api-client` · `time` · `ui`
- 백엔드: 모듈 `review` · `review-jdbc` · 있으면 더 켜지는 `notification` · `idempotency` · 경로 `/api/v1/reviews`
- 주요 진입점: `createReviewsApi` · `useReviewConfig` · `useReviewSummary` · `useReviews` · `useReviewFilters` · `useCreateReview` · `useSetHelpful` · `RatingStars` · `RatingInput` · `ReviewSummary` · `ReviewList` · `ReviewItem` · `ReviewForm` · `writeBlockedMessage` · `defaultReviewsLabels` · `koReviewsLabels`
- 보고 따라 할 스토리: `packages/reviews/src/RatingStars.stories.tsx` · `packages/reviews/src/RatingInput.stories.tsx` · `packages/reviews/src/ReviewSummary.stories.tsx` · `packages/reviews/src/ReviewItem.stories.tsx` · `packages/reviews/src/ReviewList.stories.tsx` · `packages/reviews/src/ReviewForm.stories.tsx` · `packages/reviews/src/ReviewsPage.stories.tsx`
- 복사해 시작할 Patterns: `apps/storybook/src/patterns/DetailPage.stories.tsx` · `apps/storybook/src/patterns/ListPage.stories.tsx` · `apps/storybook/src/patterns/FormPage.stories.tsx`
- 문서: `packages/reviews/README.md`
- 쓰지 않는 경우: 운영 화면(신고 큐 · 숨김 · 답글 쓰기) — 선택 하위 경로 @skeleton/reviews/admin(항목 reviews-admin)에 있다 / 사진 올리기 — 패키지는 storage 를 모른다. 앱이 renderPhotos 에 @skeleton/storage 업로더를 꽂는다 / 구매 확인 · 보상 — 서버가 앱의 구매 신호로 verified 를 맞춘다. 이 패키지는 응답의 verified 를 그릴 뿐이다 / 댓글 · 대화 — 리뷰는 대상당 계정 하나, 별점이 있다. 글에 달리는 댓글은 board
- 키워드: 리뷰, 후기, 별점, 평점, 평균 별점, 구매 인증, 포토 리뷰, 사진 리뷰, 도움돼요, 리뷰 신고, 상품 후기 / reviews, ratings, star rating, rating distribution, verified purchase, helpful, photo reviews, report review, product reviews

### `inquiry` — 문의 · 의견 받기 — 한 줄 폼 ContactForm(종류 하나 고르기 · 내용 10~2000자 · 답장 받을 이메일(선택) · 앱이 꽂는 사람 확인 위젯 · 고지 자리) · useInquiryForm(상태 · 검증 · 전송, 문구를 모른다) · FaqList(자주 묻는 질문 접기 목록, 질문 · 답은 앱이 준다). 로그인 없이도 보내고 로그인했으면 계정이 붙는다. 「잘 받았어요」 화면 · 문항 · 개인정보 고지는 앱의 몫. 운영자 화면은 선택 내보내기 @skeleton/inquiry/admin — AdminInquiries(상태로 거르는 목록 · 쪽) · AdminInquiryDetail(본문 · 가린 이메일을 「보기」로 열람 · 답장 · 처리 표시, can('inquiry.handle')).

- 종류 · 상태: package · experimental
- 위치: `@skeleton/inquiry` (`packages/inquiry`)
- 켜는 법: `--packages inquiry` — 함께 따라오는 패키지 `api-client` · `auth` · `legal` · `theme` · `time` · `tokens` · `ui` — `--with-sample` 로도 따라온다
- 필요한 것: `api-client` · `time` · `ui`
- 백엔드: 모듈 `inquiry` · 있으면 더 켜지는 `inquiry-jdbc` · `captcha-turnstile` · `alert` · 경로 `/api/v1/inquiries`
- 주요 진입점: `createInquiryApi` · `useInquiryForm` · `ContactForm` · `FaqList` · `inquiryProblem` · `inquiryFieldProblems` · `defaultInquiryLabels` · `koInquiryLabels` · `@skeleton/inquiry/admin#AdminInquiries` · `@skeleton/inquiry/admin#AdminInquiryDetail` · `@skeleton/inquiry/admin#INQUIRY_PERMISSIONS` · `@skeleton/inquiry/admin#koInquiryAdminLabels`
- 보고 따라 할 스토리: `packages/inquiry/src/ContactForm.stories.tsx` · `packages/inquiry/src/FaqList.stories.tsx` · `packages/inquiry/src/admin/AdminInquiry.stories.tsx`
- 복사해 시작할 Patterns: `apps/storybook/src/patterns/FormPage.stories.tsx`
- 문서: `packages/inquiry/README.md` · `apps/sample/src/routes/HelpPage.tsx`
- 쓰지 않는 경우: 운영자 화면의 HTTP — @skeleton/inquiry/admin 은 InquiryAdminApi(list · get · reply · setStatus · revealReplyEmail)를 받는다. 경로 · 호출은 앱이 채운다(서버의 GET /api/v1/admin/inquiries 와 모양이 다르면 어댑터를 쓴다) / 티켓 · 대화 · 첨부가 있는 고객 지원 도구가 아니다 — 한 번 보내는 한 줄 폼이다 / 사람 확인 위젯을 포함하지 않는다 — 서버에 Turnstile 을 켰다면 앱이 @skeleton/captcha-turnstile 로 captcha 를 꽂는다(서버 기본은 통과) / 라우터를 모른다 — 폼 위치와 보낸 뒤 화면은 앱이 정한다
- 키워드: 문의, 문의하기, 의견 보내기, 피드백, 기능 제안, 오류 신고, 자주 묻는 질문, 도움말, 고객센터 / inquiry, contact form, feedback, feature request, bug report, faq, help center

### `job-queue` — 작업 큐 운영 화면(선택 내보내기 @skeleton/job-queue/admin) — AdminJobs(상태 · 종류로 거르는 목록 · 쪽) · AdminJobDetail(시도 횟수 · 마지막 오류 · 멎은 DEAD 작업 다시 시도). 데이터는 JobAdminApi(list · get · retry)로 받는다 - 경로 · HTTP 는 앱이 채운다. payload 는 개인정보가 섞일 수 있어 싣지 않는다.

- 종류 · 상태: package · experimental
- 위치: `@skeleton/job-queue` (`packages/job-queue`)
- 켜는 법: `--packages job-queue` — 함께 따라오는 패키지 `api-client` · `auth` · `legal` · `theme` · `time` · `tokens` · `ui`
- 필요한 것: `api-client` · `time` · `ui`
- 백엔드: 모듈 `job-queue-jdbc` · HTTP 를 열지 않는다(앱이 컨트롤러를 둔다)
- 주요 진입점: `@skeleton/job-queue/admin#AdminJobs` · `@skeleton/job-queue/admin#AdminJobDetail` · `@skeleton/job-queue/admin#koJobQueueLabels`
- 보고 따라 할 스토리: `packages/job-queue/src/admin/AdminJobs.stories.tsx`
- 문서: `packages/job-queue/README.md`
- 쓰지 않는 경우: 서버의 HTTP 운영 경로를 열지 않는다 — job-queue-jdbc 는 JobAdmin 서비스(목록 · 조회 · 다시 시도)만 주고, 컨트롤러(또는 DB 를 직접 읽는 어댑터)는 앱이 만든다 / 작업을 만들거나 지우거나 payload 를 보는 화면이 아니다 — DEAD 를 다시 대기로 돌리는 것까지다 / 실시간 갱신(폴링)은 없다 — 다시 시도를 누르면 그 앱의 조회를 다시 읽는다
- 키워드: 작업 큐, 작업 큐 운영, 다시 시도, 실패한 작업, 잡 큐 / job queue, background jobs, dead jobs, retry job, admin jobs

### `waiting-room` — 대기열(가상 대기실) — 오픈 전 줄 · 오픈 순간 무작위 섞기 · 그 뒤 온 순서로 줄을 세워 입장권을 받은 사람만 들여보내는 화면. WaitingRoomGate(페이지 앞 문: 입장하기 전엔 대기 화면, 입장하면 children) · useWaitingRoom(id).enter()(버튼 앞 문: 입장권을 기다렸다 돌려준다) · WaitingScreen(오픈 카운트다운 · 「내 앞에 N명」 · 예상 시간 · 진행 막대 · 「새로고침해도 순서는 그대로예요」) · createEntryHeaders(입장권을 X-Entry-Token 으로). 서버가 정한 간격으로 묻고 순번표는 새로고침해도 유지된다. 운영은 @skeleton/waiting-room/admin 의 AdminWaitingRoom(분당 입장 수 · 멈춤 / 다시 시작 · 닫기 · 5초 갱신 현황). 로그인한 사람만 줄을 선다.

- 종류 · 상태: package · experimental
- 위치: `@skeleton/waiting-room` (`packages/waiting-room`)
- 켜는 법: `--packages waiting-room` — 함께 따라오는 패키지 `api-client` · `auth` · `legal` · `theme` · `time` · `tokens` · `ui` — `--with-sample` 로도 따라온다
- 필요한 것: `api-client` · `ui`
- 백엔드: 모듈 `waiting-room` · 있으면 더 켜지는 `waiting-room-jdbc` · 경로 `/api/v1/waiting-rooms` · `/api/v1/admin/waiting-rooms`
- 주요 진입점: `createWaitingRoomApi` · `useWaitingRoom` · `useWaitingRoomEntry` · `WaitingRoomGate` · `WaitingScreen` · `WaitingRoomEntryError` · `createEntryHeaders` · `defaultWaitingRoomLabels` · `koWaitingRoomLabels` · `@skeleton/waiting-room/admin#createWaitingRoomAdminApi` · `@skeleton/waiting-room/admin#AdminWaitingRoom` · `@skeleton/waiting-room/admin#koWaitingRoomAdminLabels`
- 보고 따라 할 스토리: `packages/waiting-room/src/WaitingScreen.stories.tsx` · `packages/waiting-room/src/WaitingRoomGate.stories.tsx` · `packages/waiting-room/src/admin/AdminWaitingRoom.stories.tsx`
- 문서: `packages/waiting-room/README.md`
- 쓰지 않는 경우: 익명 대기열 — 줄은 계정 하나에 순번표 하나다(로그인한 사람만). 계정 없는 앱이 줄이 필요하면 그 앱이 자체로 만든다 / 예약 · 결제 자체 — 입장권만 준다. 입장권을 쓰는 쪽(자리 잡기 …)이 createEntryHeaders 로 헤더를 붙인다 / 대기실 만들기 화면 — 서버의 POST /api/v1/admin/waiting-rooms 는 있지만 이 패키지에 화면은 없다(AdminWaitingRoom 은 있는 방의 속도 · 멈춤 · 닫기 · 현황) / 라우터를 모른다 — 문을 어느 페이지에 두는지는 앱이 정한다
- 키워드: 대기열, 대기실, 가상 대기실, 줄 서기, 오픈 전 줄, 순번, 입장권, 선착순, 티켓팅 / waiting room, queue, virtual queue, line, pre-queue, queue position, entry token, ticketing

### `booking` — 좌석 지정 예약(공연 · 수업 자리 고르기) — SeatMap(구역 → 열 → 번호 배치도, 선택 가능 · 내 자리 · 선택 불가) · useSeatFeed(SSE 사건 + 스냅샷을 자리별 버전 v 로 맞춘다, 다시 붙으면 스냅샷을 다시 읽고 heldUntil 이 지나면 스스로 열림, 끊긴 동안 「다시 연결하는 중」) · 누르면 잡기 / 다시 누르면 놓기 / 남이 잡은 자리는 바로 선택 불가 · HoldPanel(남은 시간 · 금액 · 무료 확정 또는 결제하기 · 나가기) · SeatBooking(한 벌) · MyBookings. 결제를 시작하면 자리를 고정하고 결제창은 앱이 renderPayment 로 끼운다(@skeleton/payment 와 서로 import 하지 않는다). 대기실을 단 풀은 @skeleton/waiting-room 의 입장권을 헤더로 보낸다. 운영은 @skeleton/booking/admin 의 AdminBookingPools(풀 만들기 · 자리 범위로 넣기 · 막기 / 풀기 · 멈춤 · 현황).

- 종류 · 상태: package · experimental
- 위치: `@skeleton/booking` (`packages/booking`)
- 켜는 법: `--packages booking` — 함께 따라오는 패키지 `api-client` · `auth` · `legal` · `realtime` · `theme` · `time` · `tokens` · `ui` · `waiting-room` — `--with-sample` 로도 따라온다
- 필요한 것: `api-client` · `realtime` · `ui` · `waiting-room`
- 백엔드: 모듈 `booking` · 있으면 더 켜지는 `booking-jdbc` · `waiting-room` · `waiting-room-jdbc` · `payment` · `redis-core` · 경로 `/api/v1/booking` · `/api/v1/admin/booking/pools`
- 주요 진입점: `createBookingApi` · `createSeatFeed` · `createHoldController` · `createSseConnector` · `useSeatFeed` · `useSeatHold` · `useRemainingMs` · `SeatMap` · `HoldPanel` · `SeatBooking` · `MyBookings` · `bookingProblem` · `takenSeatIds` · `formatMoney` · `defaultBookingLabels` · `koBookingLabels` · `@skeleton/booking/admin#createBookingAdminApi` · `@skeleton/booking/admin#AdminBookingPools` · `@skeleton/booking/admin#expandSeatRange` · `@skeleton/booking/admin#koBookingAdminLabels`
- 보고 따라 할 스토리: `packages/booking/src/SeatMap.stories.tsx` · `packages/booking/src/HoldPanel.stories.tsx` · `packages/booking/src/SeatBooking.stories.tsx` · `packages/booking/src/admin/AdminBookingPools.stories.tsx`
- 문서: `packages/booking/README.md`
- 쓰지 않는 경우: 결제 화면 자체 — 결제 시작(checkout)까지만 한다. 주문(POST /payments/orders {itemType: "booking", itemRef: holdId} + Idempotency-Key)과 결제창은 앱이 @skeleton/payment 로 꽂는다 / 수량형(재고 N개) 예약 — 자리 하나하나를 고르는 좌석형이다 / 그림 편집 · 확대 축소가 있는 배치도 — 구역 → 열 → 번호 격자다 / 대기 화면 — 입장 줄은 @skeleton/waiting-room(WaitingRoomGate)이 맡는다. 대기실을 단 풀은 그 안에 SeatBooking 을 둔다 / 라우터를 모른다 — 페이지 위치는 앱이 정한다
- 키워드: 좌석 예약, 좌석 선택, 자리 고르기, 배치도, 좌석 배치도, 공연 예매, 티켓 예매, 선착순 예약, 자리 잡기 / seat booking, seat map, seat selection, reservation, ticket booking, hold seats, seat picker

### `video` — 영상 올리기 · 재생 — 큰 영상을 브라우저에서 저장소로 직접 올리고(조각 동시 올리기 · 실패한 조각만 다시 · 새로 고침 뒤 이어 올리기) 서버가 만드는 동안의 단계를 보인다. VideoUploadField(올리는 중 % → 준비 중 n% → 재생 가능 → 「다른 기기용 판 준비 중」 → 끝 / 실패 사유 문구 / 올리다 만 줄 안내 / 지우기) · useVideos(만드는 중이면 3초 폴링) · uploadVideo · VideoPlayer(포스터 + 재생 단추, 마스터 → 원본 단 → 호환 단 순서, 화질 칩 자동 / 720p / 원본, 네이티브 HLS 가 없으면 hls.js light 를 누를 때 지연 로드, 비공개 토큰이 끝나면 새 재생 허가로 같은 시각에서 이어 보기, 내려받기 단추 없음, 소리 판이 있으면 「영상 / 노래」 전환(노래 모드는 영상 조각을 받지 않고 같은 시각으로 잇는다 · 소리 판 실패 시 영상으로 복귀) · 화면이 꺼지면 자동으로 소리만(autoAudioWhenHidden) · 잠금화면 / 알림 / 이어폰 단추(Media Session, 이전 · 다음 또는 ±10초) · 전체 화면, 서버 허가 없이 같은 출처 주소 묶음(PlayerSource)으로도 재생, 재생 대기열이 엮는 onEnded · onPrevious · onNext). 재생 대기열 · 작은 재생기(PlayQueueProvider · usePlayQueue(currentIndex · 음량 volume / muted / canSetVolume) · MiniPlayer · QueueProgress / useQueueProgress 진행 막대 · QueueStage controls — 반복 · 셔플 · 다음 곡 목록 · 이 기기 저장 · 곡마다 같은 audio 요소를 다시 써서 화면이 꺼진 채 다음 곡으로 · 잠금화면 이전/다음)와 유튜브 항목(QueueStage · YoutubeStage, 영상으로만 · 오류는 자동으로 다음 곡 · 유튜브 자막 captions)과 곡 이름 바꾸기 retitle · 내용 바꾸기 update. 변환은 서버의 별도 일꾼이 하고 화면은 그 결과만 읽는다. hls.js 는 이 패키지의 의존이라 영상을 안 쓰는 앱은 받지 않는다.

- 종류 · 상태: package · experimental
- 위치: `@skeleton/video` (`packages/video`)
- 켜는 법: `--packages video` — 함께 따라오는 패키지 `api-client` · `auth` · `legal` · `theme` · `time` · `tokens` · `ui` — `--with-sample` 로도 따라온다
- 필요한 것: `api-client` · `ui`
- 백엔드: 모듈 `storage` · `storage-s3` · `video` · `video-jdbc` · 있으면 더 켜지는 `video-cloudrun` · 경로 `/api/v1/videos`
- 주요 진입점: `createVideoApi` · `uploadVideo` · `useVideos` · `videosKey` · `VideoUploadField` · `VideoPlayer` · `playerSourceOf` · `PlayQueueProvider` · `usePlayQueue` · `MiniPlayer` · `QueueStage` · `QueueProgress` · `useQueueProgress` · `YoutubeStage` · `UnsupportedVideoFileError` · `UploadPartError` · `contentTypeOf` · `defaultVideoUploadLabels` · `koVideoUploadLabels` · `defaultVideoPlayerLabels` · `koVideoPlayerLabels`
- 보고 따라 할 스토리: `packages/video/src/VideoUploadField.stories.tsx` · `packages/video/src/VideoPlayer.stories.tsx` · `packages/ui/src/FilePicker/FilePicker.stories.tsx`
- 문서: `packages/video/README.md`
- 쓰지 않는 경우: 움직이는 이미지(GIF · 움짤) 표시 — 영상 칸이 아니다(사진 표시 부품 쪽 후속 조각) / 이미지 · 일반 파일 올리기 — 사진은 @skeleton/storage 의 ImageUploadField, 그 밖의 파일은 FilePicker + useUpload / 라이브 방송 · 실시간 스트리밍 · 자막 · 광고 — 올려 둔 영상을 틀 뿐이다 / 영상 편집 · 자르기 · 썸네일 고르기 — 포스터는 서버가 한 장 만든다 / 내려받기 — 의도적으로 없다(저장소에 영상 한 덩어리가 없고 재생 목록 조각만 있다) / 변환 일꾼 자체 — 서버의 apps/video-worker 이고 이 패키지는 상태만 읽는다
- 키워드: 영상, 동영상, 영상 올리기, 영상 업로드, 영상 재생, 스트리밍, HLS, 노래, 재생 대기열, 재생목록, 미니 플레이어, 유튜브 영상, 셔플, 소리만 재생, 음악 재생, 백그라운드 재생, 잠금화면, 전체 화면, 화질 선택, 이어 올리기, 비공개 영상 / video, video upload, video player, hls, audio only, play queue, playlist, mini player, youtube embed, shuffle, audio mode, music player, background playback, media session, lock screen, fullscreen, streaming, resumable upload, quality selector, private video, transcoding

### `preview` — 기기 틀(폰 · 태블릿 세로/가로 · PC) 안 미리보기 무대 PreviewStage — 화면은 iframe 다리(PreviewFrameBridge)나 직접 렌더(content)로 · 맞추기 · PC 실제 크기 가로 밀기 · 펴기. 기기 치수 · 틀 크기 계산과 ko/en 문구. 크게 보기 PreviewViewer(넓은 결 막대 · 좁은 결 알약/판 · 배율 · 만지기 · 다시 재생 · 새 창 · 앱 보기 조건 칸).

- 종류 · 상태: package · experimental
- 위치: `@skeleton/preview` (`packages/preview`)
- 켜는 법: `--packages preview` — 함께 따라오는 패키지 `api-client` · `auth` · `legal` · `theme` · `time` · `tokens` · `ui`
- 필요한 것: `ui`
- 백엔드: 없음(프런트만)
- 주요 진입점: `PREVIEW_DEVICES` · `PC_WIDTHS` · `DEFAULT_PC_WIDTH` · `deviceViewport` · `outerSize` · `PreviewStage` · `PREVIEW_SANDBOX` · `defaultPreviewLabels` · `koPreviewLabels` · `DevicePicker` · `PreviewViewer` · `PreviewScreen` · `DeviceFrame`
- 보고 따라 할 스토리: `packages/preview/src/PreviewStage.stories.tsx` · `packages/preview/src/PreviewViewer.stories.tsx` · `packages/preview/src/PreviewViewer.narrow.stories.tsx`
- 문서: `packages/preview/README.md`
- 쓰지 않는 경우: 한 화면을 기기 틀 없이 반응형으로만 보이면 쓰지 않는다 — 앱 CSS 로 / 메시지 규약 · 편집 표시(구역 테두리 등)는 없다 — 앱의 다리가 한다 / 뒤로 가기로 닫기는 없다
- 키워드: 미리보기, 기기 틀, 폰 미리보기, 크게 보기, 방문자처럼 보기 / preview, device frame, phone preview, zoom preview, responsive preview

### `screening` — 금칙어 검수 운영 화면(선택 내보내기 @skeleton/screening/admin) — 사전 목록(종류 · 원문 · 다듬은 꼴 · 종류로 거르기) · 낱말 더하기 / 빼기(길이 밖 400 안내) · 검수 통계(날 · 종류 · 낱말별 표) · 거절 기록(커서 더 보기). 단추는 can(key) 로 숨긴다(보기 screening.read · 바꾸기 screening.manage). API 기준 경로를 주입해 어드민이 앱별 접두사를 붙여 쓴다.

- 종류 · 상태: package · experimental
- 위치: `@skeleton/screening` (`packages/screening`)
- 켜는 법: `--packages screening` — 함께 따라오는 패키지 `api-client` · `auth` · `legal` · `theme` · `time` · `tokens` · `ui`
- 필요한 것: `api-client` · `time` · `ui`
- 백엔드: 모듈 `screening` · `screening-jdbc` · 경로 `/api/v1/admin/screening`
- 주요 진입점: `createScreeningAdminApi` · `SCREENING_PERMISSIONS` · `@skeleton/screening/admin#AdminScreeningTerms` · `@skeleton/screening/admin#AdminScreeningStats` · `@skeleton/screening/admin#AdminScreeningRejections` · `@skeleton/screening/admin#koScreeningLabels`
- 보고 따라 할 스토리: `packages/screening/src/admin/AdminScreeningLogs.stories.tsx` · `packages/screening/src/admin/AdminScreeningTerms.stories.tsx`
- 문서: `packages/screening/README.md`
- 쓰지 않는 경우: 글을 올리기 전에 검사하는 쪽(작성 화면 · 검사 호출)은 이 패키지에 없다 — 앱이 서버의 screening.check 를 쓴다 / 백엔드 screening(+ -jdbc)의 skeleton.screening.admin.enabled=true 와 screening.read · screening.manage 권한이 있어야 열린다(검사는 서버, can 은 화면용) / 신고된 글의 처리는 moderation 이 맡는다
- 키워드: 금칙어, 금칙어 사전, 욕설 필터, 검수 통계, 거절 기록 / screening, banned words, profanity filter, word blocklist, admin screening

### `search` — 전문 검색 — 검색창(SearchBox: 입력 + 제출 단추) · 결과 화면(SearchResults: 종류 칩 · 개수 · 제목 링크 + 발췌 · 쪽 이동 · 빈/로딩/오류 · 「2글자 이상」 안내) · useSearch(입력 늦춤 · 이전 쪽 유지) · Highlight(서버가 준 [시작,끝) UTF-16 위치를 <mark> 로, 문자열은 글자로만). 종류 이름과 링크는 앱이 describe(type) 로 준다 - 패키지는 노트 · 상품을 모른다.

- 종류 · 상태: package · experimental
- 위치: `@skeleton/search` (`packages/search`)
- 켜는 법: `--packages search` — 함께 따라오는 패키지 `api-client` · `auth` · `legal` · `theme` · `time` · `tokens` · `ui` — `--with-sample` 로도 따라온다
- 필요한 것: `api-client` · `ui`
- 백엔드: 모듈 `search` · `search-jdbc` · 경로 `/api/v1/search`
- 주요 진입점: `createSearchApi` · `useSearch` · `isSearchable` · `SearchBox` · `SearchResults` · `Highlight` · `splitHighlights` · `defaultSearchLabels` · `koSearchLabels`
- 보고 따라 할 스토리: `packages/search/src/SearchBox.stories.tsx` · `packages/search/src/SearchResults.stories.tsx` · `packages/search/src/useSearch.stories.tsx`
- 복사해 시작할 Patterns: `apps/storybook/src/patterns/ListPage.stories.tsx`
- 문서: `packages/search/README.md` · `apps/sample/src/routes/SearchPage.tsx`
- 쓰지 않는 경우: 운영 재색인 화면 — 서버의 POST /api/v1/admin/search/rebuild 는 있지만 이 패키지에 화면은 없다(다음 판) / 자동 완성 · 오타 교정 · 형태소 분석 — 서버가 2글자 조각의 부분 문자열 일치만 한다 / 로그인 전 검색 — 서버 skeleton.search.http.allow-anonymous-read 를 앱이 켜야 열린다(견본은 꺼 둠, 머리말 검색창은 로그인한 사람에게만) / 라우터를 모른다 — 링크는 describe 의 href 와 renderLink 로 앱이 이동 방식을 정한다
- 키워드: 검색, 검색창, 검색 결과, 전문 검색, 하이라이트, 강조 표시, 통합 검색 / search, search box, search results, full-text search, highlight, mark matches

### `admin-dashboard` — 관리자 대시보드 — 기간 · 직전 기간 비교 · 숫자 타일 + 누르면 바뀌는 추이 그래프(SVG) · 탭 달린 순위 카드 · 퍼널 · 출처 배지와 신선도. DashboardView 한 덩어리와 부품, 60초 갱신 훅, 실시간 「지금 N명」 배지와 패널 편집 모드(카드 · 타일 끄기, 순서 바꾸기, 계정별 저장).

- 종류 · 상태: package · experimental
- 위치: `@skeleton/dashboard` (`packages/dashboard`)
- 켜는 법: `--packages dashboard` — 함께 따라오는 패키지 `api-client` · `auth` · `legal` · `theme` · `time` · `tokens` · `ui` — `--with-sample` 로도 따라온다
- 필요한 것: `api-client` · `time` · `ui`
- 백엔드: 모듈 `dashboard` · `dashboard-jdbc` · 있으면 더 켜지는 `dashboard-cloudflare` · `dashboard-ga` · 경로 `/api/v1/admin/dashboard`
- 주요 진입점: `createDashboardApi` · `useDashboard` · `useRanking` · `DashboardView` · `DashboardHeader` · `MetricTiles` · `MetricChart` · `RankingCard` · `RankingTable` · `TrendChart` · `FunnelBars` · `spanOf` · `deltaOf` · `formatValue` · `defaultDashboardLabels` · `koDashboardLabels` · `useRealtime` · `useDashboardZone` · `RealtimeBadge` · `RealtimePanel` · `useDashboardLayout` · `AppStatsCard` · `FunnelCard` · `HeatmapCard` · `useHeatmap` · `EditableCard` · `EditControls` · `ReturningCard` · `WaterfallCard` · `WaterfallBars` · `FlowCard` · `FlowDiagram`
- 보고 따라 할 스토리: `packages/dashboard/src/DashboardView.stories.tsx` · `packages/dashboard/src/MetricTiles.stories.tsx` · `packages/dashboard/src/RankingCard.stories.tsx` · `packages/dashboard/src/charts/TrendChart.stories.tsx` · `packages/dashboard/src/charts/FunnelBars.stories.tsx` · `packages/dashboard/src/WaterfallCard.stories.tsx` · `packages/dashboard/src/FlowCard.stories.tsx` · `packages/dashboard/src/DashboardEditor.stories.tsx` · `packages/dashboard/src/HeatmapCard.stories.tsx`
- 문서: `packages/dashboard/README.md`
- 쓰지 않는 경우: 방문 수를 세는 일 자체(Cloudflare · GA 가 센다) — 이 패키지는 서버가 모아 준 숫자를 그리기만 한다 / 공개 화면 · 일반 사용자용 통계 — 관리자(dashboard.read 권한) 전용 / 차트 라이브러리를 대신하지 않는다 — 선 · 퍼널 막대 세 꼴만 직접 그린다
- 키워드: 대시보드, 관리자 대시보드, 통계, 지표, 방문자 수, 퍼널, 그래프, 순위, 대시보드 편집, 카드 끄기 / dashboard, admin dashboard, analytics, metrics, kpi, funnel, trend chart, stats, dashboard layout edit, hide cards

### `board` — 게시판 — 글 · 중첩 댓글(대댓글) · 서버 설정으로 늘어나는 반응(좋아요 · 공감 …) · 운영자 숨김/고정, 작성자 표시(닉네임 · 탈퇴한 사용자 · 익명 — 작성자 id 는 그리지 않는다) · 내 것 판정(서버의 mine) · 작성자 선택기 자리(authorPicker 렌더 prop — 작성자 프로필을 쓰는 서버에서 authorRequired 가 켜지면 고른 authorId 를 싣는다) · 목록 · 상세 · 편집기 · 댓글 · 반응 부품과 훅(반응은 낙관적 갱신).

- 종류 · 상태: package · stable
- 위치: `@skeleton/board` (`packages/board`)
- 켜는 법: `--packages board` — 함께 따라오는 패키지 `api-client` · `auth` · `legal` · `theme` · `time` · `tokens` · `ui` — `--with-sample` 로도 따라온다
- 필요한 것: `api-client` · `time` · `ui`
- 백엔드: 모듈 `board` · `board-jdbc` · 있으면 더 켜지는 `notification` · `idempotency` · 경로 `/api/v1/boards`
- 주요 진입점: `createBoardApi` · `useBoardConfig` · `usePosts` · `usePost` · `useCreatePost` · `useReaction` · `PostList` · `PostDetail` · `PostEditor` · `CommentThread` · `BoardComments` · `AuthorName` · `ReactionBar` · `PostReactionBar` · `nestThread` · `isOwn` · `lastOwnAuthorId`
- 보고 따라 할 스토리: `packages/board/src/PostList.stories.tsx` · `packages/board/src/PostDetail.stories.tsx` · `packages/board/src/PostEditor.stories.tsx` · `packages/board/src/CommentThread.stories.tsx` · `packages/board/src/BoardComments.stories.tsx` · `packages/board/src/ReactionBar.stories.tsx` · `packages/board/src/BoardPage.stories.tsx`
- 복사해 시작할 Patterns: `apps/storybook/src/patterns/ListPage.stories.tsx` · `apps/storybook/src/patterns/DetailPage.stories.tsx` · `apps/storybook/src/patterns/FormPage.stories.tsx`
- 문서: `packages/board/README.md`
- 쓰지 않는 경우: 채팅 · 피드 · 실시간 대화 — 글 + 댓글 트리 모델이다 / 반응의 글자 · 아이콘은 패키지가 모른다 — 서버가 준 코드에 labels/icons 맵 prop 을 앱이 준다 / 게시판 만들기(관리)는 운영자 API — 화면은 없다
- 키워드: 게시판, 커뮤니티, 글쓰기, 댓글, 대댓글, 공감, 좋아요, 반응, 게시글, 운영자 숨김, 공지 고정, 작성자, 닉네임, 탈퇴한 사용자, 작성자 선택기 / board, forum, community, post, comment, reply, thread, reaction, like, moderation, bulletin board, author, nickname, deleted user, author picker

### `author-profile` — 작성자 프로필 — 한 계정의 여러 닉네임(서로 이어지지 않는다)을 글 · 댓글마다 골라 쓰기. AuthorPicker(게시판 authorPicker 렌더 prop 에 꽂는 선택기 — 접힌 상태는 고른 이름#꼬리표 하나 · 처음 값은 이 스레드 → 이 기기 기억 → 비어 있음 · 이 스레드에서 쓴 닉네임과 다른 것으로 바꿀 때만 확인(한 문장 + 「이대로 쓰기」 · 「되돌리기」)) · AuthorProfileManager(목록 · 추가 · 이름 바꾸기 · 삭제 확인 · 상한 · 오류) · useProfileDialog(선택기의 「닉네임 정하기」가 여는 관리 대화상자 — 쓰던 글 유지 · 닫으면 포커스가 선택기로) · createAuthorMemory(기기 기억 — 계정 id 는 저장소 키에만) · 클라이언트와 TanStack Query 훅. 계정 id 는 화면 어디에도 그리지 않는다.

- 종류 · 상태: package · stable
- 위치: `@skeleton/author-profile` (`packages/author-profile`)
- 켜는 법: `--packages author-profile` — 함께 따라오는 패키지 `api-client` · `auth` · `legal` · `theme` · `time` · `tokens` · `ui` — `--with-sample` 로도 따라온다
- 필요한 것: `api-client` · `ui`
- 백엔드: 모듈 `author-profile` · `author-profile-jdbc` · 있으면 더 켜지는 `board` · 경로 `/api/v1/author-profiles`
- 주요 진입점: `createAuthorProfileApi` · `useAuthorProfiles` · `useCreateAuthorProfile` · `useRenameAuthorProfile` · `useRemoveAuthorProfile` · `AuthorPicker` · `AuthorProfileManager` · `createAuthorMemory` · `useProfileDialog` · `isAuthorProfileFormError`
- 보고 따라 할 스토리: `packages/author-profile/src/AuthorPicker.stories.tsx` · `packages/author-profile/src/AuthorPicker.thread.stories.tsx` · `packages/author-profile/src/AuthorProfileManager.stories.tsx` · `packages/author-profile/src/AuthorProfileManager.edit.stories.tsx` · `packages/author-profile/src/ProfileDialog.stories.tsx`
- 문서: `packages/author-profile/README.md`
- 쓰지 않는 경우: 게시판 화면 자체 → board (이 패키지는 board 를 모른 채 authorPicker 자리에 꽂힌다) / 계정의 닉네임(가입 · 설정) → auth 의 계정 화면 — 이 패키지는 글에 붙는 별도 닉네임이다(계정 닉네임 줄은 auth 의 `showDisplayName: false` 로 숨길 수 있다) / 소개글 · 공개 프로필 페이지 → 만들지 않는다(표 구조만 막지 않는다). 프로필 사진은 앱이 꽂는 자리(AuthorProfileManager 의 picturePicker, 보통 @skeleton/storage ImageUploadField max=1) - 서버에 storage 가 있을 때만 줄마다 「사진」 단추가 생기고, 이 패키지는 storage 를 모른다 / 관리자가 프로필로 계정을 찾는 화면 → 없다(백엔드 admin 조회만)
- 키워드: 작성자 프로필, 프로필 선택, 부계정, 다중 닉네임, 익명 닉네임, 닉네임 여러 개, 프로필 관리, 기기 기억 / author profile, profile picker, multiple nicknames, alias, pseudonym, persona, profile manager, remembered profile

### `workspace` — 워크스페이스(팀) 사용자 화면 — 주소 `/w/<slug>/…` 에서 팀을 읽는 WorkspaceProvider/useWorkspace(탭마다 독립 · 옛 slug 는 새 주소로 replace · 풀린 id 를 X-Workspace-Id 헤더로: createWorkspaceHeaders) · WorkspaceSwitcher(머리줄 팀 고르기 + 새 워크스페이스) · CreateWorkspaceForm(이름 + 주소 이름) · WorkspaceSettings(이름 · 주소 이름 · 멤버 표: 역할 고르기 · 내보내기 · 소유권 이전 · 탈퇴, 단추는 역할로 숨김) · 「마지막에 쓴 팀」 기억은 첫 화면으로 보낼 때만. 라우터를 모른다(앱이 slug 와 이동 콜백을 준다). WorkspaceInvitations(여러 주소 초대 · 한 번에 20개 · 대기 표 · 만료 표시 · 재발송 · 취소 · 좌석 n / 상한 · 결과 invited / alreadyInvited / seatLimited) · AcceptInvitation(/invite — 미리보기 → 로그인 안 했으면 「로그인 · 가입 후 수락」, 토큰은 주소창에서 지우고 이 탭 저장소에, 돌아와 수락 → 앱이 그 워크스페이스로 이동 · 오류 코드별 문장). 운영자 목록은 @skeleton/workspace/admin(항목 workspace-admin).

- 종류 · 상태: package · experimental
- 위치: `@skeleton/workspace` (`packages/workspace`)
- 켜는 법: `--packages workspace` — 함께 따라오는 패키지 `api-client` · `auth` · `legal` · `theme` · `time` · `tokens` · `ui` — `--with-sample` 로도 따라온다
- 필요한 것: `api-client` · `time` · `ui`
- 백엔드: 모듈 `workspace` · `workspace-jdbc` · 경로 `/api/v1/workspaces` · `/api/v1/workspace-invitations`
- 주요 진입점: `createWorkspaceApi` · `useWorkspaces` · `useWorkspaceBySlug` · `useWorkspaceMembers` · `useCreateWorkspace` · `useUpdateWorkspace` · `useSetMemberRole` · `useRemoveMember` · `useTransferOwnership` · `useLeaveWorkspace` · `WorkspaceProvider` · `useWorkspace` · `createCurrentWorkspace` · `createWorkspaceHeaders` · `createLastWorkspaceMemory` · `pickLandingSlug` · `WorkspaceSwitcher` · `CreateWorkspaceForm` · `WorkspaceSettings` · `memberActions` · `koWorkspaceLabels` · `defaultWorkspaceLabels` · `useWorkspaceInvitations` · `useInviteMembers` · `useResendInvitation` · `useRevokeInvitation` · `useInvitationPreview` · `useAcceptInvitation` · `WorkspaceInvitations` · `AcceptInvitation` · `takeInvitationToken` · `parseInviteEmails`
- 보고 따라 할 스토리: `packages/workspace/src/WorkspaceSwitcher.stories.tsx` · `packages/workspace/src/CreateWorkspaceForm.stories.tsx` · `packages/workspace/src/WorkspaceProvider.stories.tsx` · `packages/workspace/src/WorkspaceSettings.stories.tsx` · `packages/workspace/src/WorkspaceInvitations.stories.tsx` · `packages/workspace/src/AcceptInvitation.stories.tsx`
- 문서: `packages/workspace/README.md`
- 쓰지 않는 경우: 서비스 운영자의 역할 · 권한(authz) → auth 의 역할 화면 — 워크스페이스 역할(소유자 · 관리자 · 멤버)은 멤버십 한 줄의 값이라 서로 섞지 않는다 / 운영자의 워크스페이스 목록 → 선택 하위 경로 @skeleton/workspace/admin(항목 workspace-admin). 초대 메일 본문 · 링크 주소는 서버가 만든다(skeleton.workspace.mail.link-base-url + /invite?token=…) — 이 패키지는 그 주소의 수락 화면만 그린다 / 앱 데이터에 팀 경계를 거는 일 → 앱이 한다(요청 헤더 X-Workspace-Id + 서버의 CurrentWorkspace 검사, 캐시 키에는 팀 id) / 좌석 요금 · 팀 결제 → 만들지 않는다(좌석 상한 계약만 서버에 있다)
- 키워드: 워크스페이스, 팀, 조직, 멤버 관리, 소유권 이전, 팀 전환, 팀 만들기, 멀티 테넌트, 주소 이름, 초대, 팀 초대, 초대 수락, 좌석 / workspace, team, organization, org, tenant, multi-tenant, members, switch workspace, transfer ownership, slug, invite, invitation, accept invitation, seats

### `storage` — 파일 업로드 — 검증 → presign → 브라우저에서 스토리지로 직접 PUT(진행률 · 취소 · 멀티파트)과 useUpload 훅, 올린 뒤 서버 검사(완료 호출)와 사진 부품(ImageUploadField · StoredImage · useFilePreview).

- 종류 · 상태: package · stable
- 위치: `@skeleton/storage` (`packages/storage`)
- 켜는 법: `--packages storage` — 함께 따라오는 패키지 `api-client` · `auth` · `legal` · `theme` · `time` · `tokens` · `ui` — `--with-sample` · `--with-workbench` 로도 따라온다
- 필요한 것: `api-client` · `ui`
- 백엔드: 모듈 `storage` · `storage-s3` · 있으면 더 켜지는 `storage-image` · `storage-image-jdbc` · 경로 `/api/v1/storage`
- 주요 진입점: `createStorageApi` · `createUploader` · `useUpload` · `validateFile` · `storageEndpoints` · `createXhrTransport` · `ImageUploadField` · `StoredImage` · `useFilePreview`
- 보고 따라 할 스토리: `packages/storage/src/ImageUploadField.stories.tsx` · `packages/storage/src/StoredImage.stories.tsx` · `packages/storage/src/useUpload.stories.tsx` · `packages/ui/src/FilePicker/FilePicker.stories.tsx` · `packages/ui/src/Progress/Progress.stories.tsx`
- 문서: `packages/storage/README.md`
- 쓰지 않는 경우: 표시용 변환본(srcset · 여러 크기)은 이 패키지가 만들지 않는다 — 서버 storage-image 모듈이 만들고 StoredImage 가 그린다(올리기 전 브라우저에서 WebP 로 줄이는 건 createUploader 의 webp 옵션) / 업로드 화면 한 장(Pattern)은 없다 — 사진은 ImageUploadField, 그 밖의 파일은 FilePicker + useUpload + Progress 를 상세 화면의 한 구역으로 조립한다
- 키워드: 파일 업로드, 이미지 업로드, 첨부파일, 프리사인, 대용량 업로드, 멀티파트, S3, 사진 업로드, 썸네일, 미리보기, 업로드 검사 / file upload, image upload, attachment, presigned url, multipart, s3, r2, upload progress, photo upload, thumbnail, image preview, srcset, upload inspection

### `payment` — 결제 한 벌 — 장부 API(주문 만들기 · 승인 · 내 결제 내역 · 환불 요청/거둠) · TanStack Query 훅(CONFIRMING 동안만 되묻는 useOrder) · 토스 결제창 열기(openCheckout) · 돌아온 주소 읽기(readCheckoutReturn) · 오류 코드, 화면 부품(상태 알약 · 결제 내역 · 결과 · 한 건 + 환불 줄 · 환불 요청 창 · 테스트 결제 표시 — 문구는 labels prop, 한국어는 koPaymentLabels, 카드는 「현대카드 ····1234」), 구독(자동결제 — 플랜 카드 · 카드 등록 창 열기 openBillingAuth · 내 구독 카드 · 해지 확인 창 · 백엔드 payment.subscription.enabled 가 켜진 앱만), 그리고 장부 없이 쓰는 얇은 호출(승인/취소/환불 경로는 앱이 정한다).

- 종류 · 상태: package · experimental
- 위치: `@skeleton/payment` (`packages/payment`)
- 켜는 법: `--packages payment` — 함께 따라오는 패키지 `api-client` · `auth` · `legal` · `theme` · `time` · `tokens` · `ui` — `--with-sample` · `--with-workbench` 로도 따라온다
- 필요한 것: `api-client` · `time` · `ui`
- 백엔드: 모듈 `payment` · `payment-jdbc` · `payment-toss` | `payment-stripe` 중 하나 이상 · 있으면 더 켜지는 `payment-paddle` · `payment-kakaopay` · `payment-naverpay` · `catalog` · `catalog-jdbc` · HTTP 를 열지 않는다(앱이 컨트롤러를 둔다)
- 주요 진입점: `createPaymentLedgerApi` · `usePaymentConfig` · `useCreateOrder` · `useConfirmOrder` · `useAbandonOrder` · `useOrder` · `useOrders` · `useRequestRefund` · `useWithdrawRefund` · `createSubscriptionApi` · `useSubscriptionPlans` · `useMySubscription` · `useStartSubscription` · `useActivateSubscription` · `useCancelSubscription` · `openCheckout` · `readCheckoutReturn` · `openBillingAuth` · `readBillingReturn` · `isPaymentLedgerError` · `declineDetail` · `PaymentLedgerErrorCodes` · `OrderStatusBadge` · `OrderList` · `PaymentResult` · `OrderSummary` · `RefundRequestDialog` · `TestModeNotice` · `EasyPayButtons` · `easyPaysFor` · `readKakaoPayReturn` · `readNaverPayReturn` · `checkoutCanOpen` · `checkoutToOpen` · `useQuote` · `SettlementBadge` · `discountLines` · `discountErrorMessage` · `SubscriptionPlanList` · `SubscriptionStatusBadge` · `MySubscriptionCard` · `CancelSubscriptionDialog` · `koPaymentLabels` · `formatMoney` · `cardDisplay` · `createPaymentApi` · `confirmRequestFromTossRedirect` · `isPaymentError` · `PAYMENT_ERROR_CODES` · `PaymentRedirectError` · `createCatalogApi` · `useCatalogProducts`
- 보고 따라 할 스토리: `packages/payment/src/OrderStatusBadge.stories.tsx` · `packages/payment/src/OrderList.stories.tsx` · `packages/payment/src/PaymentResult.stories.tsx` · `packages/payment/src/OrderSummary.stories.tsx` · `packages/payment/src/RefundRequestDialog.stories.tsx` · `packages/payment/src/TestModeNotice.stories.tsx` · `packages/payment/src/EasyPayButtons.stories.tsx` · `packages/payment/src/SubscriptionPlanList.stories.tsx` · `packages/payment/src/MySubscriptionCard.stories.tsx` · `packages/payment/src/CancelSubscriptionDialog.stories.tsx`
- 문서: `packages/payment/README.md`
- 쓰지 않는 경우: 운영자 화면은 이 진입점에 없다 — 선택 하위 경로 @skeleton/payment/admin(항목 payment-admin)에 있다. 사용자 쪽 부품은 상품을 모른다(주문 이름 orderName 을 그대로 보인다), 계정 id 는 그리지 않는다 / 결제창과 카드 등록 창은 토스(TOSS_PAYMENT_WINDOW · TOSS_BILLING_AUTH)만 안다 — 스트라이프 창은 없다(모르는 kind 는 openCheckout · openBillingAuth 가 던진다). 구독은 1차(플랜 하나를 고르고 해지 예약)뿐이고 플랜 변경 · 운영자 구독 화면은 없다 / 장부 API(createPaymentLedgerApi · 훅)는 백엔드 장부 저장 모듈 payment-jdbc 가 있어야 열린다 — 없으면 createPaymentApi 로 앱이 연 경로를 부른다(주문 · 금액 검증 컨트롤러는 앱 코드) / 구매자 이름 · 이메일 · 전화번호를 결제창에 넘기지 않고 카드 번호도 다루지 않는다(서버가 카드사 코드 + 끝 네 글자만 준다)
- 키워드: 결제, 토스, 스트라이프, 환불, 카드 결제, 결제 승인, 유료, 결제 내역, 환불 요청, 결제 결과, 결제 화면, 테스트 결제, 구독, 정기결제, 자동결제, 해지 예약, 가격표, 상품 가격, 행사가 / payment, toss, stripe, checkout, refund, billing, paid, payment history, refund request, payment result, test payment, subscription, recurring billing, billing auth, plan, pricing table, product price, sale price

### `captcha-turnstile` — 봇 방지 — Cloudflare Turnstile 스크립트 로더 · <Turnstile> · 토큰 훅 · 요청에 토큰 붙이기.

- 종류 · 상태: package · stable
- 위치: `@skeleton/captcha-turnstile` (`packages/captcha-turnstile`)
- 켜는 법: `--packages captcha-turnstile` — 함께 따라오는 패키지 `api-client` · `auth` · `legal` · `theme` · `time` · `tokens` · `ui` — `--with-sample` · `--with-workbench` 로도 따라온다
- 백엔드: 모듈 `captcha-turnstile` · HTTP 를 열지 않는다(앱이 컨트롤러를 둔다)
- 주요 진입점: `loadTurnstile` · `Turnstile` · `useTurnstileToken` · `attachTurnstileToken` · `turnstileHeaders`
- 보고 따라 할 스토리: `packages/captcha-turnstile/src/Turnstile.stories.tsx`
- 문서: `packages/captcha-turnstile/README.md`
- 쓰지 않는 경우: 토큰 검증은 백엔드(TurnstileVerifier)가 한다 — 이 패키지는 받아서 붙이기만 / reCAPTCHA · hCaptcha 는 없다
- 키워드: 캡차, 봇 방지, 스팸 방지, 로봇 확인, 가입 폼 보호 / captcha, turnstile, bot protection, cloudflare, spam protection

### `ads` — 웹 보상형 광고(Google Ad Manager GPT rewarded) — 앱 버튼 → 세션 열기 → 광고 준비 → 보상 내용을 적은 동의 창 → [보기] 클릭 안에서만 재생 → 보상 요청(세션당 한 번) → 보상 받음 / 중간에 닫음 / 광고 없음 / 하루 상한 / 실패. useRewardedAd · RewardedAdPrompt · createRewardedAd(React 없는 흐름 컨트롤러) · createWebRewardedApi · loadGoogletag(스크립트 한 번 · 재시도) · createFakeGoogletag(로컬 · 시험용 가짜, 미디어가 없어 소리가 나지 않는다). 광고 시청을 서버가 증명하지는 못하므로 남용은 서버의 1회용 세션 · 최소 경과 시간 · 하루 상한이 막는다.

- 종류 · 상태: package · experimental
- 위치: `@skeleton/ads` (`packages/ads`)
- 켜는 법: `--packages ads` — 함께 따라오는 패키지 `api-client` · `auth` · `legal` · `theme` · `time` · `tokens` · `ui`
- 필요한 것: `api-client` · `ui`
- 백엔드: 모듈 `ads-web-rewarded` · `ads-web-rewarded-jdbc` · 경로 `/api/v1/ads/web-rewarded/sessions`
- 주요 진입점: `useRewardedAd` · `RewardedAdPrompt` · `createRewardedAd` · `createWebRewardedApi` · `loadGoogletag` · `createFakeGoogletag`
- 보고 따라 할 스토리: `packages/ads/src/RewardedAdPrompt.stories.tsx`
- 문서: `packages/ads/README.md`
- 쓰지 않는 경우: 배너 · 전면 광고는 없다 — 보상형(rewarded) 광고 단위 하나만 다룬다 / 보상의 근거는 브라우저 신호다 — 서버 한도가 남용을 막는다(구글이 서명한 시청 증명은 아니다) / AdMob 앱 광고 · 광고 네트워크 갈아 끼우기 · 동의 관리(CMP/TCF) 배너는 없다
- 키워드: 보상형 광고, 광고 보고 보상, 리워드 광고, 광고 시청, 웹 광고, 구글 광고 / rewarded ad, rewarded web, watch ad for reward, google publisher tag, gpt, ad manager, web ads

### `seo` — 검색 · 공유 미리보기 — 제목 · 설명 · canonical · OG/Twitter · hreflang · JSON-LD 를 SPA(effect)와 SSR(문자열)에서 같은 규칙으로, 빌드 때 sitemap.xml · robots.txt 까지.

- 종류 · 상태: package · stable
- 위치: `@skeleton/seo` (`packages/seo`)
- 켜는 법: `--packages seo` — 함께 따라오는 패키지 `api-client` · `auth` · `legal` · `theme` · `time` · `tokens` · `ui` — `--ssr` · `--with-sample` 로도 따라온다
- 백엔드: 없음(프런트만)
- 주요 진입점: `buildHeadSpec` · `renderHeadHtml` · `useSeo` · `Seo` · `SeoProvider` · `applyHead` · `sitemapXml` · `robotsTxt` · `faqLd` · `breadcrumbLd` · `@skeleton/seo/vite#seoFiles`
- 보고 따라 할 스토리: `packages/seo/src/Seo.stories.tsx`
- 문서: `packages/seo/README.md`
- 쓰지 않는 경우: 분석 · 추적 코드는 없다 / SPA 는 첫 HTML 이 비어 링크 미리보기 크롤러가 머리를 못 읽는다 — 노출이 중요하면 서버 렌더 앱(app-starter-ssr)
- 키워드: 검색 노출, SEO, 메타 태그, OG 이미지, 링크 미리보기, 사이트맵, 구조화 데이터 / seo, meta tags, open graph, twitter card, canonical, sitemap, robots.txt, json-ld

### `marketing` — 공개 페이지 조립 부품 — Hero · 기능 · FAQ · 후기 · CTA · 푸터 · 요금제(월/연) · 쿠키 동의 · 약관 문서 페이지 · 404/500/점검 화면.

- 종류 · 상태: package · stable
- 위치: `@skeleton/marketing` (`packages/marketing`)
- 켜는 법: `--packages marketing` — 함께 따라오는 패키지 `api-client` · `auth` · `legal` · `theme` · `time` · `tokens` · `ui` — `--with-sample` 로도 따라온다
- 필요한 것: `time` · `ui`
- 백엔드: 없음(프런트만)
- 주요 진입점: `Hero` · `FeatureGrid` · `FaqAccordion` · `Testimonial` · `CtaBand` · `SiteFooter` · `PricingTable` · `ConsentBanner` · `createConsentStore` · `LegalDocumentPage` · `NotFoundPage` · `ServerErrorPage` · `MaintenancePage` · `createAnalyticsLoader` · `createSignupSourceCapture`
- 보고 따라 할 스토리: `packages/marketing/src/sections/Sections.stories.tsx` · `packages/marketing/src/pricing/PricingTable.stories.tsx` · `packages/marketing/src/consent/ConsentBanner.stories.tsx` · `packages/marketing/src/legal/LegalDocumentPage.stories.tsx` · `packages/marketing/src/status/StatusPage.stories.tsx`
- 복사해 시작할 Patterns: `packages/marketing/src/patterns/Landing.stories.tsx` · `packages/marketing/src/patterns/Pricing.stories.tsx` · `packages/marketing/src/patterns/LegalDocument.stories.tsx` · `packages/marketing/src/patterns/NotFound.stories.tsx`
- 문서: `packages/marketing/README.md`
- 쓰지 않는 경우: 법적 효력이 있는 약관 — 템플릿일 뿐이다(법률 검토 필요) / 분석 · 추적 — 동의 저장소만 있고 추적 코드는 없다 / 블로그 · CMS 콘텐츠 관리는 없다
- 키워드: 랜딩, 랜딩 페이지, 홈페이지, 요금제, 가격표, FAQ, 약관, 개인정보처리방침, 쿠키 동의, 404 페이지, 푸터, 방문 통계 코드, GA 동의 뒤 로드 / landing page, marketing site, pricing table, faq, terms of service, privacy policy, cookie consent, 404 page, hero, footer, analytics loader, gtag after consent, cloudflare web analytics beacon

### `legal` — 법적 문서 · 동의 — 서버의 약관 읽기(마크다운 · 판 · 효력일) · 가입 동의 체크리스트(필수/선택 · 전체 동의 · 문서 다이얼로그) · 첫 로그인과 새 판 재동의(403 LEGAL.RECONSENT_REQUIRED 를 api-client 계층에서 받아 동의 뒤 막힌 호출을 다시 보낸다) · 동의 설정(이력 · 선택 동의 철회).

- 종류 · 상태: package · stable
- 위치: `@skeleton/legal` (`packages/legal`)
- 켜는 법: 모든 프로젝트에 들어간다
- 필요한 것: `api-client` · `ui`
- 백엔드: 모듈 `legal` · `legal-jdbc` · 경로 `/api/v1/legal`
- 주요 진입점: `createLegalApi` · `createReconsentController` · `ReconsentGate` · `SignUpConsents` · `ConsentChecklist` · `ConsentSettings` · `ApiLegalDocumentPage` · `DocumentDialog` · `useLegalDocuments` · `useMyConsents`
- 보고 따라 할 스토리: `packages/legal/src/ConsentChecklist.stories.tsx` · `packages/legal/src/SignUpConsents.stories.tsx` · `packages/legal/src/ReconsentGate.stories.tsx` · `packages/legal/src/ConsentSettings.stories.tsx` · `packages/legal/src/ApiLegalDocumentPage.stories.tsx`
- 문서: `packages/legal/README.md`
- 쓰지 않는 경우: 백엔드가 없거나 legal 모듈이 없는 사이트의 정적 약관은 marketing 의 LegalDocumentPage 를 쓴다 / 문서 본문 · 사실(회사명 …) · 검토 상태는 백엔드 소관이다 — 이 패키지는 서버가 준 마크다운을 그린다 / 쿠키 · 추적 동의는 marketing 의 ConsentBanner(브라우저 저장)
- 키워드: 약관 동의, 가입 동의 체크박스, 재동의, 개인정보 동의, 마케팅 수신 동의, 동의 철회, 약관 개정 / terms consent, sign-up consent checkbox, re-consent, privacy consent, marketing opt-in, withdraw consent, terms update

### `time` — 글로벌 시간 — 순간 · 달력 날짜 · 현지+내 시간대 3종 포맷, 서버 시각 보정(카운트다운), 국가→시간대, 오늘의 날짜.

- 종류 · 상태: package · stable
- 위치: `@skeleton/time` (`packages/time`)
- 켜는 법: 모든 프로젝트에 들어간다
- 백엔드: 모듈 `time` · HTTP 를 열지 않는다(앱이 컨트롤러를 둔다)
- 주요 진입점: `formatInstant` · `formatDate` · `formatDual` · `formatRelative` · `todayInZone` · `createServerClock` · `userTimeZone`
- 보고 따라 할 스토리: `packages/time/src/formats.stories.tsx`
- 문서: `packages/time/README.md`
- 쓰지 않는 경우: 문구 번역 → i18n / new Date('YYYY-MM-DD') 로 달력 날짜를 만들지 않는다 — formatDate
- 키워드: 시간, 날짜 표시, 시간대, 타임존, 서버 시각, 카운트다운, 상대 시간 / time, date format, timezone, server clock, countdown, relative time

### `theme` — 라이트/다크/시스템 테마 — 토글 · 토스트 테마 · 첫 칠 전 스크립트(깜빡임 방지) · Vite 플러그인.

- 종류 · 상태: package · stable
- 위치: `@skeleton/theme` (`packages/theme`)
- 켜는 법: 모든 프로젝트에 들어간다
- 백엔드: 없음(프런트만)
- 주요 진입점: `initTheme` · `useTheme` · `setTheme` · `ThemeToggle` · `ThemedToaster` · `PRE_PAINT_SCRIPT` · `@skeleton/theme/vite#themePrePaint`
- 보고 따라 할 스토리: `packages/theme/src/ThemeToggle.stories.tsx` · `packages/theme/src/ThemedToaster.stories.tsx`
- 문서: `packages/theme/README.md`
- 쓰지 않는 경우: 색 값을 정하는 곳이 아니다 → tokens (theme 는 data-theme 전환만)
- 키워드: 다크 모드, 테마, 라이트 모드, 다크 테마 / dark mode, theme, light mode, color scheme

### `tokens` — 디자인 토큰 — 색 · 간격 · 모서리 · 글자 크기의 단일 정본(tokens.json)과 생성기 → tokens.css(라이트/다크)와 Flutter 용 Dart 파일(--dart), 날값 검출 테스트 도구.

- 종류 · 상태: package · stable
- 위치: `@skeleton/tokens` (`packages/tokens`)
- 켜는 법: 모든 프로젝트에 들어간다
- 백엔드: 없음(프런트만)
- 주요 진입점: `findRawColors` · `findRawLayout` · `contrast` · `themeVars`
- 보고 따라 할 스토리: `apps/storybook/src/tokens/Tokens.stories.tsx`
- 문서: `packages/tokens/README.md` · `docs/design-tokens.md`
- 쓰지 않는 경우: 화면 CSS 에 색 · 간격 날값을 쓰지 않는다 — var(--…) 의미 토큰 / 생성물(tokens.css · docs/design-tokens.md 표)을 손으로 고치지 않는다 — pnpm tokens
- 키워드: 디자인 토큰, 색상, 브랜드 색, 간격, 디자인 시스템, 색 바꾸기, 플러터 색 / design tokens, colors, brand color, spacing, design system, css variables, flutter tokens

### `ui` — 화면 부품 — Button · Input/Field · Select · Table · Pagination · Dialog · Drawer(옆 · 아래 판) · Carousel · Tabs · AppShell · Combobox · DatePicker · MarkdownView 와 움직임 기본 훅(useReveal · useCountUp · startViewTransition — 모션 감소면 바로 끝 모양) 등, 모두 스토리 + play + 접근성 테스트.

- 종류 · 상태: package · stable
- 위치: `@skeleton/ui` (`packages/ui`)
- 켜는 법: 모든 프로젝트에 들어간다
- 필요한 것: `api-client` · `time`
- 백엔드: 없음(프런트만)
- 주요 진입점: `Button` · `Input` · `Field` · `FormProblems` · `Select` · `Table` · `Pagination` · `Dialog` · `Drawer` · `Carousel` · `useReveal` · `useCountUp` · `startViewTransition` · `Tabs` · `AppShell` · `PageHeader` · `PageBack` · `EmptyState` · `LoadState` · `mergeLabels` · `formatMoney` · `showApiError` · `toastPromise` · `@skeleton/ui/router#useUnsavedGuard` · `@skeleton/ui#NumberStepper` · `@skeleton/ui#FilterChip` · `@skeleton/ui/router#LinkButton` · `@skeleton/ui/router#createChunk` · `@skeleton/ui/router#ChunkPage` · `@skeleton/ui/testing#WithQuery`
- 보고 따라 할 스토리: `packages/ui/src/Button/Button.stories.tsx` · `packages/ui/src/Field/Field.stories.tsx` · `packages/ui/src/Table/Table.stories.tsx` · `packages/ui/src/Dialog/Dialog.stories.tsx` · `packages/ui/src/Drawer/Drawer.stories.tsx` · `packages/ui/src/Carousel/Carousel.stories.tsx` · `packages/ui/src/motion/Motion.stories.tsx` · `packages/ui/src/AppShell/AppShell.stories.tsx`
- 복사해 시작할 Patterns: `apps/storybook/src/patterns/DashboardPage.stories.tsx` · `apps/storybook/src/patterns/ListPage.stories.tsx` · `apps/storybook/src/patterns/FormPage.stories.tsx` · `apps/storybook/src/patterns/DetailPage.stories.tsx` · `apps/storybook/src/patterns/LoginPage.stories.tsx` · `apps/storybook/src/patterns/SettingsPage.stories.tsx`
- 문서: `packages/ui/README.md` · `docs/ui-catalog.md`
- 쓰지 않는 경우: 날 <button> · <input> · <select> · <textarea> · <dialog> 를 쓰지 않는다 — ESLint 가 막는다 / 부품이 API 를 부르지 않는다(props 만) · 사용자에게 보이는 문구는 prop
- 키워드: 버튼, 입력창, 폼, 표, 테이블, 모달, 다이얼로그, 드로어, 캐러셀, 움직임, 탭, 페이지네이션, 레이아웃, 컴포넌트, 드롭다운, 토스트, 날짜 선택 / button, input, form, table, modal, dialog, drawer, carousel, motion, tabs, pagination, layout, components, dropdown, toast, date picker

### `app-starter` — SPA 스타터 — 라우터 · AppShell · 테마 토글 · API 클라이언트 · 로그인 · 보호 라우트가 이어진 출발점(새 프로젝트의 앱이 된다).

- 종류 · 상태: app · stable
- 위치: `starter` (`apps/starter`)
- 켜는 법: 모든 프로젝트에 들어간다
- 필요한 것: `api-client` · `auth` · `theme` · `time` · `tokens` · `ui`
- 백엔드: 모듈 `account` · `account-jdbc` · `account-password` · `alert` · `auth` · `auth-password` · `auth-session` · `auth-session-jdbc` · `auth-social` · `captcha-turnstile` · `db-postgresql` · `idempotency` · `job-queue-jdbc` · `legal` · `legal-jdbc` · `migration` · `migration-flyway` · `notification-mail` · `persistence-jdbc` · `platform` · `time` · 경로 `/api/v1` · `/api/v1/project-hello` · 짝 앱 `apps/api`
- 주요 진입점: `apps/starter/src/main.tsx` · `apps/starter/src/routes/routes.tsx` · `apps/starter/src/api/client.ts` · `apps/starter/src/auth/session.ts` · `apps/starter/src/layouts/RootLayout.tsx`
- 문서: `AGENTS.md`
- 쓰지 않는 경우: 서버가 첫 HTML 을 그려야 하면(검색 노출 · 링크 미리보기) → app-starter-ssr / 복사 후 안 쓰는 것은 지운다 — 스타터는 최소다
- 키워드: 스타터, SPA, 시작 템플릿, 새 앱, 프런트 시작 / starter, spa, boilerplate, vite react, frontend start

### `app-starter-ssr` — 서버 렌더 스타터 — Node 서버가 첫 응답을 그리고 브라우저가 이어받는다(plain Vite SSR · Dockerfile · 라우트별 제목 · 설명 · 데이터 미리 가져오기).

- 종류 · 상태: app · stable
- 위치: `starter-ssr` (`apps/starter-ssr`)
- 켜는 법: `--ssr` — 함께 따라오는 패키지 `seo`
- 필요한 것: `api-client` · `auth` · `seo` · `theme` · `time` · `tokens` · `ui`
- 백엔드: 모듈 `account` · `account-jdbc` · `account-password` · `alert` · `auth` · `auth-password` · `auth-session` · `auth-session-jdbc` · `auth-social` · `captcha-turnstile` · `db-postgresql` · `idempotency` · `job-queue-jdbc` · `legal` · `legal-jdbc` · `migration` · `migration-flyway` · `notification-mail` · `persistence-jdbc` · `platform` · `time` · 경로 `/api/v1` · `/api/v1/project-hello` · 짝 앱 `apps/api`
- 주요 진입점: `apps/starter-ssr/server/main.ts` · `apps/starter-ssr/src/entry-server.tsx` · `apps/starter-ssr/src/entry-client.tsx` · `apps/starter-ssr/src/routes/routes.tsx` · `apps/starter-ssr/Dockerfile`
- 문서: `apps/starter-ssr/README.md` · `AGENTS.md`
- 쓰지 않는 경우: 로그인 뒤 앱(대시보드)은 SPA 로 충분하다 → app-starter / 렌더 중 window · localStorage · 난수 · 시각을 읽지 않는다(하이드레이션 어긋남) / --ssr 은 SPA 스타터를 대신한다(둘 다 찍을 수 없다)
- 키워드: 서버 렌더링, SSR, 검색 노출, 첫 화면 빠르게, 콘텐츠 사이트, 링크 미리보기 / ssr, server-side rendering, seo, node server, hydration, content site

### `app-sample` — 참조 앱 Notes — Patterns 로 조립한 작지만 실제 같은 제품(랜딩 · 로그인 · 대시보드 · 목록 · 상세 · 폼 · 첨부 · 알림 · 게시판 · 응원하기 결제 · 구독 · 혜택(출석 · 쿠폰 · 포인트) · 다국어 · 설정 · 404 — 로그인 아이디를 켜고 이메일은 쓰기 때 받는 서버 짝), 새 기능은 이 앱의 한 조각을 따라 한다.

- 종류 · 상태: app · template-only
- 위치: `sample` (`apps/sample`)
- 켜는 법: `--with-sample` — 함께 따라오는 패키지 `app-control` · `author-profile` · `board` · `booking` · `captcha-turnstile` · `dashboard` · `i18n` · `inquiry` · `marketing` · `notifications` · `payment` · `push` · `realtime` · `reviews` · `rewards` · `search` · `seo` · `storage` · `video` · `waiting-room` · `workspace`
- 필요한 것: `api-client` · `auth` · `author-profile` · `board` · `i18n` · `marketing` · `notifications` · `realtime` · `seo` · `storage` · `theme` · `time` · `tokens` · `ui` · `workspace`
- 백엔드: 모듈 `account` · `account-jdbc` · `account-password` · `alert` · `alert-jdbc` · `api-key` · `api-key-jdbc` · `auth` · `auth-magic-link` · `auth-mfa` · `auth-mfa-jdbc` · `auth-password` · `auth-session` · `auth-session-jdbc` · `auth-social` · `auth-social-apple` · `auth-social-google` · `auth-social-kakao` · `auth-social-naver` · `auth-social-oidc` · `auth-social-x` · `auth-web-handoff` · `author-profile` · `author-profile-jdbc` · `authz` · `authz-jdbc` · `badge` · `badge-jdbc` · `board` · `board-jdbc` · `booking` · `booking-jdbc` · `campaign` · `campaign-jdbc` · `captcha-turnstile` · `catalog` · `catalog-jdbc` · `coupon` · `coupon-jdbc` · `crypto` · `dashboard` · `dashboard-cloudflare` · `dashboard-ga` · `dashboard-jdbc` · `db-postgresql` · `idempotency` · `idempotency-jdbc` · `inquiry` · `inquiry-jdbc` · `inquiry-read` · `job-queue-jdbc` · `json` · `legal` · `legal-jdbc` · `migration` · `migration-flyway` · `moderation` · `moderation-jdbc` · `notification` · `notification-broadcast` · `notification-broadcast-jdbc` · `notification-fcm` · `notification-jdbc` · `notification-legal` · `notification-mail` · `notification-push` · `notification-push-jdbc` · `notification-push-legal` · `notification-sse` · `notification-webpush` · `payment` · `payment-appstore` · `payment-googleplay` · `payment-iap` · `payment-jdbc` · `payment-kakaopay` · `payment-naverpay` · `payment-paddle` · `payment-toss` · `persistence-jdbc` · `platform` · `point` · `point-jdbc` · `redis-core` · `review` · `review-jdbc` · `reward` · `reward-jdbc` · `scheduler` · `search` · `search-jdbc` · `storage` · `storage-image` · `storage-image-imageio` · `storage-image-jdbc` · `storage-s3` · `time` · `user-block` · `user-block-jdbc` · `video` · `video-jdbc` · `waiting-room` · `waiting-room-jdbc` · `workspace` · `workspace-jdbc` · 경로 `/api/v1/notes` · `/api/v1/cheers` · 짝 앱 `apps/sample`
- 주요 진입점: `apps/sample/src/routes/routes.tsx` · `apps/sample/src/layouts/RootLayout.tsx` · `apps/sample/src/i18n/index.ts` · `apps/sample/src/board/api.ts` · `apps/sample/src/notifications/useLiveNotifications.ts` · `apps/sample/src/routes/LandingPage.tsx` · `apps/sample/src/workspace/WorkspaceLayout.tsx`
- 문서: `apps/sample/README.md`
- 쓰지 않는 경우: 제품 코드가 아니다 — 화면마다 어느 Pattern 으로 짰는지 보고 따라 하는 참조(README 의 「화면 → Pattern」 표) / 백엔드는 kotlin-skeleton 의 apps/sample 과 짝(PostgreSQL 전용) — 다른 백엔드에는 맞지 않는다
- 키워드: 참조 앱, 예제 앱, 샘플, 제품 모양, 노트 앱, 화면 조립 예 / reference app, sample app, example, demo product, notes app

### `app-storybook` — 스토리집 — 모든 부품 · 복사해 시작하는 화면 틀(Patterns) · 토큰을 백엔드 없이 보고, 진짜 브라우저로 동작 · 접근성을 테스트한다.

- 종류 · 상태: app · stable
- 위치: `storybook-app` (`apps/storybook`)
- 켜는 법: 기본으로 들어간다 (빼려면 `--without-storybook`)
- 필요한 것: `tokens` · `ui`
- 백엔드: 없음(프런트만)
- 주요 진입점: `apps/storybook/.storybook/main.ts` · `apps/storybook/.storybook/preview.tsx` · `apps/storybook/src/tokens/Tokens.stories.tsx`
- 복사해 시작할 Patterns: `apps/storybook/src/patterns/DashboardPage.stories.tsx` · `apps/storybook/src/patterns/ListPage.stories.tsx` · `apps/storybook/src/patterns/FormPage.stories.tsx` · `apps/storybook/src/patterns/DetailPage.stories.tsx` · `apps/storybook/src/patterns/LoginPage.stories.tsx` · `apps/storybook/src/patterns/ForbiddenPage.stories.tsx` · `apps/storybook/src/patterns/SettingsPage.stories.tsx`
- 문서: `docs/ui-catalog.md` · `docs/design-tokens.md`
- 쓰지 않는 경우: 제품에 배포하는 앱이 아니다(개발 · 문서용) / 스토리집 없이 가볍게 찍으려면 new-project.sh --without-storybook
- 키워드: 스토리북, 스토리집, 화면 틀, 컴포넌트 카탈로그, 접근성 테스트, 컴포넌트 문서 / storybook, component catalog, patterns, a11y test, component docs

### `app-workbench` — 백엔드 확인용 시각적 테스트 벤치 — 백엔드 모듈을 눌러 보는 화면들과 /packages 예제 화면.

- 종류 · 상태: app · experimental
- 위치: `workbench` (`apps/workbench`)
- 켜는 법: `--with-workbench` — 함께 따라오는 패키지 `captcha-turnstile` · `notifications` · `payment` · `realtime` · `storage`
- 필요한 것: `api-client` · `auth` · `captcha-turnstile` · `notifications` · `payment` · `realtime` · `storage` · `theme` · `time` · `tokens` · `ui`
- 백엔드: 모듈 `account` · `account-jdbc` · `account-password` · `admin-access-cloudflare` · `admin-service-caller` · `admin-service-relay` · `ads-admob` · `ads-web-rewarded` · `ads-web-rewarded-jdbc` · `ai` · `ai-anthropic` · `ai-gemini` · `ai-usage-jdbc` · `alert` · `alert-jdbc` · `api-key` · `api-key-jdbc` · `app-control` · `app-control-jdbc` · `async` · `async-notification` · `audit-jdbc` · `auth` · `auth-magic-link` · `auth-mfa` · `auth-mfa-jdbc` · `auth-password` · `auth-session` · `auth-session-jdbc` · `auth-social` · `auth-social-apple` · `auth-social-google` · `auth-social-kakao` · `auth-social-naver` · `auth-social-oidc` · `auth-social-x` · `auth-web-handoff` · `author-profile` · `author-profile-jdbc` · `authz` · `authz-jdbc` · `badge` · `badge-jdbc` · `board` · `board-jdbc` · `booking` · `booking-jdbc` · `campaign` · `campaign-jdbc` · `captcha-turnstile` · `catalog` · `catalog-jdbc` · `config-aws-ssm` · `coupon` · `coupon-jdbc` · `crypto` · `dashboard` · `dashboard-cloudflare` · `dashboard-ga` · `dashboard-jdbc` · `db-postgresql` · `event-kafka` · `follow` · `follow-jdbc` · `idempotency` · `idempotency-jdbc` · `inquiry` · `inquiry-jdbc` · `inquiry-read` · `job-queue-jdbc` · `job-queue-wake-cloudtasks` · `json` · `legal` · `legal-jdbc` · `migration` · `migration-flyway` · `moderation` · `moderation-jdbc` · `notification` · `notification-broadcast` · `notification-broadcast-jdbc` · `notification-fcm` · `notification-jdbc` · `notification-legal` · `notification-mail` · `notification-push` · `notification-push-jdbc` · `notification-push-legal` · `notification-scheduled` · `notification-scheduled-jdbc` · `notification-slack` · `notification-sse` · `notification-webpush` · `notification-websocket` · `payment` · `payment-appstore` · `payment-danal` · `payment-googleplay` · `payment-iap` · `payment-jdbc` · `payment-kakaopay` · `payment-naverpay` · `payment-paddle` · `payment-portone` · `payment-portone-v1` · `payment-stripe` · `payment-toss` · `persistence-jdbc` · `persistence-jpa` · `platform` · `point` · `point-jdbc` · `redis-cache` · `redis-core` · `redis-lock` · `redis-rate-limit` · `request-routing` · `request-routing-jdbc` · `review` · `review-jdbc` · `reward` · `reward-jdbc` · `scheduler` · `screening` · `screening-jdbc` · `search` · `search-jdbc` · `storage` · `storage-image` · `storage-image-ffmpeg` · `storage-image-imageio` · `storage-image-imgproxy` · `storage-image-jdbc` · `storage-image-pdfbox` · `storage-s3` · `tagging` · `tagging-jdbc` · `time` · `user-block` · `user-block-jdbc` · `video` · `video-cloudrun` · `video-jdbc` · `waiting-room` · `waiting-room-jdbc` · `workspace` · `workspace-jdbc` · 경로 `/api/v1` · `/api/v1/examples` · `/api/v1/skeleton` · `/api/v1/skeleton/enums` · `/api/v1/skeleton/json` · `/api/v1/skeleton/payments` · `/api/v1/skeleton/polymorphic/contents` · 짝 앱 `apps/workbench`
- 주요 진입점: `apps/workbench/src/main.tsx` · `apps/workbench/src/routes/index.tsx`
- 쓰지 않는 경우: 복사 대상이 아니다 — 스타터가 워크벤치를 모른다(날 요소 · 인라인 스타일 예외 앱) / 제품 화면의 모범은 app-sample 과 Patterns
- 키워드: 워크벤치, 백엔드 확인, 시각적 테스트, 모듈 데모 / workbench, backend smoke test, visual test bench, module demo

### `notifications-broadcast-admin` — 운영자 공지 화면(선택 내보내기 @skeleton/notifications/admin) — 공지 목록(상태 칩 · 진행 막대) · 쓰기(종류 · 제목 · 본문 · 링크 · 대상 + 대상 수 · 채널 - 푸시 불가 종류는 푸시 칸 잠김 · 즉시 / 예약 · 나에게 테스트) · 보내기는 대상 수 · 채널 · 시각을 다시 보여 주는 확인 창을 거친다 · 상세(예상 대상 · 알림함 저장 / 읽음 · 푸시 넣음 / 성공 / 실패 / 보내지 않음 / 클릭 · 예약 풀기 · 취소 · 이어 보내기 · 누가 언제). 단추는 can(key) 로 숨긴다. 푸시 클릭 열람은 @skeleton/push 의 서비스 워커가 보고한다.

- 종류 · 상태: pattern · experimental
- 위치: `@skeleton/notifications` (`packages/notifications/src/admin/index.ts`)
- 켜는 법: `--packages notifications` — 함께 따라오는 패키지 `api-client` · `auth` · `legal` · `theme` · `time` · `tokens` · `ui` — `--with-sample` · `--with-workbench` 로도 따라온다
- 필요한 것: `notifications`
- 백엔드: 있으면 더 켜지는 `notification-broadcast` · `notification-broadcast-jdbc` · HTTP 를 열지 않는다(앱이 컨트롤러를 둔다)
- 주요 진입점: `@skeleton/notifications/admin#createBroadcastAdminApi` · `@skeleton/notifications/admin#AdminBroadcasts` · `@skeleton/notifications/admin#AdminBroadcastEditor` · `@skeleton/notifications/admin#AdminBroadcastDetail` · `@skeleton/notifications/admin#koBroadcastAdminLabels`
- 복사해 시작할 Patterns: `packages/notifications/src/admin/AdminBroadcasts.stories.tsx` · `packages/notifications/src/admin/AdminBroadcastEditor.stories.tsx` · `packages/notifications/src/admin/AdminBroadcastDetail.stories.tsx`
- 문서: `packages/notifications/README.md`
- 쓰지 않는 경우: 백엔드 notification-broadcast(+ -jdbc)의 skeleton.notification.broadcast.admin.enabled=true 와 notification-broadcast.read · notification-broadcast.send 권한이 있어야 열린다(검사는 서버, RequirePermission 과 can 은 화면용). 기본 역할이 없어 전권이거나 역할 화면에서 권한을 준 계정만 / 공지를 받는 화면은 바뀌지 않는다 — 기존 NotificationBell · NotificationList 에 그대로 나온다 / 로그인 없이 보는 공개 공지 게시판 — board 가 맡는다 / 워크스페이스 관리자의 자기 팀 공지 — 1차는 서비스 운영자만
- 키워드: 공지 보내기, 공지 관리, 전체 공지, 푸시 공지, 예약 발송, 공지 통계, 푸시 클릭률 / broadcast, announcement, admin announcements, scheduled announcement, push click rate, mass notification

### `rewards-admin` — 운영자 보상 화면(선택 내보내기 @skeleton/rewards/admin) — 이벤트(켜고 끄기 · 출석 / 초대 / 업적 설정 · 보상 목록 - 쿠폰 · 포인트 · 배지) · 배지(정의 · 보관 · 수동 수여 · 수여 내역과 회수) · 쿠폰 정의(단계 편집기 · 계정에 주기 · 공용 코드 · 회수) · 포인트 조정 · 지급 건(다시 지급 · 멈추기). 단추는 can(key) 로 숨긴다. 샘플 화면: /admin/campaigns · /admin/referrals · /admin/coupons · /admin/points · /admin/reward-grants · /admin/badges · /admin/badge-awards.

- 종류 · 상태: pattern · experimental
- 위치: `@skeleton/rewards` (`packages/rewards/src/admin/index.ts`)
- 켜는 법: `--packages rewards` — 함께 따라오는 패키지 `api-client` · `auth` · `legal` · `theme` · `time` · `tokens` · `ui` — `--with-sample` 로도 따라온다
- 필요한 것: `rewards`
- 백엔드: 있으면 더 켜지는 `badge` · `badge-jdbc` · `campaign` · `campaign-jdbc` · `coupon` · `coupon-jdbc` · `point` · `point-jdbc` · `reward` · `reward-jdbc` · HTTP 를 열지 않는다(앱이 컨트롤러를 둔다)
- 주요 진입점: `@skeleton/rewards/admin#createRewardsAdminApi` · `@skeleton/rewards/admin#AdminCampaigns` · `@skeleton/rewards/admin#AdminCouponDefinitions` · `@skeleton/rewards/admin#AdminCouponDefinition` · `@skeleton/rewards/admin#AccountSearch` · `@skeleton/rewards/admin#AdminPoints` · `@skeleton/rewards/admin#AdminBadges` · `@skeleton/rewards/admin#AdminBadgeAwards` · `@skeleton/rewards/admin#AdminReferrals` · `@skeleton/rewards/admin#AdminRewardGrants` · `@skeleton/rewards/admin#StageEditor` · `@skeleton/rewards/admin#koRewardsAdminLabels`
- 복사해 시작할 Patterns: `packages/rewards/src/admin/StageEditor.stories.tsx` · `packages/rewards/src/admin/AdminCampaigns.stories.tsx` · `packages/rewards/src/admin/AdminCouponDefinitions.stories.tsx` · `packages/rewards/src/admin/AdminCouponDefinition.stories.tsx` · `packages/rewards/src/admin/AdminPoints.stories.tsx` · `packages/rewards/src/admin/AdminRewardGrants.stories.tsx` · `packages/rewards/src/admin/AdminBadges.stories.tsx` · `packages/rewards/src/admin/AdminBadgeAwards.stories.tsx` · `packages/rewards/src/admin/AdminReferrals.stories.tsx`
- 문서: `packages/rewards/README.md` · `apps/sample/src/routes/AdminCampaignsPage.tsx` · `apps/sample/src/routes/AdminCouponDefinitionsPage.tsx`
- 쓰지 않는 경우: 백엔드 각 모듈의 skeleton.<module>.admin.enabled=true 와 campaign.manage · coupon.manage · point.manage · reward.operate · badge.manage 권한이 있어야 열린다(검사는 서버, RequirePermission 과 can 은 화면용). 기본 역할이 없어 전권이거나 역할 화면에서 권한을 준 계정만 / 계정 찾기(AccountSearch)는 계정 조회 권한(account.read)과 계정 운영 모듈(skeleton.account.admin.enabled)이 있어야 열린다 — 앱이 권한이 있을 때만 searchAccounts 를 넘기고, 없으면 화면이 이유를 보인다 / 포인트를 쓰는(차감하는) 길은 서버 API 뿐 — 이 화면의 「조정」은 운영자 보정이다 / 결제 면제(payment.exempt)는 이 화면이 아니라 역할 화면에서 권한을 주는 일이다
- 키워드: 이벤트 관리, 쿠폰 관리, 포인트 조정, 지급 건, 다시 지급, 쿠폰 단계 편집, 배지 관리, 배지 수여, 업적 이벤트 / admin campaigns, coupon definitions, point adjustment, reward grants, stage editor, badge admin, award badge, achievement campaign

### `reviews-admin` — 운영자 리뷰 화면(선택 내보내기 @skeleton/reviews/admin) — 신고 큐 · 숨김 · 전체 표(사유 칩 · 신고 수 · 최근 신고) · 숨기기(사유 필수 대화상자) · 문제없음 · 되살리기 · 운영자 답글(리뷰당 하나, 쓰기 · 고치기 · 지우기). 단추는 can(key) 로 숨긴다. 샘플 화면: /admin/reviews.

- 종류 · 상태: pattern · experimental
- 위치: `@skeleton/reviews` (`packages/reviews/src/admin/index.ts`)
- 켜는 법: `--packages reviews` — 함께 따라오는 패키지 `api-client` · `auth` · `legal` · `theme` · `time` · `tokens` · `ui` — `--with-sample` 로도 따라온다
- 필요한 것: `reviews`
- 백엔드: 있으면 더 켜지는 `review` · `review-jdbc` · HTTP 를 열지 않는다(앱이 컨트롤러를 둔다)
- 주요 진입점: `@skeleton/reviews/admin#createReviewsAdminApi` · `@skeleton/reviews/admin#AdminReviewQueue` · `@skeleton/reviews/admin#ReviewReplyEditor` · `@skeleton/reviews/admin#koReviewsAdminLabels`
- 복사해 시작할 Patterns: `packages/reviews/src/admin/AdminReviewQueue.stories.tsx` · `packages/reviews/src/admin/ReviewReplyEditor.stories.tsx`
- 문서: `packages/reviews/README.md` · `apps/sample/src/routes/AdminReviewsPage.tsx`
- 쓰지 않는 경우: 백엔드 skeleton.review.admin.enabled=true 와 review.moderate(숨김 · 되살림 · 문제없음) · review.reply(답글, 전권만) 권한이 있어야 열린다(검사는 서버, RequirePermission 과 can 은 화면용) / 계정 이름 칸은 서버가 account.read 도 가진 운영자에게만 준다 — 없으면 칸이 비어 있다 / 신고를 보내는 쪽(사용자 화면)은 @skeleton/reviews 의 ReviewItem 이다
- 키워드: 리뷰 관리, 리뷰 신고 큐, 리뷰 숨기기, 리뷰 답글, 문제없음, 운영자 답글 / review moderation, report queue, hide review, reply to review, operator reply

### `workspace-admin` — 운영자의 워크스페이스 목록(선택 내보내기 @skeleton/workspace/admin) — 이름 · 주소 이름 검색 · 커서 「더 보기」 · 한 건의 상세(멤버 표 · 기다리는 초대 수). 읽기만 한다 — 만들기 · 고치기 · 닫기는 없다. can('workspace.read') 로 가린다.

- 종류 · 상태: pattern · experimental
- 위치: `@skeleton/workspace` (`packages/workspace/src/admin/index.ts`)
- 켜는 법: `--packages workspace` — 함께 따라오는 패키지 `api-client` · `auth` · `legal` · `theme` · `time` · `tokens` · `ui` — `--with-sample` 로도 따라온다
- 필요한 것: `workspace`
- 백엔드: 있으면 더 켜지는 `workspace` · HTTP 를 열지 않는다(앱이 컨트롤러를 둔다)
- 주요 진입점: `@skeleton/workspace/admin#createWorkspaceAdminApi` · `@skeleton/workspace/admin#AdminWorkspaces` · `@skeleton/workspace/admin#useAdminWorkspaces` · `@skeleton/workspace/admin#koWorkspaceAdminLabels`
- 복사해 시작할 Patterns: `packages/workspace/src/admin/AdminWorkspaces.stories.tsx`
- 문서: `packages/workspace/README.md`
- 쓰지 않는 경우: 백엔드 skeleton.workspace.admin.enabled=true 와 workspace.read 권한이 있어야 열린다(검사는 서버, can 은 화면용). 기본 역할이 없어 전권이거나 역할 화면에서 권한을 준 계정만 / 소유자 이름은 서버가 account.read 권한이 있는 운영자에게만 준다 — 없으면 「소유자 없음」으로 그려진다 / 워크스페이스를 대신 고치는 운영 도구가 아니다(멤버 추방 · 소유권 이전 · 닫기 없음)
- 키워드: 워크스페이스 운영, 팀 목록 관리, 운영자 팀 조회 / admin workspaces, workspace admin, list all workspaces, operator team list

### `payment-admin` — 운영자 결제 화면(선택 내보내기 @skeleton/payment/admin) — 결제 목록(상태 · 결제 번호로 찾기, 확인 필요 알약) · 한 건(환불 줄 · 이력 · 직접 환불 전액/부분 · 요청대로 환불하기 · 요청 거절하기 · 결제사와 맞추기) · 환불 요청 목록 · 웹훅 수신함. 돈이 나가는 행동은 늘 확인 창(AdminRefundDialog)을 거치고 금액은 남은 금액을 넘지 못하게 화면에서도 막는다. 샘플 화면: /admin/payments · /admin/payments/:id. 상품 · 가격 운영(백엔드 catalog 를 붙인 앱, 권한 catalog.manage): 상품 목록 · 상품 폼 · 통화별 가격 표 · 가격 더하기(행사가 포함) · 행사 기간 바꾸기 · 판매 중지(기존 구독자는 산 가격 그대로) · 결제사 가격 id 연결. 샘플 화면: /admin/catalog · /admin/catalog/:code.

- 종류 · 상태: pattern · experimental
- 위치: `@skeleton/payment` (`packages/payment/src/admin/index.ts`)
- 켜는 법: `--packages payment` — 함께 따라오는 패키지 `api-client` · `auth` · `legal` · `theme` · `time` · `tokens` · `ui` — `--with-sample` · `--with-workbench` 로도 따라온다
- 필요한 것: `payment`
- 백엔드: 모듈 `payment` · `payment-jdbc` · 있으면 더 켜지는 `catalog` · `catalog-jdbc` · HTTP 를 열지 않는다(앱이 컨트롤러를 둔다)
- 주요 진입점: `@skeleton/payment/admin#createPaymentAdminApi` · `@skeleton/payment/admin#AdminOrderTable` · `@skeleton/payment/admin#AdminOrderPanel` · `@skeleton/payment/admin#AdminRefundDialog` · `@skeleton/payment/admin#RefundRequestTable` · `@skeleton/payment/admin#WebhookEventTable` · `@skeleton/payment/admin#adminAccessProblem` · `@skeleton/payment/admin#createCatalogAdminApi` · `@skeleton/payment/admin#AdminCatalogTable` · `@skeleton/payment/admin#AdminProductEditor` · `@skeleton/payment/admin#AdminPriceList` · `@skeleton/payment/admin#AddPriceDialog` · `@skeleton/payment/admin#SaleEndDialog` · `@skeleton/payment/admin#StopPriceDialog`
- 복사해 시작할 Patterns: `packages/payment/src/admin/AdminOrderTable.stories.tsx` · `packages/payment/src/admin/AdminOrderPanel.stories.tsx` · `packages/payment/src/admin/AdminRefundDialog.stories.tsx` · `packages/payment/src/admin/RefundRequestTable.stories.tsx` · `packages/payment/src/admin/WebhookEventTable.stories.tsx` · `packages/payment/src/admin/AdminCatalogTable.stories.tsx` · `packages/payment/src/admin/AdminProductEditor.stories.tsx` · `packages/payment/src/admin/AdminPriceList.stories.tsx` · `packages/payment/src/admin/AddPriceDialog.stories.tsx` · `packages/payment/src/admin/SaleEndDialog.stories.tsx` · `packages/payment/src/admin/StopPriceDialog.stories.tsx`
- 문서: `packages/payment/README.md` · `apps/sample/src/routes/AdminPaymentPage.tsx` · `apps/sample/src/routes/AdminCatalogProductPage.tsx`
- 쓰지 않는 경우: 백엔드 skeleton.payment.admin.enabled=true 와 payment.read · payment.refund · payment.operate 권한이 있어야 열린다(검사는 서버, RequirePermission 과 부품의 can 은 화면용) — 운영자 HTTP 는 payment-jdbc 가 연다. 운영자 경로 모양의 정본은 백엔드 docs/payment-http-contract.md 이고, 이 패키지 README 의 「운영자 API」 표가 그것에 맞춘 것이다 / 사용자 지원용 검색 · 통계 · 정산 · 세금계산서 화면은 없다 — 결제 목록 · 한 건 · 환불 요청 · 웹훅 수신함이 전부다 / 샘플 화면(/admin/payments)에 웹훅 수신함은 아직 두지 않았다 — 부품(WebhookEventTable)만 있다
- 키워드: 운영자 결제, 환불 승인, 환불 처리, 결제 관리, 결제사와 맞추기, 웹훅 수신함, 상품 관리, 가격 관리, 행사가, 판매 중지 / payment admin, refund queue, operator refund, reconcile payment, webhook inbox, product catalog admin, price admin, sale price

### `social-login` — 소셜 로그인의 프런트 절반 — GET /auth/methods 가 알려 준 제공자 · authorize 주소 · scope · pkce/nonce 로 인가 주소 만들기(Google · LINE · X · Kakao · Naver, PKCE S256 · nonce 는 시도마다), state 검증(탭에 묶임 · 한 번만) · 콜백의 code 를 백엔드로 보내 로그인 처리, 로그인한 계정에 제공자를 더하는 연결 흐름(createSocialLinkFlow), 제공자 마크 · 문구. 버튼 · 콜백 화면은 SignInScreen · createAuthRoutes 가 그린다.

- 종류 · 상태: pattern · stable
- 위치: `@skeleton/auth` (`packages/auth/src/social.ts`)
- 켜는 법: 모든 프로젝트에 들어간다
- 필요한 것: `auth`
- 백엔드: 모듈 `auth-social` · `auth-social-google` | `auth-social-kakao` | `auth-social-naver` | `auth-social-oidc` | `auth-social-x` 중 하나 이상 · 경로 `/api/v1/auth/social`
- 주요 진입점: `createSocialLoginFlow` · `createSocialLinkFlow` · `useSocialLoginCallback` · `buildAuthorizeUrl` · `parseSocialCallback` · `SOCIAL_AUTHORIZE_PRESETS` · `SocialCallbackScreen` · `createCodeVerifier` · `redirectUriProblems` · `providerPresentation`
- 복사해 시작할 Patterns: `packages/auth/src/patterns/SignIn.stories.tsx` · `packages/auth/src/patterns/MailLinkLandings.stories.tsx`
- 문서: `packages/auth/README.md`
- 쓰지 않는 경우: clientSecret 은 프런트에 두지 않는다 — 백엔드 skeleton.auth-social.providers.* 에만 / 이메일 가입 · 계정 연결 정책은 백엔드 — 앱이 병합을 켜 두면(skeleton.account.social.merge-on-verified-email, 샘플 · 스타터 백엔드는 켠다) 확인된 제공자 이메일은 기존 계정으로 바로 로그인되고, 꺼 두면 ACCOUNT.SOCIAL_EMAIL_CONFLICT(409)가 나온다 — 화면은 둘 다 다룬다. 연결 · 병합은 계정 주소로 알림 메일이 간다 / 제공자마다 콜백 주소 · clientId 를 콘솔에 등록해야 한다(VITE_SOCIAL_<제공자>_CLIENT_ID)
- 키워드: 소셜 로그인, 구글 로그인, 카카오 로그인, 네이버 로그인, 간편 로그인, OAuth, LINE 로그인, 라인 로그인, X 로그인, 트위터 로그인, PKCE / social login, google login, kakao login, naver login, oauth, sso, line login, x login, twitter login, pkce, openid connect

### `account-lifecycle` — 계정 수명주기 화면 한 벌 — 가입(서버 정책 힌트 · 캡차 · 동의 슬롯 · 메일로 받은 6자리 인증번호를 같은 화면에서 입력하면 바로 로그인) · 비밀번호 재설정 · 링크 로그인 도착 · 로그인(방법은 백엔드가 알려 준다) · 계정 설정(이메일 변경 · 첫 비밀번호 · 소셜 연결/해제 · 삭제의 다시 인증은 비밀번호 · 메일 인증번호(그 자리에서 입력) · 제공자 동의 중 계정에 맞는 하나, 이메일 변경 대기는 서버가 말해 준다) · 오래된 메일 링크 안내 · 정지/차단 안내. createAuthRoutes 가 라우트까지 한 번에.

- 종류 · 상태: pattern · stable
- 위치: `@skeleton/auth` (`packages/auth/src/routes/createAuthRoutes.tsx`)
- 켜는 법: 모든 프로젝트에 들어간다
- 필요한 것: `auth`
- 백엔드: 모듈 `account` · `account-jdbc` · `auth-session` · `auth-session-jdbc` · 있으면 더 켜지는 `account-password` · 경로 `/api/v1/account` · `/api/v1/auth`
- 주요 진입점: `createAuthRoutes` · `SignInScreen` · `SignUpScreen` · `VerifyCodePanel` · `ReauthProof` · `ForgotPasswordScreen` · `ResetPasswordScreen` · `AccountSettings` · `AccountStateNotice` · `defaultAuthLabels` · `koAuthLabels`
- 복사해 시작할 Patterns: `packages/auth/src/patterns/SignUp.stories.tsx` · `packages/auth/src/patterns/MailLinkLandings.stories.tsx` · `packages/auth/src/patterns/AccountSettings.stories.tsx`
- 문서: `packages/auth/README.md`
- 쓰지 않는 경우: 메일을 보내는 쪽(notification-mail)과 링크 주소(skeleton.account.mail.link-base-url)는 백엔드 설정 — 프런트의 /reset-password · /magic-link 경로와 맞춘다(링크가 남은 곳은 그 둘뿐 — 가입 인증 · 이메일 변경 · 다시 인증 · 삭제 확인은 6자리 인증번호) / 로그인 방법은 백엔드 GET /auth/methods 가 알려 준다(로딩 · 실패 대체 화면 포함) — 환경변수 VITE_AUTH_METHODS 는 그것을 덮어쓰는 선택일 뿐이다. 리프레시 전달 방식(body · cookie)만은 앱이 시작할 때 정하므로 VITE_AUTH_REFRESH_DELIVERY 가 백엔드와 같아야 한다(다르면 개발 콘솔에 경고) / 동의(약관 판) 저장은 없다 — 슬롯이 체크한 판을 콜백으로 보고할 뿐 / 이메일 주소가 없는 계정(Naver 등)의 다시 인증은 제공자 동의 왕복이다 — 하려던 작업과 계정은 OAuth state 기록에 묶이고(sessionStorage · 한 번 읽으면 지워진다) 돌아오면 설정 화면이 한 번만 이어서 한다. 서버에 이메일 변경 취소 엔드포인트는 없다(새 요청이 대신하거나 만료). PKCE 는 아직 없다(백엔드가 미룸)
- 키워드: 회원가입, 가입 화면, 이메일 인증, 메일 확인, 비밀번호 재설정, 비밀번호 찾기, 계정 설정, 프로필, 로그인 세션 관리, 계정 삭제, 정지된 계정 / sign up, registration screen, verify email, check your email, reset password, forgot password, account settings, profile, active sessions, delete account, suspended account

### `session-refresh` — 액세스 토큰 자동 갱신 — 401 이면 갱신을 한 번으로 합쳐(single-flight) 요청을 한 번만 다시 보낸다. 회전하는 리프레시 토큰을 안전하게 저장하고 탭 사이를 락 · storage 이벤트로 맞추며, 재사용 · 만료 때는 깨끗이 로그아웃. body · cookie 모드.

- 종류 · 상태: pattern · stable
- 위치: `@skeleton/auth` (`packages/auth/src/sessionRefresher.ts`)
- 켜는 법: 모든 프로젝트에 들어간다
- 필요한 것: `auth`
- 백엔드: 모듈 `auth-session` · `auth-session-jdbc` · 경로 `/api/v1/auth/refresh` · `/api/v1/auth/logout`
- 주요 진입점: `createSessionRefresher` · `createRefreshStore` · `createTokenStore` · `createAuthSession`
- 문서: `packages/auth/README.md`
- 쓰지 않는 경우: body 모드(기본)의 리프레시 토큰은 JS 가 쥔다 — localStorage 에 두면 XSS 에 노출된다. 쿠키 모드(HttpOnly)는 한 줄 스위치(apps/*/src/auth/authConfig.ts 의 DEFAULT_REFRESH_DELIVERY 또는 VITE_AUTH_REFRESH_DELIVERY=cookie)와 백엔드 skeleton.auth-session.delivery=cookie 를 함께 켠다(프런트 · API 가 같은 사이트여야 한다 — SameSite=Strict) / 서버가 세션을 끊어도 이미 발급된 액세스 토큰은 만료(최대 15분)까지 산다 / 갱신 도중 페이지가 이동해 응답을 잃으면: 백엔드 reuse-grace(샘플 · 스타터는 10s)가 있으면 이어지고, 모듈 기본 0s 면 탈취로 보고 세션이 닫힌다(재로그인) — 클라이언트는 한 번 깨끗이 로그아웃하고 멈춘다
- 키워드: 토큰 갱신, 리프레시 토큰, 자동 로그인 유지, 세션 만료, 탭 동기화 / token refresh, refresh token, silent refresh, session expiry, cross-tab sync

### `magic-link-login` — 이메일 링크 로그인 — 로그인 화면의 「링크 받기」 · 메일 확인 안내 · 링크를 열면 로그인되는 도착 화면. 비밀번호 없이 쓰거나 비밀번호와 나란히 켠다.

- 종류 · 상태: pattern · stable
- 위치: `@skeleton/auth` (`packages/auth/src/screens/MagicLinkLanding.tsx`)
- 켜는 법: 모든 프로젝트에 들어간다
- 필요한 것: `auth`
- 백엔드: 모듈 `auth-magic-link` · 경로 `/api/v1/auth/magic-link`
- 주요 진입점: `SignInScreen` · `MagicLinkLanding` · `createAuthRoutes`
- 복사해 시작할 Patterns: `packages/auth/src/patterns/SignIn.stories.tsx` · `packages/auth/src/patterns/MailLinkLandings.stories.tsx`
- 문서: `packages/auth/README.md`
- 쓰지 않는 경우: 링크는 15분 · 한 번만 — 도착 화면은 열자마자 한 번만 호출한다 / 없는 주소로 가입까지 해 줄지는 백엔드 skeleton.auth-magic-link.sign-up / 이미 있는 계정은 가입이 닫혀 있어도 링크로 들어온다. 비밀번호가 미확인인 계정은 링크로 들어오면 가입 때 정한 비밀번호가 버려진다 — 설정은 「비밀번호 없음」으로 보인다
- 키워드: 링크 로그인, 매직링크, 비밀번호 없는 로그인, 이메일 로그인 / magic link, passwordless, email sign in

### `web-handoff-landing` — 앱에서 「웹 결제」로 넘어온 사람을 받는 문지기 — 주소의 #handoff=<코드> 를 읽어 주소창 · 히스토리에서 지우고, 한 번 바꿔 세션을 연 뒤 결제 화면을 보인다. 만료 · 이미 쓴 코드는 로그인 안내로.

- 종류 · 상태: pattern · experimental
- 위치: `@skeleton/auth` (`packages/auth/src/screens/WebHandoffGate.tsx`)
- 켜는 법: 모든 프로젝트에 들어간다
- 필요한 것: `auth`
- 백엔드: 모듈 `auth-web-handoff` · 있으면 더 켜지는 `payment-iap` · 경로 `/api/v1/auth/web-handoff`
- 주요 진입점: `WebHandoffGate` · `WebHandoffLanding` · `createWebHandoffApi`
- 복사해 시작할 Patterns: `packages/auth/src/WebHandoffGate.stories.tsx` · `packages/auth/src/patterns/MailLinkLandings.stories.tsx`
- 문서: `packages/auth/README.md`
- 쓰지 않는 경우: 코드는 몇 분 · 한 번만 — 문지기는 열자마자 한 번만 바꾼다. 코드는 조각(#)에서만 읽는다(쿼리의 ?handoff= 는 쓰지 않고 지우기만 한다) / 로그인 가드(RequireAuth)보다 바깥에 둔다 — 안쪽이면 가드가 로그인 화면으로 보내 버려 코드가 쓰이지 않는다 / 이미 로그인한 브라우저에서는 계정을 바꾸기 전에 확인을 묻는다. 2단계 인증 계정은 twoFactorTo 를 주면 두 번째 단계를 거친다(안 주면 안내 줄) / 서버 렌더(SSR) 앱은 앱 전체가 아니라 결제 라우트만 감싼다 - 마운트 뒤에 읽고 그 전에는 아무것도 그리지 않는다. restore() 가 끝난 뒤에 렌더해야 로그인 상태 확인이 맞다
- 키워드: 앱에서 웹으로, 웹 결제 이동, 자동 로그인 코드, 핸드오프 / app to web handoff, web checkout handoff, one-time login code, deep link login

### `account-admin` — 운영자 계정 표(선택 내보내기 @skeleton/auth/admin) — 검색 · 상태 필터 · 정지 · 해제 · 삭제 유예 복구 · 역할 부여/회수. 역할 관리 화면(AdminRoles — 만들기 · 권한 고르기 · 고치기 · 지우기)은 백엔드 authz 모듈이 있을 때.

- 종류 · 상태: pattern · stable
- 위치: `@skeleton/auth` (`packages/auth/src/admin/AdminAccounts.tsx`)
- 켜는 법: 모든 프로젝트에 들어간다
- 필요한 것: `auth`
- 백엔드: 모듈 `account` · 있으면 더 켜지는 `authz` · `authz-jdbc` · 경로 `/api/v1/admin/accounts` · `/api/v1/admin/roles` · `/api/v1/admin/permissions`
- 주요 진입점: `@skeleton/auth/admin#AdminAccounts` · `@skeleton/auth/admin#AdminAccountsTable` · `@skeleton/auth/admin#createAdminAccountsApi` · `@skeleton/auth/admin#AdminRoles` · `@skeleton/auth/admin#createAdminRolesApi`
- 복사해 시작할 Patterns: `packages/auth/src/admin/AdminAccounts.stories.tsx` · `packages/auth/src/admin/AdminRoles.stories.tsx`
- 문서: `packages/auth/README.md`
- 쓰지 않는 경우: 백엔드 skeleton.account.admin.enabled=true 와 account.read · account.manage · account.roles 권한이 있어야 열린다(RequirePermission 은 화면용, 검사는 서버) / 사용자 지원용 상세 · 감사 로그 화면은 없다
- 키워드: 운영자 도구, 계정 관리, 계정 정지, 관리자 화면 / admin tools, account management, suspend account, admin panel

### `api-keys` — API 키 화면(선택 내보내기 @skeleton/auth/api-keys) — 설정 구역 ApiKeysSection: 내 키 목록(상태 ACTIVE · EXPIRED · REVOKED, 운영자가 회수한 키 표시) · 만들기 대화상자(이름 · 앱이 선언한 범위 체크 · 만료 30/90/365일/없음 · 다시 인증) → 토큰을 한 번만 보여 주고 복사 · 회수 확인. 운영자용 AdminApiKeys(@skeleton/auth/admin): 전체 키 표 · 주인/상태 필터 · 커서 · 사유 필수 회수. TanStack Query 훅 포함(선택 peer).

- 종류 · 상태: pattern · stable
- 위치: `@skeleton/auth` (`packages/auth/src/apiKeys/ApiKeysSection.tsx`)
- 켜는 법: 모든 프로젝트에 들어간다
- 필요한 것: `auth`
- 백엔드: 모듈 `api-key` · `api-key-jdbc` · 경로 `/api/v1/api-keys` · `/api/v1/admin/api-keys`
- 주요 진입점: `@skeleton/auth/api-keys#ApiKeysSection` · `@skeleton/auth/api-keys#createApiKeysApi` · `@skeleton/auth/api-keys#koApiKeysLabels` · `@skeleton/auth/admin#AdminApiKeys` · `@skeleton/auth/admin#createAdminApiKeysApi`
- 복사해 시작할 Patterns: `packages/auth/src/apiKeys/ApiKeysSection.stories.tsx` · `packages/auth/src/admin/AdminApiKeys.stories.tsx`
- 문서: `packages/auth/README.md`
- 쓰지 않는 경우: 범위의 이름은 앱이 scopeLabels 로 정한다 - 범위 선언과 어떤 경로를 열지는 백엔드(@ApiKeyScope, 기본 거부) / 백엔드 skeleton.api-key.http.enabled(사용자) · skeleton.api-key.admin.enabled(운영, 기본 꺼짐 → 404 안내)와 api-key.read · api-key.revoke 권한이 있어야 열린다 / 키 요청 인증(Authorization: Bearer <접두사>_…)은 백엔드 몫 - 이 패키지는 발급 · 목록 · 회수 화면만. 토큰은 만든 직후 한 번만 보이고 다시 볼 수 없다 / 비밀번호도 이메일도 없는 계정(제공자 다시 인증만 가능)은 키를 만들 수 없다 - 제공자 왕복을 받지 않고 비밀번호나 이메일을 먼저 등록하라는 안내를 보인다
- 키워드: API 키, 액세스 토큰 발급, 개인 액세스 토큰, 키 회수, 범위 선택, 외부 연동 키 / api key, personal access token, api token, revoke key, key scopes, developer settings

### `two-factor` — 2단계 인증(TOTP) 화면 — 로그인의 두 번째 단계 TwoFactorChallengeScreen(6자리 인증 앱 코드 · 「복구 코드로 들어가기」 · 남은 시도 · 만료 · 한도 안내; 비밀번호 · 링크 · 소셜 · 탈퇴 취소 네 길이 모두 /login/two-factor 로 — mfaToken 은 라우터 state 에만) · 설정의 TwoFactorSection(켜기 마법사: 본인 확인 → 서버가 만든 QR 경로를 <svg><path> 로 + 비밀 문자열 + 앱에서 열기 → 6자리 확인 → 복구 코드 복사/내려받기, 「저장했어요」 전에는 안 닫힘 · 복구 코드 다시 만들기 · 인증 앱 바꾸기 · 끄기). createAuthRoutes 가 라우트를 두고 AccountSettings 의 twoFactor 가 줄을 연다. 2단계가 필수인 계정(운영자 등)이 등록 전이면 서버가 403 MFA.ENROLLMENT_REQUIRED 로 막고 MfaEnrollmentRequiredGate 가 「2단계 인증을 켜 주세요」 전면 화면으로 앱을 덮는다(이메일 필수 막과 같은 자리 · 같은 상태 기계 — 방금 로그인했으면 본인 확인 없이 바로 QR, 켜고 복구 코드를 저장하면 막혔던 호출이 이어진다). 운영자 해제는 @skeleton/auth/admin AdminAccounts 의 mfaReset(줄 메뉴 「2단계 해제」, 사유 필수 · 자기 자신/권한 상승/꺼짐 안내).

- 종류 · 상태: pattern · stable
- 위치: `@skeleton/auth` (`packages/auth/src/mfa/TwoFactorSection.tsx`)
- 켜는 법: 모든 프로젝트에 들어간다
- 필요한 것: `auth`
- 백엔드: 모듈 `auth-mfa` · `auth-mfa-jdbc` · 경로 `/api/v1/auth/mfa`
- 주요 진입점: `mfaRequiredOf` · `TwoFactorChallengeScreen` · `TwoFactorSection` · `createMfaApi` · `MfaEnrollmentRequiredGate` · `MfaEnrollmentRequiredScreen` · `createMfaEnrollmentRequiredController`
- 복사해 시작할 Patterns: `packages/auth/src/mfa/TwoFactorChallengeScreen.stories.tsx` · `packages/auth/src/mfa/TwoFactorSection.stories.tsx` · `packages/auth/src/mfa/MfaEnrollmentRequiredScreen.stories.tsx`
- 문서: `packages/auth/README.md`
- 쓰지 않는 경우: 인증 앱(TOTP) 코드와 복구 코드만 — SMS · 이메일 코드 · 패스키는 없다 / 백엔드 auth-mfa 모듈(skeleton.auth-mfa)이 켜져 있어야 한다 - 꺼진 서버(404)에서는 설정 줄이 안내만 보인다 / QR 은 서버가 만든다 - 프런트에 QR 라이브러리가 없고 otpauth:// 를 바깥 서비스로 보내지 않는다 / 등록 필수 문(MfaEnrollmentRequiredGate)은 서버가 필수로 건 계정에만 뜬다 - 서버 required-for 가 NONE 이면 403 이 오지 않아 아무 일도 없다
- 키워드: 2단계 인증, 이중 인증, OTP, TOTP, 인증 앱, 복구 코드, QR 코드 등록, MFA / two-factor, 2fa, mfa, totp, authenticator app, recovery codes, second factor, one-time password

### `live-notifications` — 알림이 새로고침 없이 즉시 뜬다 — 실시간 연결(SSE 또는 WebSocket)로 받은 이벤트를 알림 캐시에 넣어 종 · 목록 · 안 읽은 수가 바로 바뀐다.

- 종류 · 상태: pattern · stable
- 위치: `@skeleton/notifications` (`packages/notifications/src/hooks.ts`)
- 켜는 법: `--packages notifications` — 함께 따라오는 패키지 `api-client` · `auth` · `legal` · `theme` · `time` · `tokens` · `ui` — `--with-sample` · `--with-workbench` 로도 따라온다
- 필요한 것: `notifications` · `realtime`
- 백엔드: `notification-sse` | `notification-websocket` 중 하나 이상 · 경로 `/api/v1/notifications/sse`
- 주요 진입점: `useNotificationIngest` · `createInboxSync` · `parseNotificationEvent` · `useNotifications` · `useUnreadCount` · `NotificationBell`
- 문서: `packages/notifications/README.md` · `packages/realtime/README.md` · `apps/sample/src/notifications/useLiveNotifications.ts`
- 쓰지 않는 경우: 연결이 끊겨도 목록 조회(REST)는 동작한다 — 실시간은 보태기일 뿐 / 알림을 만드는 쪽(백엔드 NotificationPublisher.publish)은 이 패턴이 아니다
- 키워드: 실시간 알림, 알림 즉시 표시, 푸시 알림, 알림 종 실시간 / live notifications, realtime notifications, push notifications, sse notifications

### `landing-page` — 공개 첫 화면 — Hero · 기능 · 한마디 · 요금제 · FAQ · 마지막 권유 · 푸터를 Patterns/Landing 한 장으로 조립해 시작한다.

- 종류 · 상태: pattern · stable
- 위치: `@skeleton/marketing` (`packages/marketing/src/patterns/Landing.stories.tsx`)
- 켜는 법: `--packages marketing` — 함께 따라오는 패키지 `api-client` · `auth` · `legal` · `theme` · `time` · `tokens` · `ui` — `--with-sample` 로도 따라온다
- 필요한 것: `marketing`
- 백엔드: 없음(프런트만)
- 주요 진입점: `Hero` · `FeatureGrid` · `Testimonial` · `FaqAccordion` · `CtaBand` · `SiteFooter` · `PricingTable`
- 보고 따라 할 스토리: `packages/marketing/src/sections/Sections.stories.tsx`
- 복사해 시작할 Patterns: `packages/marketing/src/patterns/Landing.stories.tsx`
- 문서: `packages/marketing/README.md` · `apps/sample/src/routes/LandingPage.tsx`
- 쓰지 않는 경우: 검색 노출이 목적이면 seo(머리 · 사이트맵)와 서버 렌더(app-starter-ssr)를 함께 / 문구 · 이미지 · 가격은 프로젝트가 채운다(Pattern 은 자리만 준다)
- 키워드: 랜딩, 랜딩 페이지, 홍보 페이지, 첫 화면, 홈페이지 / landing page, homepage, marketing page, hero section

### `pricing-page` — 요금제 페이지 — 월/연 토글 · 절약 % · 강조 요금제 · 문의형 · 결제 질문 FAQ 를 데이터(plans)로 그리고 선택은 onSelect 로 받는다.

- 종류 · 상태: pattern · stable
- 위치: `@skeleton/marketing` (`packages/marketing/src/patterns/Pricing.stories.tsx`)
- 켜는 법: `--packages marketing` — 함께 따라오는 패키지 `api-client` · `auth` · `legal` · `theme` · `time` · `tokens` · `ui` — `--with-sample` 로도 따라온다
- 필요한 것: `marketing`
- 백엔드: 없음(프런트만)
- 주요 진입점: `PricingTable` · `formatPrice` · `monthlyEquivalent` · `savingsPercent`
- 보고 따라 할 스토리: `packages/marketing/src/pricing/PricingTable.stories.tsx`
- 복사해 시작할 Patterns: `packages/marketing/src/patterns/Pricing.stories.tsx`
- 문서: `packages/marketing/README.md`
- 쓰지 않는 경우: 실제 결제는 하지 않는다 — onSelect 에서 payment 로 잇는다 / 가격 데이터 · 통화는 프로젝트가 정한다
- 키워드: 요금제, 가격표, 플랜, 월 연 결제 토글, 구독 요금 / pricing page, pricing table, plans, subscription pricing

### `legal-documents` — 약관 · 개인정보처리방침 페이지 — 판(版) 바꾸기 · 효력일 · 옛 판 안내 · 「템플릿」 표시 · 사실({{키}}) 채우기, 문서는 마크다운.

- 종류 · 상태: pattern · template-only
- 위치: `@skeleton/marketing` (`packages/marketing/src/patterns/LegalDocument.stories.tsx`)
- 켜는 법: `--packages marketing` — 함께 따라오는 패키지 `api-client` · `auth` · `legal` · `theme` · `time` · `tokens` · `ui` — `--with-sample` 로도 따라온다
- 필요한 것: `marketing`
- 백엔드: 없음(프런트만)
- 주요 진입점: `LegalDocumentPage` · `currentVersionOf` · `sortVersions`
- 보고 따라 할 스토리: `packages/marketing/src/legal/LegalDocumentPage.stories.tsx`
- 복사해 시작할 Patterns: `packages/marketing/src/patterns/LegalDocument.stories.tsx`
- 문서: `packages/marketing/README.md` · `apps/sample/src/routes/LegalPage.tsx`
- 쓰지 않는 경우: 법적 효력이 있는 본문이 아니다 — 템플릿이고 법률 검토 후 사실 · 본문을 채워야 공개된다(못 채운 키는 노란 표시로 남는다)
- 키워드: 약관, 이용약관, 개인정보처리방침, 법적 문서, 방침 / terms of service, privacy policy, legal document, tos

### `cookie-consent` — 쿠키 · 추적 동의 — 동의 저장소(버전이 바뀌면 다시 묻기 · 필수 범주는 못 끈다)와 배너(모두 거부 = 모두 허용과 같은 무게).

- 종류 · 상태: pattern · stable
- 위치: `@skeleton/marketing` (`packages/marketing/src/consent/ConsentBanner.stories.tsx`)
- 켜는 법: `--packages marketing` — 함께 따라오는 패키지 `api-client` · `auth` · `legal` · `theme` · `time` · `tokens` · `ui` — `--with-sample` 로도 따라온다
- 필요한 것: `marketing`
- 백엔드: 없음(프런트만)
- 주요 진입점: `createConsentStore` · `ConsentBanner` · `useConsent`
- 보고 따라 할 스토리: `packages/marketing/src/consent/ConsentBanner.stories.tsx`
- 문서: `packages/marketing/README.md`
- 쓰지 않는 경우: 추적 · 분석 코드는 없다 — 동의 상태만 저장하고 분석 스크립트는 프로젝트가 동의에 따라 붙인다
- 키워드: 쿠키 동의, 동의 배너, 개인정보 동의, GDPR / cookie consent, consent banner, gdpr, privacy consent

### `error-pages` — 없는 주소(404) · 서버 오류(500, 참조 번호) · 점검 화면 — 이유를 말하고 갈 곳을 준다.

- 종류 · 상태: pattern · stable
- 위치: `@skeleton/marketing` (`packages/marketing/src/patterns/NotFound.stories.tsx`)
- 켜는 법: `--packages marketing` — 함께 따라오는 패키지 `api-client` · `auth` · `legal` · `theme` · `time` · `tokens` · `ui` — `--with-sample` 로도 따라온다
- 필요한 것: `marketing`
- 백엔드: 없음(프런트만)
- 주요 진입점: `NotFoundPage` · `ServerErrorPage` · `MaintenancePage` · `StatusPage`
- 보고 따라 할 스토리: `packages/marketing/src/status/StatusPage.stories.tsx`
- 복사해 시작할 Patterns: `packages/marketing/src/patterns/NotFound.stories.tsx`
- 문서: `packages/marketing/README.md`
- 쓰지 않는 경우: SPA 에서는 HTTP 404 상태 코드를 못 낸다 — 상태 코드가 필요하면 서버 렌더 앱 / 로그인 필요 · 권한 없음(403)은 Patterns/Forbidden(@skeleton/ui)
- 키워드: 404, 오류 페이지, 점검 페이지, 500 에러, 없는 페이지 / 404 page, error page, maintenance page, 500 error, not found

### `screen-patterns` — 제품 화면 틀 — 대시보드 · 목록 · 폼 · 상세 · 로그인 · 권한 없음 · 설정을 Patterns/… 스토리에서 복사해 문구 · 데이터 연결만 바꿔 시작한다.

- 종류 · 상태: pattern · stable
- 위치: `@skeleton/ui` (`apps/storybook/src/patterns/ListPage.stories.tsx`)
- 켜는 법: 모든 프로젝트에 들어간다
- 필요한 것: `ui`
- 백엔드: 없음(프런트만)
- 주요 진입점: `PageHeader` · `Table` · `Pagination` · `EmptyState` · `Field` · `Input` · `Tabs` · `ConfirmDialog` · `Stat`
- 복사해 시작할 Patterns: `apps/storybook/src/patterns/DashboardPage.stories.tsx` · `apps/storybook/src/patterns/ListPage.stories.tsx` · `apps/storybook/src/patterns/FormPage.stories.tsx` · `apps/storybook/src/patterns/DetailPage.stories.tsx` · `apps/storybook/src/patterns/LoginPage.stories.tsx` · `apps/storybook/src/patterns/ForbiddenPage.stories.tsx` · `apps/storybook/src/patterns/SettingsPage.stories.tsx`
- 문서: `docs/ui-catalog.md` · `AGENTS.md`
- 쓰지 않는 경우: 처음부터 짜지 않는다 — 가장 가까운 Pattern 을 복사한다 / 숨은 도우미 파일이 없다 — 한 파일짜리라 복사한 뒤 데이터 훅(TanStack Query)을 잇는 일은 손으로
- 키워드: 대시보드, 목록 화면, 폼 화면, 상세 화면, 설정 화면, 관리자 화면, 화면 틀, 어드민 / dashboard, list page, form page, detail page, settings page, admin screen, screen template

### `script-new-project` — 새 프로젝트 한 줄 찍기 — 이 레포를 복사해 고른 패키지 · 앱만 남기고 이름 · 스코프를 바꾸고 문서와 이 카탈로그를 걸러 다시 쓴다.

- 종류 · 상태: script · stable
- 위치: (`scripts/new-project.sh`)
- 켜는 법: 찍은 프로젝트에는 따라가지 않는다(스켈레톤 도구)
- 백엔드: 없음(프런트만)
- 주요 진입점: `scripts/new-project.sh` · `scripts/new-project.d/stamp.mjs`
- 문서: `docs/new-project-recipe.md` · `AGENTS.md`
- 쓰지 않는 경우: 찍은 프로젝트에는 따라가지 않는다(스켈레톤 도구) / 기존 프로젝트에 패키지를 더하는 도구가 아니다 — packages/<이름> 폴더를 복사하고 앱 package.json 에 한 줄
- 키워드: 새 프로젝트, 프로젝트 만들기, 찍어내기, 스캐폴딩, 프로젝트 시작 / new project, scaffold, stamp, template, project generator

### `script-test-new-project` — new-project.sh 의 테스트 — 빠른 검사와 --full(여러 조합과 레시피의 예제 명령을 정말 찍어 install · lint · typecheck · test · build).

- 종류 · 상태: script · stable
- 위치: (`scripts/test-new-project.sh`)
- 켜는 법: 찍은 프로젝트에는 따라가지 않는다(스켈레톤 도구)
- 백엔드: 없음(프런트만)
- 주요 진입점: `scripts/test-new-project.sh`
- 문서: `AGENTS.md`
- 쓰지 않는 경우: 찍은 프로젝트에는 따라가지 않는다 · --full 은 네트워크와 수 분이 든다
- 키워드: 찍기 테스트, 조합 검증, 스캐폴딩 테스트 / stamp test, combination test, scaffold test

### `script-with-watchdog` — 0% CPU 로 멈추는 빌드 · 테스트(rolldown 교착)를 시간으로 끊고 다시 돌리는 감시자 — 명령 앞에 붙인다.

- 종류 · 상태: script · stable
- 위치: (`scripts/with-watchdog.mjs`)
- 켜는 법: 모든 프로젝트에 들어간다
- 백엔드: 없음(프런트만)
- 주요 진입점: `scripts/with-watchdog.mjs`
- 문서: `README.md`
- 쓰지 않는 경우: 진짜 실패(종료 코드 ≠ 0)는 재시도하지 않고 그대로 낸다 — 멈춤만 다룬다
- 키워드: 빌드 멈춤, 워치독, 교착, 멈춘 테스트 재시도 / watchdog, hang, stall, retry build, timeout

### `script-build-capabilities` — capabilities.json 에서 docs/capabilities.md · llms.txt 를 생성하고(--check 로 어긋남 검사) 같은 가드를 돌린다.

- 종류 · 상태: script · stable
- 위치: (`scripts/build-capabilities.mjs`)
- 켜는 법: 모든 프로젝트에 들어간다
- 백엔드: 없음(프런트만)
- 주요 진입점: `scripts/build-capabilities.mjs` · `scripts/capabilities.d/lib.mjs`
- 문서: `docs/capabilities.schema.json`
- 쓰지 않는 경우: 생성물(docs/capabilities.md · llms.txt)을 손으로 고치지 않는다 — capabilities.json 을 고치고 pnpm capabilities
- 키워드: 기능 카탈로그, 카탈로그 생성, 카탈로그 점검, 기능 목록 / capabilities catalog, generate docs, catalog check, feature list
