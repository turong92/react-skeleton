import {
  Alert,
  Avatar,
  Badge,
  Button,
  ConfirmDialog,
  EmptyState,
  Field,
  FilterBar,
  Input,
  Pagination,
  RowMenu,
  Select,
  Table,
} from '@skeleton/ui'
import type { PaginationMeta } from '@skeleton/api-client'
import { useState } from 'react'
import type { AccountStatus, AdminAccount } from '../account/types'
import styles from '../screens/auth.module.css'
import { mergeLabels, type AuthLabels } from '../screens/labels'
import { useAction } from '../screens/useAction'
import { MfaResetDialog } from './MfaResetDialog'
import { rowActions, type RoleChoice } from './rowActions'

/** 표 위 검색 · 필터의 값. `loginId` 는 아이디를 켠 서버에서만 쓴다(비어 있으면 거르지 않는다) */
export type AdminAccountsQueryState = {
  email: string
  status: AccountStatus | ''
  loginId?: string
}

export type AdminAccountsTableProps = {
  accounts: AdminAccount[]
  pagination: PaginationMeta
  /** 운영자가 줄 수 있는 역할(예 `['ADMIN','MODERATOR']`) */
  assignableRoles: RoleChoice[]
  /** 호출자의 권한 목록(`principal.permissions`) - 주면 권한 상승이 될 역할 · 계정 명령을 메뉴에서 뺀다. `assignableRoles` 가 `{ name, permissions }` 일 때 뜻이 있다 */
  callerPermissions?: readonly string[]
  /** 호출자의 권한 질문 - 정지 · 해제 · 복구 = `account.manage`, 역할 = `account.roles`. 없으면 그 명령을 메뉴에서 뺀다. 기본 모두 허용 */
  can?: (key: string) => boolean
  query: AdminAccountsQueryState
  onQueryChange: (query: AdminAccountsQueryState) => void
  onPage: (page: number) => void
  onSuspend: (id: string, reason?: string) => Promise<unknown>
  onUnsuspend: (id: string) => Promise<unknown>
  onRestore: (id: string) => Promise<unknown>
  onGrantRole: (id: string, role: string) => Promise<unknown>
  onRevokeRole: (id: string, role: string) => Promise<unknown>
  /** 2단계 인증 해제(사유 필수) - 주면 계정 줄 메뉴에 「2단계 해제」가 생기고(`can('mfa.reset')`), 서버가 거절하면(자기 자신 · 권한 상승 · 이미 꺼짐) 창 안에서 이유를 말한다 */
  onResetMfa?: (id: string, reason: string) => Promise<unknown>
  /** 줄에서 계정 상세로 가는 주소 - 주면 이메일(없으면 아이디 · id)이 이 주소의 링크가 된다. 안 주면 지금처럼 글자만 */
  rowHref?: (account: AdminAccount) => string
  /** 날짜를 적는 언어(`ko-KR` …). 없으면 브라우저 설정. `formatDate` 를 주면 그쪽이 우선 */
  locale?: string
  formatDate?: (iso: string) => string
  /**
   * 「아이디」 열과 「아이디로 찾기」 칸을 그린다. 기본은 목록에 `loginId` 키가 하나라도 있는지(= 서버가 아이디를 켰는지) —
   * 정확히 일치하는 아이디를 찾다가 결과가 비면 키를 볼 줄이 없어 칸이 사라지므로, 목록을 부르는 화면(`AdminAccounts`)이 한 번 켜지면 계속 켠다
   */
  showLoginId?: boolean
  labels?: Partial<AuthLabels>
}

const tone = (status: AccountStatus) =>
  status === 'ACTIVE' ? 'success' : status === 'SUSPENDED' ? 'warning' : 'danger'

