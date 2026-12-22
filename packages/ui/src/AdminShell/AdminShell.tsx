import { useEffect, useState, type ReactNode } from 'react'
import { Badge } from '../Badge/Badge'
import { Button } from '../Button/Button'
import { Drawer } from '../Drawer/Drawer'
import { Icon, type IconName } from '../Icon/Icon'
import styles from './AdminShell.module.css'

export type AdminNavItem = {
  key: string
  label: string
  href: string
  icon?: IconName
  /** 메뉴 옆 알약(대기 건수 등) */
  badge?: string | number
  /** 알약을 읽어 주는 말(예: `3 waiting`). 없으면 `badge` 그대로 */
  badgeLabel?: string
  /** 지금 보고 있는 화면 — 앱의 라우터가 정한다 */
  active?: boolean
  /** 바깥 주소 — 새 창으로 열고 「↗」 아이콘과 낭독 안내(`externalLabel`)를 붙인다 */
  external?: boolean
}

export type AdminNavGroup = {
  key: string
  /** 묶음 제목(없으면 제목 없이) */
  label?: string
  items: AdminNavItem[]
}

export type AdminLinkProps = {
  href: string
  className: string
  'aria-current'?: 'page'
  /** `external` 항목에만 온다 */
  target?: '_blank'
  rel?: string
  onClick: () => void
  children: ReactNode
}

export type AdminShellProps = {
  nav: AdminNavGroup[]
  /** 메뉴 맨 위 — 앱 고르기. 고른 뒤 폰 서랍을 닫으려면 함수로: `({ close }) => …` */
  switcher?: ReactNode | ((menu: { close: () => void }) => ReactNode)
  /** 메뉴 맨 아래 — 로그인한 사람 */
  user?: ReactNode
  /** 본문 위 머리 줄 */
  header?: ReactNode
  /** 라우터 링크로 바꿔 그리기: `(props) => <Link {...props} to={props.href} />` */
  renderLink?: (props: AdminLinkProps, item: AdminNavItem) => ReactNode
  /** 폰에서 메뉴를 여는 단추의 이름 */
  menuLabel?: string
  /** 메뉴 landmark 와 서랍의 이름 */
  navLabel?: string
  closeLabel?: string
  /** `external` 항목에 덧붙여 읽어 주는 말 */
  externalLabel?: string
  children: ReactNode
}

/** 어드민 틀 — 왼쪽 메뉴 · 머리 · 본문. 폰 폭에서는 메뉴가 `Drawer` 로 들어간다 */
export function AdminShell({
  nav,
  switcher,
  user,
  header,
  renderLink = (props) => <a {...props} />,
  menuLabel = 'Menu',
  navLabel = 'Admin',
  closeLabel,
  externalLabel = '(opens in a new tab)',
  children,
}: AdminShellProps) {
  const [open, setOpen] = useState(false)
  const close = () => setOpen(false)
  // 서랍을 연 채 창을 넓히면 왼쪽 메뉴가 비어 있다 — 넓어지면 서랍을 닫는다(폭은 module.css 와 같은 값)
  useEffect(() => {
    if (!open) return
    const narrow = window.matchMedia?.('(max-width: 48rem)')
    const onChange = (e: MediaQueryListEvent) => {
      if (!e.matches) setOpen(false)
    }
    narrow?.addEventListener('change', onChange)
    return () => narrow?.removeEventListener('change', onChange)
  }, [open])
  const top = typeof switcher === 'function' ? switcher({ close }) : switcher
  const menu = (
    <>
      {top && <div className={styles.switcher}>{top}</div>}
      <nav aria-label={navLabel} className={styles.nav}>
        {nav.map((group) => (
          <div key={group.key} className={styles.group}>
            {group.label && <p className={styles.groupLabel}>{group.label}</p>}
            <ul className={styles.list}>
              {group.items.map((item) => (
                <li key={item.key}>
                  {renderLink(
                    {
                      href: item.href,
                      className: styles.item,
                      'aria-current': item.active ? 'page' : undefined,
                      ...(item.external && {
                        target: '_blank' as const,
                        rel: 'noopener noreferrer',
                      }),
                      onClick: close,
                      children: (
                        <>
                          {item.icon && <Icon name={item.icon} />}
                          <span className={styles.label}>{item.label}</span>
                          {item.badge !== undefined && (
                            <Badge tone="warning">
                              {item.badgeLabel ? (
                                <>
                                  <span aria-hidden="true">{item.badge}</span>
                                  <span className={styles.srOnly}>{item.badgeLabel}</span>
                                </>
                              ) : (
                                item.badge
                              )}
                            </Badge>
                          )}
                          {item.external && (
                            <>
                              <Icon name="external-link" />
                              <span className={styles.srOnly}>{externalLabel}</span>
                            </>
                          )}
                        </>
                      ),
                    },
                    item,
                  )}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
      {user && <div className={styles.user}>{user}</div>}
    </>
  )
  return (
    <div className={styles.shell} data-admin-shell>
      <div className={styles.rail}>{!open && menu}</div>
      <div className={styles.main}>
        <header className={styles.head} data-empty={header ? undefined : true}>
          <Button
            variant="ghost"
            size="sm"
            className={styles.menuButton}
            aria-label={menuLabel}
            aria-haspopup="dialog"
            onClick={() => setOpen(true)}
          >
            <Icon name="menu" />
          </Button>
          {header}
        </header>
        <main className={styles.content}>{children}</main>
      </div>
      <Drawer side="left" title={navLabel} open={open} onClose={close} closeLabel={closeLabel}>
        <div className={styles.drawerMenu}>{open && menu}</div>
      </Drawer>
    </div>
  )
}
