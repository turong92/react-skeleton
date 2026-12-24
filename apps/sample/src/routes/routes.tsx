import { RequireAuth } from '@skeleton/auth'
import { createChunk } from '@skeleton/ui/router'
import { accountRoutes } from '../auth/authRoutes'
import { Navigate, type RouteObject } from 'react-router-dom'
import { landingJsonLd } from '../landing/landingSeo'
import { AppFrame } from '../layouts/AppFrame'
import { InvitePage } from '../workspace/InvitePage'
import { WorkspaceLayout } from '../workspace/WorkspaceLayout'
import { WorkspaceSettingsPage } from '../workspace/WorkspaceSettingsPage'
import { NewWorkspacePage, WorkspacesHomePage } from '../workspace/WorkspacesHomePage'
import { hiddenSeo, privateSeo, publicSeo } from '../seo/routeSeo'
import { adminRoutes } from './adminRoutes'
import { BadgesPage } from './BadgesPage'
import { BookingPage } from './BookingPage'
import { BookingSeatsPage } from './BookingSeatsPage'
import { chunkScreen } from './chunkScreen'
import { CouponsPage } from './CouponsPage'
import { HomeRoute } from './HomeRoute'
import { LegalRoute } from './LegalRoute'
import { NoteFormPage } from './NoteFormPage'
import { NotesPage } from './NotesPage'
import { NotFoundPage } from './NotFoundPage'
import { ProductPage } from './ProductPage'
import { ProfilePage } from './ProfilePage'
import { RewardsPage } from './RewardsPage'
import { HelpPage } from './HelpPage'
import { SearchPage } from './SearchPage'
import { SettingsPage } from './SettingsPage'

// 열 때 받는 묶음 — 첫 JS 를 gzip 10 kB 넘게 줄이는 화면만 나눈다. 다 받을 때까지 지금 화면이 남는다
const payment = createChunk(() => import('./paymentPages'))
const board = createChunk(() => import('./boardPages'))
/** 노트 상세는 영상 올리기 · 재생(`@skeleton/video`)을 데려온다 */
const noteDetail = createChunk(() => import('./NoteDetailPage'))

/**
 * 라우트 정의 — path → page 매핑은 여기(운영자 화면은 `adminRoutes.tsx`). 로그인해야 보이는 화면은 `RequireAuth` 아래(비로그인은 `/login`, 돌아올 위치를 기억한다).
 * `/` 는 누구에게나 열려 있고 로그인 여부로 랜딩 · 대시보드가 갈린다(`HomeRoute`). 약관 · 방침 · 404 도 공개.
 * 모든 라우트에 `handle.seo`(검색 · 공유 미리보기)를 단다 — 공개 페이지는 노출, 나머지는 `noindex`(`routes.test.tsx` 가 지킨다).
 * `/notes/new` 는 `/notes/:id` 보다 먼저 맞는다(React Router 가 더 구체적인 경로를 고른다) — `/board/new` 도 같다.
 */
