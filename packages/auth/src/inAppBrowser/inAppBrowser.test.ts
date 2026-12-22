import { describe, expect, it, vi } from 'vitest'
import { externalOpenTarget, openInExternalBrowser } from './inAppBrowser'
import vectors from './inAppBrowser.vectors.json'

const options = { appUaMark: 'MyApp' }

describe('인앱 브라우저 바깥 열기', () => {
  it('기준 표의 모든 UA 가 같은 결과를 낸다', () => {
    for (const c of vectors.cases) {
      const got = externalOpenTarget(c.ua, c.href ?? vectors.href, options)
      const want = c.banner ? { banner: true } : c.to ? { to: c.to } : null
      expect(got, c.name).toEqual(want)
    }
  })

  it('넘기기는 탭당 한 번이고 다른 문서 안 프레임 · 홈 화면 앱은 건드리지 않는다', () => {
    const make = (framed: boolean, standalone = false) => {
      const replace = vi.fn()
      const store = new Map<string, string>()
      const win = {
        navigator: { userAgent: vectors.cases[0]!.ua, standalone },
        matchMedia: () => ({ matches: false }),
        location: { href: vectors.href, replace },
        sessionStorage: {
          getItem: (k: string) => store.get(k) ?? null,
          setItem: (k: string, v: string) => void store.set(k, v),
        },
      } as unknown as Window
      Object.assign(win, { self: win, top: framed ? {} : win })
      return { win, replace }
    }
    const first = make(false)
    expect(openInExternalBrowser(first.win, options)).toBe('redirected')
    expect(openInExternalBrowser(first.win, options)).toBeNull()
    expect(first.replace).toHaveBeenCalledTimes(1)
    expect(openInExternalBrowser(make(true).win, options)).toBeNull()
    expect(openInExternalBrowser(make(false, true).win, options)).toBeNull()
  })
})
