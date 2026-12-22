import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { AdminShell, type AdminNavGroup } from './AdminShell'

const nav: AdminNavGroup[] = [
  {
    key: 'people',
    label: 'People',
    items: [
      { key: 'accounts', label: 'Accounts', href: '/accounts', icon: 'users', active: true },
      { key: 'queue', label: 'Queue', href: '/queue', badge: 3, badgeLabel: '3 waiting' },
    ],
  },
]

describe('AdminShell', () => {
  it('draws the menu from data once, marking the current item', () => {
    const html = renderToStaticMarkup(
      <AdminShell nav={nav} switcher={<b>switcher</b>} user={<i>user</i>} header={<u>head</u>}>
        <p>body</p>
      </AdminShell>,
    )
    expect(html.match(/<nav /g)).toHaveLength(1) // 닫힌 서랍은 메뉴를 한 벌 더 그리지 않는다
    expect(html).toMatch(/<a [^>]*href="\/accounts"[^>]*aria-current="page"/)
    expect(html).not.toMatch(/<a [^>]*href="\/queue"[^>]*aria-current/)
    for (const part of ['People', 'switcher', 'user', 'head', 'body', '3 waiting'])
      expect(html).toContain(part)
    expect(html).toContain('aria-label="Menu"')
  })

  it('lets the app draw links with its router', () => {
    const html = renderToStaticMarkup(
      <AdminShell
        nav={nav}
        renderLink={({ href, onClick, ...rest }) => (
          <a {...rest} data-to={href} onClick={onClick} />
        )}
      >
        x
      </AdminShell>,
    )
    expect(html).toContain('data-to="/accounts"')
    expect(html).not.toContain('href="/accounts"')
  })
})
