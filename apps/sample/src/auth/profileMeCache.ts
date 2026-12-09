import { accountKeyOf, createMeCache, type AccountMe, type MeCache } from '@skeleton/auth'
import { AUTH_NAMESPACE } from './authConfig'
import { authSession } from './session'

const isAccountMe = (value: unknown): value is AccountMe => {
  const me = value as Partial<AccountMe> | null
  return (
    !!me &&
    typeof me.id === 'string' &&
    Array.isArray(me.roles) &&
    Array.isArray(me.methods) &&
    typeof me.hasPassword === 'boolean'
  )
}

function browserSessionStorage(): Storage | undefined {
  try {
    return window.sessionStorage
  } catch {
    return undefined
  }
}

/**
 * 직전 `/account/me` 답 — 다음 방문 첫 칠에 먼저 그리는 값(이름 · 이메일 · 재인증 수단 판정)(`@skeleton/auth` 의 `createMeCache`: 계정 id 와 함께 저장, 다른 계정이면 읽지 않는다).
 * 로그아웃 · 401 · 계정 전환 때는 `queryClient.ts` 가 비운다
 */
export const myProfileCache = createMeCache<AccountMe>({
  storage: browserSessionStorage(),
  key: `${AUTH_NAMESPACE}.me`,
  isValid: isAccountMe,
})

/** 지금 로그인한 계정의 열쇠 — 캐시를 읽고 쓸 때 「누구의 답인가」 */
export const currentAccountKey = (): string | null => accountKeyOf(authSession.getState())

/**
 * `/account/me` 를 부르고 답을 캐시에 맞춘다 — 성공이면 **요청을 시작할 때의 계정으로** 저장하되 끝났을 때 계정이 그대로일 때만(로그아웃 뒤 늦게 온 답은 버린다),
 * 로그인 요구(null) · 오류면 지운다(직전 답을 믿지 않는다)
 */
export async function rememberMyProfile(
  cache: MeCache<AccountMe>,
  currentAccount: () => string | null,
  load: () => Promise<AccountMe | null>,
): Promise<AccountMe | null> {
  const asked = currentAccount()
  try {
    const me = await load()
    if (!me) cache.clear()
    else if (asked !== null && currentAccount() === asked) cache.write(asked, me)
    return me
  } catch (error) {
    cache.clear()
    throw error
  }
}
