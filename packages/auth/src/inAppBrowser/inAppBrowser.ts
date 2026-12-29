/**
 * 인앱 브라우저(카톡 · 라인 · 인스타 · 페북 …) 안에서 열렸으면 바깥 브라우저로 넘긴다 — 로그인(소셜 · 패스키)이 인앱에서 막히거나 이어지지 않는다.
 * 기준 표는 `inAppBrowser.vectors.json`. 크롤러 · 미리보기 봇은 절대 걸리지 않는다(UA 에 봇 표시가 있으면 먼저 뺀다).
 */
export type ExternalOpen = { to: string } | { banner: true } | null

export type InAppBrowserOptions = {
  /** 우리 스토어 앱 웹뷰가 UA 에 붙이는 표시 — 있으면 아무것도 하지 않는다 */
  appUaMark?: string
}

const BOT =
  /bot|crawl|spider|slurp|facebookexternalhit|facebot|kakaotalk-scrap|line-poker|linepreview|whatsapp|telegram|discord|slack|embedly|pinterest|preview|headless|lighthouse|yeti|daumoa|ia_archiver/i
// 이름 있는 앱만 intent 로 넘긴다. 이름 없는 웹뷰(`; wv)`)는 앱 안 웹뷰(Capacitor 등)일 수 있어 intent 가 ERR_UNKNOWN_URL_SCHEME 으로 죽는다 — 안내 띠만
const ANDROID_APP =
  /FBAN|FBAV|FB_IAB|Instagram|NAVER\(inapp|DaumApps|Snapchat|Twitter|musical_ly|TikTok|BytedanceWebview|BAND\//i

/** 이름 없는 안드로이드 웹뷰 — `intent:` 를 못 여는 곳 */
export const isUnnamedWebView = (ua: string) =>
  /; wv\)/.test(ua) && !ANDROID_APP.test(ua) && !/KAKAOTALK|\bLine\//i.test(ua)
const IOS_APP = /Instagram|FBAN|FBAV|NAVER\(inapp|DaumApps|Snapchat|Twitter|TikTok|musical_ly/i

export function externalOpenTarget(
  ua: string,
  href: string,
  { appUaMark }: InAppBrowserOptions = {},
): ExternalOpen {
  if (BOT.test(ua) || !/^https:/i.test(href)) return null
  if (appUaMark && ua.includes(appUaMark)) return null
  if (/KAKAOTALK/i.test(ua))
    return { to: `kakaotalk://web/openExternal?url=${encodeURIComponent(href)}` }
  if (/\bLine\//i.test(ua)) {
    if (/[?&]openExternalBrowser=/.test(href)) return null
    const hash = href.indexOf('#')
    const base = hash < 0 ? href : href.slice(0, hash)
    return {
      to: `${base}${base.includes('?') ? '&' : '?'}openExternalBrowser=1${hash < 0 ? '' : href.slice(hash)}`,
    }
  }
  if (/Android/i.test(ua)) {
    if (!ANDROID_APP.test(ua)) return /; wv\)/.test(ua) ? { banner: true } : null
    const url = new URL(href)
    return {
      to: `intent://${url.host}${url.pathname}${url.search}#Intent;scheme=https;S.browser_fallback_url=${encodeURIComponent(href)};end`,
    }
  }
  if (
    /iPhone|iPad|iPod/i.test(ua) &&
    (IOS_APP.test(ua) || (/AppleWebKit/.test(ua) && !/Safari\//.test(ua)))
  ) {
    return { banner: true }
  }
  return null
}

const MARK = 'external-open'

/**
 * 들어오는 순간 한 번 — 넘길 곳이 있으면 `location.replace` 하고 'redirected'(그린 것은 쓸모없다), 안내 띠가 필요하면 'banner'.
 * 넘기기는 탭당 한 번(sessionStorage 표시 — 못 넘겨서 되돌아와도 되풀이하지 않는다). 다른 문서 안의 프레임(미리보기)은 건드리지 않는다.
 */
export function openInExternalBrowser(
  win: Window,
  options: InAppBrowserOptions = {},
): 'redirected' | 'banner' | null {
  try {
    if (win.top !== win.self) return null
    // 홈 화면에 추가한 웹 앱 — 바깥 브라우저로 갈 곳이 없고 iOS 는 Safari/ 가 UA 에 없어 웹뷰로 오판한다
    if (
      (win.navigator as { standalone?: boolean }).standalone ||
      win.matchMedia?.('(display-mode: standalone)').matches
    )
      return null
    const found = externalOpenTarget(win.navigator.userAgent, win.location.href, options)
    if (!found) return null
    if ('banner' in found) return 'banner'
    if (win.sessionStorage.getItem(MARK)) return null
    win.sessionStorage.setItem(MARK, '1')
    win.location.replace(found.to)
    return 'redirected'
  } catch {
    return null
  }
}
