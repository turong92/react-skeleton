import { hasPermission, RequirePermission } from '@skeleton/auth'
import { createChunk } from '@skeleton/ui/router'
import type { ReactNode } from 'react'
import type { RouteObject } from 'react-router-dom'
import { BlockedNotice } from '../auth/BlockedNotice'
import { PermissionsFailedNotice } from '../auth/PermissionsFailedNotice'
import { authSession } from '../auth/session'
import type { MessageKey } from '../i18n'
import { privateSeo } from '../seo/routeSeo'
import { chunkScreen } from './chunkScreen'

const admin = createChunk(() => import('./adminPages'))
type AdminPages = typeof import('./adminPages')

/**
 * 같은 권한으로 여는 운영자 화면들. 화면 파일은 권한이 있는 사람만 받는다 — 라우트의 `lazy` 는 가드보다 먼저 돌므로 권한을 알 때만 미리 받고,
 * 아직 모르면(주소로 바로 온 첫 방문) 가드를 지난 뒤 화면 자리(`ChunkPage`)가 받는다.
 */
function operatorScreens(
  anyOf: string[],
  screens: { path: string; title: MessageKey; page: (pages: AdminPages) => ReactNode }[],
): RouteObject {
  const allowed = () => hasPermission(authSession.getState().principal?.permissions, anyOf)
  return {
    element: (
      <RequirePermission
        anyOf={anyOf}
        forbidden={<BlockedNotice />}
        failed={<PermissionsFailedNotice />}
      />
    ),
    children: screens.map(({ path, title, page }) => ({
      path,
      ...chunkScreen(admin, page),
      lazy: async () => (allowed() ? admin.routeLazy() : {}),
      handle: privateSeo(title),
    })),
  }
}

/** 운영자 화면 — `RequireAuth` 아래에 펼친다. 화면을 더하면 `adminPages.ts` 에 한 줄, 여기에 한 줄 */
export const adminRoutes: RouteObject[] = [
  // 관리자 대시보드 — 백엔드 `skeleton.dashboard.admin.enabled`
  operatorScreens(
    ['dashboard.read'],
    [
      {
        path: '/admin/dashboard',
        title: 'nav.adminDashboard',
        page: (m) => <m.AdminDashboardPage />,
      },
    ],
  ),
  operatorScreens(
    ['account.read'],
    [
      { path: '/admin/accounts', title: 'nav.account', page: (m) => <m.AdminAccountsPage /> },
      { path: '/admin/accounts/:id', title: 'nav.account', page: (m) => <m.AdminAccountPage /> },
    ],
  ),
  operatorScreens(
    ['authz.roles'],
    [{ path: '/admin/roles', title: 'nav.adminRoles', page: (m) => <m.AdminRolesPage /> }],
  ),
  // 운영자 API 키 - 백엔드 `skeleton.api-key.admin.enabled`
  operatorScreens(
    ['api-key.read'],
    [{ path: '/admin/api-keys', title: 'nav.adminApiKeys', page: (m) => <m.AdminApiKeysPage /> }],
  ),
  // 운영자 워크스페이스 목록(읽기만) — 백엔드 `skeleton.workspace.admin.enabled`
  operatorScreens(
    ['workspace.read'],
    [
      {
        path: '/admin/workspaces',
        title: 'nav.adminWorkspaces',
        page: (m) => <m.AdminWorkspacesPage />,
      },
    ],
  ),
  // 운영자 결제 도구 — 백엔드 `skeleton.payment.admin.enabled`. 정적 경로가 아니므로 `:id` 는 목록 뒤에
  operatorScreens(
    ['payment.read'],
    [
      { path: '/admin/payments', title: 'nav.adminPayments', page: (m) => <m.AdminPaymentsPage /> },
      {
        path: '/admin/payments/:id',
        title: 'nav.adminPayments',
        page: (m) => <m.AdminPaymentPage />,
      },
    ],
  ),
  // 예약 운영 — 백엔드 `skeleton.booking.admin.enabled`
  operatorScreens(
    ['booking.read'],
    [{ path: '/admin/booking', title: 'nav.adminBooking', page: (m) => <m.AdminBookingPage /> }],
  ),
  // 운영 상품 · 가격 — 백엔드 `skeleton.catalog.admin.enabled`
  operatorScreens(
    ['catalog.manage'],
    [
      { path: '/admin/catalog', title: 'nav.adminCatalog', page: (m) => <m.AdminCatalogPage /> },
      {
        path: '/admin/catalog/:code',
        title: 'nav.adminCatalog',
        page: (m) => <m.AdminCatalogProductPage />,
      },
    ],
  ),
  operatorScreens(
    ['campaign.manage'],
    [
      {
        path: '/admin/campaigns',
        title: 'nav.adminCampaigns',
        page: (m) => <m.AdminCampaignsPage />,
      },
      {
        path: '/admin/referrals',
        title: 'nav.adminReferrals',
        page: (m) => <m.AdminReferralsPage />,
      },
    ],
  ),
  operatorScreens(
    ['coupon.manage'],
    [
      {
        path: '/admin/coupons',
        title: 'nav.adminCoupons',
        page: (m) => <m.AdminCouponDefinitionsPage />,
      },
      {
        path: '/admin/coupons/:id',
        title: 'nav.adminCoupons',
        page: (m) => <m.AdminCouponDefinitionPage />,
      },
    ],
  ),
  operatorScreens(
    ['point.manage'],
    [{ path: '/admin/points', title: 'nav.adminPoints', page: (m) => <m.AdminPointsPage /> }],
  ),
  operatorScreens(
    ['badge.manage'],
    [
      { path: '/admin/badges', title: 'nav.adminBadges', page: (m) => <m.AdminBadgesPage /> },
      {
        path: '/admin/badge-awards',
        title: 'nav.adminBadgeAwards',
        page: (m) => <m.AdminBadgeAwardsPage />,
      },
    ],
  ),
  operatorScreens(
    ['reward.operate'],
    [
      {
        path: '/admin/reward-grants',
        title: 'nav.adminRewardGrants',
        page: (m) => <m.AdminRewardGrantsPage />,
      },
    ],
  ),
  operatorScreens(
    ['notification-broadcast.read'],
    [
      {
        path: '/admin/broadcasts',
        title: 'nav.adminBroadcasts',
        page: (m) => <m.AdminBroadcastsPage />,
      },
      {
        path: '/admin/broadcasts/new',
        title: 'nav.adminBroadcasts',
        page: (m) => <m.AdminBroadcastEditorPage />,
      },
      {
        path: '/admin/broadcasts/:id',
        title: 'nav.adminBroadcasts',
        page: (m) => <m.AdminBroadcastDetailPage />,
      },
      {
        path: '/admin/broadcasts/:id/edit',
        title: 'nav.adminBroadcasts',
        page: (m) => <m.AdminBroadcastEditorPage />,
      },
    ],
  ),
  // 리뷰 운영 - 백엔드 `skeleton.review.admin.enabled`
  operatorScreens(
    ['review.moderate', 'review.reply'],
    [{ path: '/admin/reviews', title: 'nav.adminReviews', page: (m) => <m.AdminReviewsPage /> }],
  ),
]
