import { useAuth, useCan } from '@skeleton/auth'
import { AdminAccounts } from '@skeleton/auth/admin'
import { useAssignableRoles } from '../adminRoles/useAssignableRoles'
import { adminAccountsApi } from '../adminAccounts/api'
import { useAuthLabels } from '../auth/useAuthLabels'
import { useT } from '../i18n'

/**
 * 운영자 계정 화면 — `@skeleton/auth/admin`(선택 내보내기). 백엔드는 `skeleton.account.admin.enabled=true`(이 앱은 켬)와 `account.read` 권한이 필요하다(정지 · 해제 · 복구는 `account.manage`, 역할은 `account.roles`). 줄 수 있는 역할은 서버의 `GET /admin/accounts/assignable-roles` 에서 온다.
 * 필요 없는 프로젝트는 이 파일과 `adminPages.ts` · 라우트 한 줄을 지우면 번들에서도 빠진다.
 */
export function AdminAccountsPage() {
  const { locale } = useT()
  return (
    <AdminAccounts
      api={adminAccountsApi}
      locale={locale}
      can={useCan()}
      mfaReset // 백엔드 `skeleton.auth-mfa.admin.enabled`(이 앱은 켬) - 사유를 적고 2단계 인증을 해제한다(`mfa.reset`)
      assignableRoles={useAssignableRoles()}
      callerPermissions={useAuth().principal?.permissions ?? []}
      labels={useAuthLabels()}
    />
  )
}
