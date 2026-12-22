import { Alert, Button, PageHeader, Skeleton } from '@skeleton/ui'
import { useCallback, useState } from 'react'
import { authErrorMessage } from '../screens/errors'
import { mergeLabels, type AuthLabels } from '../screens/labels'
import { useResource } from '../screens/useResource'
import type { AdminAccount } from '../account/types'
import { AccountStateNotice } from '../screens/AccountStateNotice'
import { AdminAccountsTable, type AdminAccountsQueryState } from './AdminAccountsTable'
import { adminBlocked } from './adminErrors'
import type { AdminAccountsApi } from './adminApi'
import { CreateAccountDialog } from './CreateAccountDialog'
import type { RoleChoice } from './rowActions'

export type AdminAccountsProps = {
  api: AdminAccountsApi
  assignableRoles: RoleChoice[]
  /** 호출자의 권한 목록 - `AdminAccountsTable` 의 같은 이름 prop */
  callerPermissions?: readonly string[]
  /** 호출자의 권한 질문(`useCan()`) - 표의 명령을 권한으로 가린다. 기본 모두 허용 */
  can?: (key: string) => boolean
  /**
   * 줄 메뉴에 「2단계 해제」를 둔다(기본 꺼짐 - 백엔드 `auth-mfa` 의 `admin.enabled` 와 `mfa.reset` 권한을 켠 앱만). 메뉴는 `can('mfa.reset')` 일 때만 보인다
   */
  mfaReset?: boolean
  /**
   * 「계정 만들기」 단추와 입력창을 둔다(기본 꺼짐 - 백엔드가 `POST /admin/accounts` 를 연 앱만). 단추는 `can('account.create')` 일 때만 보인다
   */
  allowCreate?: boolean
  /** 계정을 만든 직후 - 앱이 역할 부여 같은 뒷일을 붙인다(목록은 이미 새로 받는 중). 던지면 「계정은 만들었고 뒷일만 실패」를 알리고 창이 열린 채 남으며, 다시 누르면 이 콜백만 다시 부른다 */
  onCreated?: (account: AdminAccount) => void | Promise<void>
  pageSize?: number
  /** 줄에서 계정 상세로 가는 주소 - `AdminAccountsTable` 의 같은 이름 prop. 안 주면 링크 없음 */
  rowHref?: (account: AdminAccount) => string
  /** 날짜를 적는 언어 - `AdminAccountsTable` 의 같은 이름 prop */
  locale?: string
  formatDate?: (iso: string) => string
  /** 차단 안내의 「문의」 링크 */
  supportHref?: string
  labels?: Partial<AuthLabels>
}

/** 운영자 계정 화면 — 목록을 불러 와 표에 잇는다. 403(ADMIN 이 아니거나 저장된 계정이 더는 활성 관리자가 아님)은 「접근 차단」 안내 — 로그아웃하지 않는다 */
export function AdminAccounts({
  api,
  assignableRoles,
  callerPermissions,
  can,
  mfaReset = false,
  allowCreate = false,
  onCreated,
  pageSize = 20,
  rowHref,
  locale,
  formatDate,
  supportHref,
  labels: given,
}: AdminAccountsProps) {
  const labels = mergeLabels(given)
  const [query, setQuery] = useState<AdminAccountsQueryState>({ email: '', status: '' })
  // 아이디를 켠 서버는 응답에 `loginId` 키를 싣는다. 한 번 본 뒤에는 결과가 비어도 열 · 찾기 칸을 지키지 않으면 아이디를 찾다 실패한 순간 칸이 사라진다
  const [loginIdOn, setLoginIdOn] = useState(false)
  const [page, setPage] = useState(0)
  const load = useCallback(
    () =>
      api.list({
        email: query.email.trim(),
        loginId: query.loginId?.trim() || undefined,
        status: query.status || undefined,
        page,
        size: pageSize,
      }),
    [api, query, page, pageSize],
  )
  const list = useResource(load)
  const sawLoginId = list.data?.values.some((a) => a.loginId !== undefined) === true
  if (sawLoginId && !loginIdOn) setLoginIdOn(true) // 렌더 중 같은 컴포넌트의 상태를 맞추는 정해진 방법
  const [creating, setCreating] = useState(false)
  const canCreate = allowCreate && (can ? can('account.create') : true)
  const after = (task: () => Promise<unknown>) => async () => {
    await task()
    list.reload()
  }

  if (adminBlocked(list.error))
    return <AccountStateNotice kind="blocked" supportHref={supportHref} labels={given} />
  return (
    <div>
      <PageHeader
        title={labels.adminTitle}
        actions={
          canCreate && <Button onClick={() => setCreating(true)}>{labels.adminCreateOpen}</Button>
        }
      />
      {creating && (
        <CreateAccountDialog
          labels={labels}
          onClose={() => setCreating(false)}
          create={api.create}
          afterCreate={onCreated}
          onListChanged={list.reload}
        />
      )}
      {list.error ? (
        <Alert tone="danger">{authErrorMessage(list.error, labels).message}</Alert>
      ) : !list.data ? (
        <Skeleton />
      ) : (
        <AdminAccountsTable
          accounts={list.data.values}
          pagination={list.data.pagination}
          assignableRoles={assignableRoles}
          can={can}
          callerPermissions={callerPermissions}
          query={query}
          onQueryChange={(next) => {
            setQuery(next)
            setPage(0)
          }}
          onPage={setPage}
          onSuspend={(id, reason) => after(() => api.suspend(id, reason))()}
          onUnsuspend={(id) => after(() => api.unsuspend(id))()}
          onRestore={(id) => after(() => api.restore(id))()}
          onGrantRole={(id, role) => after(() => api.grantRole(id, role))()}
          onRevokeRole={(id, role) => after(() => api.revokeRole(id, role))()}
          onResetMfa={mfaReset ? (id, reason) => api.resetMfa(id, reason) : undefined}
          rowHref={rowHref}
          locale={locale}
          formatDate={formatDate}
          showLoginId={loginIdOn}
          labels={given}
        />
      )}
    </div>
  )
}
