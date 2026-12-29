import { isUnnamedWebView } from './inAppBrowser'

export type OpenInAppOptions = {
  /** 안드로이드 앱의 패키지 이름(applicationId) */
  androidPackage: string
  /** 앱이 없을 때 갈 곳 — 보통 스토어 주소 */
  fallbackUrl: string
}

/**
 * 「앱에서 열기」 단추의 주소 — 안드로이드에서는 앱이 있으면 `href` 를 앱에서, 없으면 `fallbackUrl` 을 연다(`intent:`).
 * 앱 안 브라우저(카톡 등)는 App Links 를 저절로 넘겨 주지 않아 단추가 필요하다. 다른 기기에서는 `fallbackUrl` 그대로.
 * 앱의 인텐트 필터가 `href` 의 호스트 · 경로를 받아야 한다. 안 받는 화면에서는 앱이 받는 주소(홈 등)를 넘긴다.
 * 이름 없는 웹뷰(우리 앱의 웹뷰 포함)는 `intent:` 가 오류 화면이 되어 `fallbackUrl` 을 준다. `href` 의 `#조각` 은 넘기지 못한다.
 */
export function openInAppHref(
  ua: string,
  href: string,
  { androidPackage, fallbackUrl }: OpenInAppOptions,
): string {
  if (!/Android/i.test(ua) || isUnnamedWebView(ua) || !/^https:/i.test(href)) return fallbackUrl
  if (!/^\w+(\.\w+)+$/.test(androidPackage)) return fallbackUrl
  const url = new URL(href)
  // launchFlags = FLAG_ACTIVITY_NEW_TASK — 켜져 있는 앱을 쓴다. 없으면 부른 앱 안에 앱 화면이 하나 더 뜰 수 있다
  return `intent://${url.host}${url.pathname}${url.search}#Intent;scheme=https;package=${androidPackage};launchFlags=0x10000000;S.browser_fallback_url=${encodeURIComponent(fallbackUrl)};end`
}
