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

  it('marks an external item: new tab, hidden arrow icon, spoken note', () => {
    const external: AdminNavGroup[] = [
      {
        key: 'g',
        items: [
          { key: 'docs', label: 'Docs', href: 'https://example.com', external: true },
          { key: 'home', label: 'Home', href: '/home' },
        ],
      },
    ]
    const html = renderToStaticMarkup(<AdminShell nav={external}>x</AdminShell>)
    const [docs, home] = html.match(/<a [\s\S]*?<\/a>/g) ?? []
    expect(docs).toContain('target="_blank"')
    expect(docs).toContain('rel="noopener noreferrer"')
    expect(docs).toMatch(/<svg[^>]*aria-hidden="true"[^>]*data-icon="external-link"/)
    expect(docs).toContain('(opens in a new tab)')
    expect(home).not.toContain('target=')
    expect(home).not.toContain('new tab')
    expect(
      renderToStaticMarkup(
        <AdminShell nav={external} externalLabel="(새 창)">
          x
        </AdminShell>,
      ),
    ).toContain('(새 창)')
  })

  it('gives a switcher function a way to close the phone menu', () => {
    const html = renderToStaticMarkup(
      <AdminShell nav={nav} switcher={({ close }) => <b>{typeof close}</b>}>
        x
      </AdminShell>,
    )
    expect(html).toContain('<b>function</b>')
  })
})
