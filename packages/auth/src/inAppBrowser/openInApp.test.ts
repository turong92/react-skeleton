import { describe, expect, it } from 'vitest'
import { openInAppHref } from './openInApp'

const ANDROID =
  'Mozilla/5.0 (Linux; Android 16; Pixel 9) AppleWebKit/537.36 Chrome/143.0 Mobile Safari/537.36'
const IPHONE =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X) AppleWebKit/605.1.15 Safari/604.1'
const store = 'https://play.google.com/store/apps/details?id=com.example.app'
const options = { androidPackage: 'com.example.app', fallbackUrl: store }

describe('앱에서 열기 주소', () => {
  it('안드로이드에서는 앱이 있으면 그 화면을, 없으면 스토어를 연다', () => {
    expect(openInAppHref(ANDROID, 'https://app.example.com/posts/7?tab=2#c3', options)).toBe(
      `intent://app.example.com/posts/7?tab=2#Intent;scheme=https;package=com.example.app;launchFlags=0x10000000;S.browser_fallback_url=${encodeURIComponent(store)};end`,
    )
  })

  it('이름 없는 웹뷰는 스토어로, 카톡 웹뷰는 앱으로', () => {
    const webView = ANDROID.replace('Pixel 9)', 'Pixel 9; wv)')
    const href = 'https://app.example.com/posts/7'
    expect(openInAppHref(webView, href, options)).toBe(store)
    expect(openInAppHref(`${webView} KAKAOTALK 25.1`, href, options)).toMatch(/^intent:/)
  })

  it('다른 기기 · https 가 아닌 주소 · 잘못된 패키지 이름은 스토어로', () => {
    expect(openInAppHref(IPHONE, 'https://app.example.com/posts/7', options)).toBe(store)
    expect(openInAppHref(ANDROID, 'http://localhost:5173/posts/7', options)).toBe(store)
    expect(
      openInAppHref(ANDROID, 'https://app.example.com/', { ...options, androidPackage: 'a.b;end' }),
    ).toBe(store)
  })
})