export const routes: RouteObject[] = [
  {
    element: <AppFrame />,
    children: [
      {
        path: '/',
        element: <HomeRoute />,
        handle: publicSeo('seo.landing.title', 'seo.landing.description', {
          jsonLd: landingJsonLd,
        }),
      },
      // 로그인 · 가입 · 메일 확인 · 비밀번호 재설정 · 링크 로그인 · 계정 설정(`@skeleton/auth` 의 `createAuthRoutes` — 방법은 `auth/authConfig.ts`)
      ...accountRoutes,
      {
        path: '/terms',
        element: <LegalRoute doc="terms" />,
        handle: publicSeo('seo.terms.title', 'seo.terms.description'),
      },
      {
        path: '/privacy',
        element: <LegalRoute doc="privacy" />,
        handle: publicSeo('seo.privacy.title', 'seo.privacy.description'),
      },
      {
        path: '/refund',
        element: <LegalRoute doc="refund" />,
        handle: publicSeo('seo.refund.title', 'seo.refund.description'),
      },
      // 도움말 - 자주 묻는 질문 + 문의 폼(`@skeleton/inquiry`). 로그인 없이 열린다(서버 `POST /api/v1/inquiries` 가 공개). 검색에는 내지 않는다
      { path: '/help', element: <HelpPage />, handle: privateSeo('help.title') },
      // 팀 초대 수락 - 메일의 링크(`/invite?token=…`)는 로그인 없이 열린다(미리보기). 로그인 · 가입은 이 화면이 보내고, 돌아와 수락한다
      { path: '/invite', element: <InvitePage />, handle: privateSeo('workspace.tabsLabel') },
      // 게시판은 로그인하지 않아도 열린다(서버 `allow-anonymous-read`) - 읽기는 누구나, 쓰기는 로그인했거나 게시판이 비회원 쓰기를 허락할 때(화면이 가린다). 검색에는 노출하지 않는다
      {
        path: '/board',
        ...chunkScreen(board, (m) => <m.BoardPage />),
        handle: privateSeo('nav.board'),
      },
      {
        path: '/board/new',
        ...chunkScreen(board, (m) => <m.BoardFormPage />),
        handle: privateSeo('nav.board'),
      },
      {
        path: '/board/:id',
        ...chunkScreen(board, (m) => <m.BoardPostPage />),
        handle: privateSeo('nav.board'),
      },
      {
        path: '/board/:id/edit',
        ...chunkScreen(board, (m) => <m.BoardFormPage />),
        handle: privateSeo('nav.board'),
      },
      // 프로필 배지 - 로그인 없이 읽는다(견본 앱이 서버 `skeleton.badge.http.allow-anonymous-read: true` 로 켠다). 주소에 계정 id 가 있어 검색에 내지 않고, 필명 화면에는 붙이지 않는다
      {
        path: '/profile/:accountId',
        element: <ProfilePage />,
        handle: privateSeo('profile.title'),
      },
      // 상품 화면 - 로그인 없이 읽는다(카탈로그 공개 읽기 + 서버 리뷰 `allow-anonymous-read`). 랜딩 가격표 카드가 여기로 잇는다. 상품마다 제목이 달라 검색에는 내지 않는다
      { path: '/products/:code', element: <ProductPage />, handle: privateSeo('products.title') },
      {
        element: <RequireAuth />,
        children: [
          { path: '/notes', element: <NotesPage />, handle: privateSeo('nav.notes') },
          { path: '/notes/new', element: <NoteFormPage />, handle: privateSeo('nav.notes') },
          {
            path: '/notes/:id',
            ...chunkScreen(noteDetail, (m) => <m.NoteDetailPage />),
            handle: privateSeo('nav.notes'),
          },
          {
            path: '/notes/:id/edit',
            element: <NoteFormPage />,
            handle: privateSeo('nav.notes'),
          },
          // 워크스페이스(팀) - 팀은 주소의 slug 에서 읽는다(`/w/:slug/…`, 탭마다 독립). `/workspaces` 는 첫 화면(마지막에 쓴 팀으로 보낸다)
          {
            path: '/workspaces',
            element: <WorkspacesHomePage />,
            handle: privateSeo('workspace.tabsLabel'),
          },
          {
            path: '/workspaces/new',
            element: <NewWorkspacePage />,
            handle: privateSeo('workspace.tabsLabel'),
          },
          {
            path: '/w/:slug',
            element: <WorkspaceLayout />,
            handle: privateSeo('workspace.tabsLabel'),
            children: [
              { index: true, element: <Navigate to="notes" replace /> },
              { path: 'notes', element: <NotesPage />, handle: privateSeo('nav.notes') },
              { path: 'notes/new', element: <NoteFormPage />, handle: privateSeo('nav.notes') },
              {
                path: 'notes/:id',
                ...chunkScreen(noteDetail, (m) => <m.NoteDetailPage />),
                handle: privateSeo('nav.notes'),
              },
              {
                path: 'notes/:id/edit',
                element: <NoteFormPage />,
                handle: privateSeo('nav.notes'),
              },
              {
                path: 'settings',
                element: <WorkspaceSettingsPage />,
                handle: privateSeo('nav.settings'),
              },
            ],
          },
          // 응원하기 — 결제는 `@skeleton/payment`. `/payments/return` 은 `/payments/:id` 보다 먼저 맞는다(정적 경로가 앞선다)
          {
            path: '/cheer',
            ...chunkScreen(payment, (m) => <m.CheerPage />),
            handle: privateSeo('nav.cheer'),
          },
          {
            path: '/payments/return',
            ...chunkScreen(payment, (m) => <m.PaymentReturnPage />),
            handle: privateSeo('cheer.return.title'),
          },
          {
            path: '/cheers',
            ...chunkScreen(payment, (m) => <m.CheersPage />),
            handle: privateSeo('cheer.history.title'),
          },
          {
            path: '/payments/:id',
            ...chunkScreen(payment, (m) => <m.PaymentDetailPage />),
            handle: privateSeo('cheer.detail.title'),
          },
          // 예약 — 내 예약 · 자리 고르기(풀에 대기실이 달려 있으면 문 안에서). 결제는 `@skeleton/payment`, 백엔드 `booking` · `waiting-room` 을 붙인 만큼 열린다
          { path: '/booking', element: <BookingPage />, handle: privateSeo('nav.booking') },
          {
            path: '/booking/:poolId',
            element: <BookingSeatsPage />,
            handle: privateSeo('booking.seats.title'),
          },
          // 구독 — 결제는 `@skeleton/payment`. 백엔드 `skeleton.payment.subscription.enabled=true` 가 있어야 열린다
          {
            path: '/subscribe',
            ...chunkScreen(payment, (m) => <m.SubscribePage />),
            handle: privateSeo('nav.subscription'),
          },
          {
            path: '/subscriptions/return',
            ...chunkScreen(payment, (m) => <m.SubscriptionReturnPage />),
            handle: privateSeo('subscription.return.title'),
          },
          {
            path: '/subscription',
            ...chunkScreen(payment, (m) => <m.SubscriptionPage />),
            handle: privateSeo('subscription.title'),
          },
          // 혜택 — 출석 · 친구 초대 · 쿠폰함 · 포인트(`@skeleton/rewards`). 백엔드 `campaign` · `coupon` · `point` 모듈을 붙인 만큼 열린다
          { path: '/rewards', element: <RewardsPage />, handle: privateSeo('nav.rewards') },
          {
            path: '/rewards/coupons',
            element: <CouponsPage />,
            handle: privateSeo('rewards.coupons.title'),
          },
          {
            path: '/rewards/badges',
            element: <BadgesPage />,
            handle: privateSeo('rewards.badges.title'),
          },
          // 검색 - 백엔드 `search` · `search-jdbc`. 서버가 로그인한 호출자만 받는다(남의 노트는 결과에 없다). 글자마다 화면이 달라 검색 엔진에는 내지 않는다
          { path: '/search', element: <SearchPage />, handle: privateSeo('search.title') },
          { path: '/settings', element: <SettingsPage />, handle: privateSeo('nav.settings') },
          ...adminRoutes,
        ],
      },
      {
        path: '*',
        element: <NotFoundPage />,
        handle: hiddenSeo('notFound.title', 'notFound.body'),
      },
    ],
  },
]
