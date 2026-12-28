import type { ConsentStore } from '../consent/consentStore'

/*
 * 가입 출처 받기 - 첫 방문 때 주소의 `utm_source` · `utm_medium` · `utm_campaign` 과 바깥 유입 사이트의 **호스트만** 1st-party 쿠키에 담아 둔다(첫 접촉, 이미 있으면 덮지 않는다).
 * 가입할 때 서버(kotlin `account` 의 가입 출처, `skeleton.account.signup-source.enabled`)가 이 쿠키를 읽어 계정에 붙인다 - 소셜 가입은 서버 콜백에서 계정이 생겨 localStorage 를 못 읽으니 쿠키다.
 * 기본은 동의 없이 쓴다(국내 기준 - 처리방침에 쿠키 사용 · 거부 방법을 적는다). `consent` 를 주면 「분석」 동의 뒤에만 쓰고, 그 전에는 이 페이지 메모리에만 두며, 동의를 끄면 지운다.
 * 부수 효과는 `start()` 를 부를 때만(import 만으로는 아무 일도 없다 - 서버 렌더 안전).
 */

export const SIGNUP_SOURCE_COOKIE = 'sk_signup_source'
const MAX_LENGTH = 512
const MAX_AGE = 60 * 60 * 24 * 30 // 30일 - 짧게 두어 덜 모은다
const ATTRIBUTES = 'Path=/; SameSite=Lax; Secure'
const UTM = ['utm_source', 'utm_medium', 'utm_campaign'] as const
/** 「분석 동의한 사람만」일 때 따르는 범주 - GA 와 같은 문 */
const CATEGORY = 'analytics'

/** 쓰는 문서의 부분(시험에서 가짜를 꽂는다) */
export type SignupSourceDocument = {
  cookie: string
  referrer: string
  location: { href: string }
}

export type SignupSourceCaptureOptions = {
  /** 주면 「분석 동의한 사람만」 - `analytics` 범주를 켠 뒤에만 쿠키를 쓴다. 없으면(기본) 동의 없이 바로 쓴다 */
  consent?: Pick<ConsentStore, 'has' | 'subscribe'>
  document?: SignupSourceDocument
}

export type SignupSourceCapture = {
  /** 앱이 시작할 때 한 번. 돌려주는 함수가 동의 구독을 푼다. 문서가 없으면(서버) 아무것도 하지 않는다 */
  start(): () => void
}

/** 서버가 값 하나에 남기는 최대 글자 수 - 넘는 값은 서버가 버리므로 미리 뺀다 */
const MAX_VALUE = 100

const hostOf = (href: string) => {
  try {
    return new URL(href).hostname
  } catch {
    return ''
  }
}
const withoutWww = (host: string) => host.replace(/^www\./, '')

/** 쿠키 값 - `v=1&utm_source=…&utm_medium=…&utm_campaign=…&ref=<호스트>`, 없는 키 · 100자 넘는 값 · 512자에 안 들어가는 키는 뺀다(거르기는 서버가 다시 한다) */
function sourceValue({ location, referrer }: SignupSourceDocument): string {
  const params = new URL(location.href).searchParams
  const ref = hostOf(referrer)
  // 자기 사이트 판정은 www. 를 떼고 - www 와 맨 도메인 사이 이동은 유입이 아니다
  const own = ref && withoutWww(ref) === withoutWww(hostOf(location.href))
  const pairs: [string, string | null][] = [
    ...UTM.map((key): [string, string | null] => [key, params.get(key)]),
    ['ref', ref && !own ? ref : null],
  ]
  let value = 'v=1'
  for (const [key, raw] of pairs) {
    if (!raw || raw.length > MAX_VALUE) continue
    const next = `${value}&${key}=${encodeURIComponent(raw)}`
    if (next.length <= MAX_LENGTH) value = next
  }
  return value
}

const hasCookie = (doc: SignupSourceDocument) =>
  doc.cookie.split(';').some((pair) => pair.trim().startsWith(`${SIGNUP_SOURCE_COOKIE}=`))

export function createSignupSourceCapture({
  consent,
  document: injected,
}: SignupSourceCaptureOptions = {}): SignupSourceCapture {
  return {
    start() {
      const doc = injected ?? (typeof document !== 'undefined' ? document : undefined)
      if (!doc) return () => {}
      const value = sourceValue(doc) // 첫 페이지의 값 - 동의 전에는 이 메모리에만
      const sync = () => {
        if (!consent || consent.has(CATEGORY)) {
          if (!hasCookie(doc))
            doc.cookie = `${SIGNUP_SOURCE_COOKIE}=${value}; ${ATTRIBUTES}; Max-Age=${MAX_AGE}`
        } else if (hasCookie(doc)) {
          doc.cookie = `${SIGNUP_SOURCE_COOKIE}=; ${ATTRIBUTES}; Max-Age=0`
        }
      }
      sync()
      return consent ? consent.subscribe(sync) : () => {}
    },
  }
}