/** 운영자 계정 표 — 검색 · 상태 필터 · 쪽 이동 · 줄마다 ⋯ 메뉴(정지 · 해제 · 복구 · 역할). 선택 내보내기: `@skeleton/auth/admin` */
export function AdminAccountsTable({
  accounts,
  pagination,
  assignableRoles,
  callerPermissions,
  can,
  query,
  onQueryChange,
  onPage,
  onSuspend,
  onUnsuspend,
  onRestore,
  onGrantRole,
  onRevokeRole,
  onResetMfa,
  locale,
  formatDate = (iso) => new Date(iso).toLocaleDateString(locale),
  rowHref,
  showLoginId: showLoginIdProp,
  labels: given,
}: AdminAccountsTableProps) {
  const labels = mergeLabels(given)
  const showLoginId = showLoginIdProp ?? accounts.some((a) => a.loginId !== undefined)
  const [suspending, setSuspending] = useState<AdminAccount | null>(null)
  const [reason, setReason] = useState('')
  /** 아이디 찾기 칸에 쓰는 중인 값 - 낼 때(Enter · 단추)만 `query.loginId` 가 된다 */
  const [idDraft, setIdDraft] = useState(query.loginId ?? '')
  // 밖에서 질의가 바뀌면(필터 초기화 · 주소로 들어온 검색) 초안도 따라간다 - 낡은 글자가 질의와 다르게 남지 않게. 질의가 그대로인 동안은 쓰는 중인 초안을 건드리지 않는다
  const [queriedId, setQueriedId] = useState(query.loginId ?? '')
  if ((query.loginId ?? '') !== queriedId) {
    setQueriedId(query.loginId ?? '')
    setIdDraft(query.loginId ?? '')
  }
  const action = useAction(labels)
  const [resettingMfa, setResettingMfa] = useState<AdminAccount | null>(null)
  const [mfaNotice, setMfaNotice] = useState<string | null>(null)
  const nameOf = (account: AdminAccount) => account.email ?? account.loginId ?? account.id

  function items(account: AdminAccount) {
    const base = rowActions(account, assignableRoles, can, callerPermissions).map((a) => ({
      key: a.kind,
      label:
        a.kind === 'suspend'
          ? labels.adminSuspend
          : a.kind === 'unsuspend'
            ? labels.adminUnsuspend
            : a.kind === 'restore'
              ? labels.adminRestore
              : a.kind.startsWith('grant')
                ? labels.adminGrantRole(a.role ?? '')
                : labels.adminRevokeRole(a.role ?? ''),
      danger: a.kind === 'suspend',
      onSelect: () => {
        if (a.kind === 'suspend') return setSuspending(account)
        if (a.kind === 'unsuspend') return void action.run(() => onUnsuspend(account.id))
        if (a.kind === 'restore') return void action.run(() => onRestore(account.id))
        if (a.role && a.kind.startsWith('grant'))
          return void action.run(() => onGrantRole(account.id, a.role!))
        if (a.role) return void action.run(() => onRevokeRole(account.id, a.role!))
      },
    }))
    // 2단계 해제는 상태와 상관없이 낸다(꺼져 있으면 서버가 이유를 말한다 - 줄마다 상태를 묻지 않는다)
    const resettable = onResetMfa && account.status !== 'DELETED' && (can?.('mfa.reset') ?? true)
    return resettable
      ? [
          ...base,
          {
            key: 'mfa-reset',
            label: labels.adminMfaReset,
            danger: true,
            onSelect: () => {
              setMfaNotice(null)
              setResettingMfa(account)
            },
          },
        ]
      : base
  }

  async function confirmSuspend() {
    if (!suspending) return
    await action.run(() => onSuspend(suspending.id, reason.trim() || undefined))
    setSuspending(null)
    setReason('')
  }

  const findByLoginId = () => onQueryChange({ ...query, loginId: idDraft.trim() })

  return (
    <div className={styles.stack}>
      <FilterBar
        label={labels.adminCaption}
        search={{
          label: labels.adminSearch,
          placeholder: labels.adminSearch,
          value: query.email,
          onChange: (email) => onQueryChange({ ...query, email }),
          // 「찾기」 단추(폼 제출)는 아이디 초안을 낸다
          onSubmit: showLoginId ? findByLoginId : undefined,
        }}
      >
        {showLoginId && (
          // 정확 일치라 입력 중에는 늘 빈 결과다 - 글자마다 묻지 않고 Enter 로 낸다(아이디 조각이 주소 · 로그에 남지 않는다)
          <Field label={labels.adminSearchLoginId} labelHidden>
            {(control) => (
              <Input
                {...control}
                type="search"
                // 안내 글(「… (정확히 일치)」)이 잘리지 않는 너비
                size={28}
                enterKeyHint="search"
                placeholder={labels.adminSearchLoginId}
                autoCapitalize="none"
                spellCheck={false}
                value={idDraft}
                onChange={(e) => {
                  setIdDraft(e.target.value)
                  // 비우면 거름이 바로 풀린다(찾는 중이었을 때만)
                  if (e.target.value === '' && query.loginId)
                    onQueryChange({ ...query, loginId: '' })
                }}
                onKeyDown={(e) => {
                  // 한글 조합을 끝내는 Enter 는 보내지 않는다
                  if (e.key !== 'Enter' || e.nativeEvent.isComposing) return
                  e.preventDefault()
                  findByLoginId()
                }}
              />
            )}
          </Field>
        )}
        {showLoginId && (
          <Button type="submit" variant="secondary">
            {labels.adminFindLoginId}
          </Button>
        )}
        <Field label={labels.adminStatusFilter} labelHidden>
          {(control) => (
            <Select
              {...control}
              value={query.status}
              onChange={(e) =>
                onQueryChange({ ...query, status: e.target.value as AccountStatus | '' })
              }
            >
              <option value="">{labels.adminStatusAll}</option>
              {['ACTIVE', 'SUSPENDED', 'DELETED'].map((status) => (
                <option key={status} value={status}>
                  {labels.adminStatus[status] ?? status}
                </option>
              ))}
            </Select>
          )}
        </Field>
      </FilterBar>
      {action.error && <Alert tone="danger">{action.error.message}</Alert>}
      {mfaNotice && <Alert tone="success">{mfaNotice}</Alert>}
      <Table
        caption={labels.adminCaption}
        rows={accounts}
        rowKey={(a) => a.id}
        // 쪽 제목(`AdminAccounts` 의 h1) 바로 아래라 h2 - 아이디 정확 일치는 결과가 비는 일이 흔하다
        empty={<EmptyState title={labels.adminEmpty} headingLevel={2} />}
        columns={[
          {
            key: 'email',
            header: labels.adminColumns.email,
            rowHeader: true,
            wrap: 'anywhere',
            render: (a) => (
              <span className={styles.person}>
                {/* 이름은 옆 글자가 말한다 - 아바타는 낭독에서 뺀다 */}
                <span aria-hidden="true">
                  <Avatar name={nameOf(a)} size="sm" />
                </span>
                {rowHref ? (
                  <a className={styles.link} href={rowHref(a)}>
                    {nameOf(a)}
                  </a>
                ) : (
                  (a.email ?? '-')
                )}
              </span>
            ),
          },
          ...(showLoginId
            ? [
                {
                  key: 'loginId',
                  header: labels.loginId,
                  wrap: 'anywhere' as const,
                  render: (a: AdminAccount) => a.loginId ?? '-',
                },
              ]
            : []),
          { key: 'name', header: labels.adminColumns.name, render: (a) => a.displayName ?? '-' },
          {
            key: 'status',
            header: labels.adminColumns.status,
            render: (a) => (
              <span>
                <Badge tone={tone(a.status)}>{labels.adminStatus[a.status] ?? a.status}</Badge>
                {a.suspendedReason && <span className={styles.muted}> {a.suspendedReason}</span>}
                {a.purgeAfter && (
                  <span className={styles.muted}>
                    {' '}
                    {labels.adminPurgeAfter(formatDate(a.purgeAfter))}
                  </span>
                )}
              </span>
            ),
          },
          { key: 'roles', header: labels.adminColumns.roles, render: (a) => a.roles.join(', ') },
          {
            key: 'created',
            header: labels.adminColumns.created,
            render: (a) => formatDate(a.createdAt),
          },
          {
            key: 'lastLogin',
            header: labels.adminColumns.lastLogin,
            render: (a) => (a.lastLoginAt ? formatDate(a.lastLoginAt) : '-'),
          },
          {
            key: 'actions',
            header: labels.adminColumns.actions,
            render: (a) => {
              const menu = items(a)
              return menu.length > 0 ? (
                <RowMenu label={labels.adminRowMenu(a.email ?? a.id)} items={menu} />
              ) : null
            },
          },
        ]}
      />
      <Pagination
        page={pagination.page}
        totalPages={pagination.totalPages}
        onPageChange={onPage}
        previousLabel={labels.adminPrevious}
        nextLabel={labels.adminNext}
      />
      {resettingMfa && onResetMfa && (
        <MfaResetDialog
          email={nameOf(resettingMfa)}
          labels={labels}
          onClose={() => setResettingMfa(null)}
          onReset={async (reason) => {
            await onResetMfa(resettingMfa.id, reason)
            setMfaNotice(labels.adminMfaResetDone(nameOf(resettingMfa)))
            setResettingMfa(null)
          }}
        />
      )}
      <ConfirmDialog
        open={suspending !== null}
        onClose={() => {
          setSuspending(null)
          setReason('') // 닫을 때 비운다 — 다음 계정 정지에 이전 사유가 채워지지 않게
        }}
        onConfirm={confirmSuspend}
        title={labels.adminSuspendTitle(suspending?.email ?? '')}
        description={
          <Field label={labels.adminSuspendReason}>
            {(control) => (
              <Input
                {...control}
                maxLength={200}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              />
            )}
          </Field>
        }
        confirmLabel={labels.adminSuspend}
        cancelLabel={labels.cancel}
        closeLabel={labels.cancel}
        busy={action.busy}
      />
    </div>
  )
}
