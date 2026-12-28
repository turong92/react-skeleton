import { hasPermission, useAuth } from '@skeleton/auth'
import { defaultDashboardLabels, koDashboardLabels, DashboardView } from '@skeleton/dashboard'
import { Link } from 'react-router-dom'
import { dashboardApi } from '../adminDashboard/api'
import { languageOf, useT } from '../i18n'

/**
 * 관리자 대시보드 - `@skeleton/dashboard`(`DashboardView` 한 덩어리). 백엔드는 `dashboard` 모듈(`skeleton.dashboard.admin.enabled=true`, 이 앱은 켬)과 `dashboard.read` 권한이 필요하다.
 * Cloudflare · GA 숫자는 서버에 키를 넣은 만큼 보이고, 없는 출처는 그 카드만 「키를 넣으면 보입니다」 안내로 남는다.
 * 필요 없는 프로젝트는 이 파일과 `adminPages.ts` · 라우트 · 메뉴 한 줄을 지운다.
 */
export function AdminDashboardPage() {
  const { t, locale } = useT()
  const { principal } = useAuth()
  const language = languageOf(locale)
  // 로그인 정보(계정 id)가 오기 전에는 그리지 않는다 - 화면 설정을 공용 키로 읽었다가 바꾸지 않게
  if (!principal) return null
  return (
    <DashboardView
      api={dashboardApi}
      locale={language === 'ko' ? 'ko-KR' : 'en-US'}
      labels={language === 'ko' ? koDashboardLabels : defaultDashboardLabels}
      subtitle={t('appName')}
      layoutKey={principal.accountId}
      canManageTargets={hasPermission(principal.permissions, 'dashboard.manage')}
      renderLink={(href, children, className) => (
        <Link to={href} className={className}>
          {children}
        </Link>
      )}
    />
  )
}
