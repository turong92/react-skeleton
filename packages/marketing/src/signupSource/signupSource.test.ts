import { describe, expect, it } from 'vitest'
import { createConsentStore } from '../consent/consentStore'
import {
  createSignupSourceCapture,
  SIGNUP_SOURCE_COOKIE,
  type SignupSourceDocument,
} from './createSignupSourceCapture'

/** 쿠키 상자 흉내 - 읽으면 `이름=값; …`, 쓰면 속성까지 원문을 남기고 `Max-Age=0` 이면 지운다 */
function fakeDocument(href: string, referrer = '', cookies: Record<string, string> = {}) {
  const jar = new Map(Object.entries(cookies))
  const writes: string[] = []
  const doc: SignupSourceDocument = {
    referrer,
    location: { href },
    get cookie() {
      return [...jar].map(([k, v]) => `${k}=${v}`).join('; ')
    },
    set cookie(raw: string) {
      writes.push(raw)
      const [pair] = raw.split(';')
      const at = pair!.indexOf('=')
      const name = pair!.slice(0, at)
      if (/max-age=0(;|$)/i.test(raw)) jar.delete(name)
      else jar.set(name, pair!.slice(at + 1))
    },
  }
  return { doc, jar, writes }
}
const memory = () => {
  const data = new Map<string, string>()
  return {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    removeItem: (k: string) => void data.delete(k),
  }
}
const consentStore = () =>
  createConsentStore({ categories: ['necessary', 'analytics'], version: '1', storage: memory() })

describe('createSignupSourceCapture: what goes in', () => {
  it('keeps only the utm source · medium · campaign of the address, never click ids', () => {
    const page = fakeDocument(
      'https://app.example.test/pricing?utm_source=Search&utm_medium=cpc&utm_campaign=spring sale&gclid=abc&fbclid=x&utm_term=t',
    )
    createSignupSourceCapture({ document: page.doc }).start()
    expect(page.jar.get(SIGNUP_SOURCE_COOKIE)).toBe(
      'v=1&utm_source=Search&utm_medium=cpc&utm_campaign=spring%20sale',
    )
  })

  it('keeps only the host of an outside referrer and ignores the own site', () => {
    const outside = fakeDocument('https://app.example.test/', 'https://news.other.test/a/b?q=1')
    createSignupSourceCapture({ document: outside.doc }).start()
    expect(outside.jar.get(SIGNUP_SOURCE_COOKIE)).toBe('v=1&ref=news.other.test')

    const own = fakeDocument('https://app.example.test/b', 'https://app.example.test/a')
    createSignupSourceCapture({ document: own.doc }).start()
    expect(own.jar.get(SIGNUP_SOURCE_COOKIE)).toBe('v=1')
  })

  it('treats www. and the bare domain as the same own site', () => {
    const fromWww = fakeDocument('https://example.test/signup', 'https://www.example.test/')
    createSignupSourceCapture({ document: fromWww.doc }).start()
    expect(fromWww.jar.get(SIGNUP_SOURCE_COOKIE)).toBe('v=1')

    const toWww = fakeDocument('https://www.example.test/signup', 'https://example.test/')
    createSignupSourceCapture({ document: toWww.doc }).start()
    expect(toWww.jar.get(SIGNUP_SOURCE_COOKIE)).toBe('v=1')
  })

  it('leaves out a value longer than the 100 characters the server keeps', () => {
    const page = fakeDocument(
      `https://app.example.test/?utm_source=news&utm_campaign=${'a'.repeat(101)}`,
    )
    createSignupSourceCapture({ document: page.doc }).start()
    expect(page.jar.get(SIGNUP_SOURCE_COOKIE)).toBe('v=1&utm_source=news')
  })

  it('writes the cookie with Path=/ · SameSite=Lax · Secure · 30 days', () => {
    const page = fakeDocument('https://app.example.test/?utm_source=x')
    createSignupSourceCapture({ document: page.doc }).start()
    expect(page.writes).toEqual([
      'sk_signup_source=v=1&utm_source=x; Path=/; SameSite=Lax; Secure; Max-Age=2592000',
    ])
  })

  it('keeps the first touch - an existing cookie is not overwritten', () => {
    const page = fakeDocument('https://app.example.test/?utm_source=second', '', {
      [SIGNUP_SOURCE_COOKIE]: 'v=1&utm_source=first',
    })
    createSignupSourceCapture({ document: page.doc }).start()
    expect(page.writes).toEqual([])
    expect(page.jar.get(SIGNUP_SOURCE_COOKIE)).toBe('v=1&utm_source=first')
  })

  it('stays within 512 characters by leaving out what does not fit', () => {
    // 값마다 100자 안이지만 인코딩하면 270자 - 둘째 값은 512 자에 안 들어간다
    const long = '가'.repeat(30)
    const page = fakeDocument(
      `https://app.example.test/?utm_source=${long}&utm_medium=${long}&utm_campaign=c`,
    )
    createSignupSourceCapture({ document: page.doc }).start()
    const value = page.jar.get(SIGNUP_SOURCE_COOKIE)!
    expect(value.length).toBeLessThanOrEqual(512)
    expect(value).toBe(`v=1&utm_source=${encodeURIComponent(long)}&utm_campaign=c`)
  })
})

describe('createSignupSourceCapture: consent', () => {
  it('without a consent store writes at once (the default)', () => {
    const page = fakeDocument('https://app.example.test/?utm_source=x')
    createSignupSourceCapture({ document: page.doc }).start()
    expect(page.jar.has(SIGNUP_SOURCE_COOKIE)).toBe(true)
  })

  it('with a consent store holds the value in memory, writes on analytics consent and removes on withdrawal', () => {
    const page = fakeDocument('https://app.example.test/?utm_source=x')
    const consent = consentStore()
    createSignupSourceCapture({ document: page.doc, consent }).start()
    expect(page.writes).toEqual([])

    consent.acceptAll()
    expect(page.jar.get(SIGNUP_SOURCE_COOKIE)).toBe('v=1&utm_source=x')

    consent.rejectAll()
    expect(page.jar.has(SIGNUP_SOURCE_COOKIE)).toBe(false)
    expect(page.writes.at(-1)).toBe('sk_signup_source=; Path=/; SameSite=Lax; Secure; Max-Age=0')
  })

  it('stops following consent once the returned function is called', () => {
    const page = fakeDocument('https://app.example.test/?utm_source=x')
    const consent = consentStore()
    const stop = createSignupSourceCapture({ document: page.doc, consent }).start()
    stop()
    consent.acceptAll()
    expect(page.writes).toEqual([])
  })
})

describe('createSignupSourceCapture: server render', () => {
  it('does nothing without a document (creating and starting touch no browser globals)', () => {
    expect(typeof document).toBe('undefined')
    const stop = createSignupSourceCapture().start()
    expect(() => stop()).not.toThrow()
  })
})
