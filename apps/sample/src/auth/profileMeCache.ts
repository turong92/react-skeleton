import { createMeCache, type AccountMe, type MeCache } from '@skeleton/auth'
import { AUTH_NAMESPACE } from './authConfig'

const isAccountMe = (value: unknown): value is AccountMe => {
  const me = value as Partial<AccountMe> | null
  return !!me && typeof me.id === 'string' && Array.isArray(me.roles)
}

function browserSessionStorage(): Storage | undefined {
  try {
    return window.sessionStorage
  } catch {
    return undefined
  }
}

/** 직전 `/account/me` 답 — 다음 방문 첫 칠에 내 이름을 바로 그리는 데만 쓴다. 로그아웃 · 401 · 계정 전환 때는 `queryClient.ts` 가 비운다 */
export const myProfileCache = createMeCache<AccountMe>({
  storage: browserSessionStorage(),
  key: `${AUTH_NAMESPACE}.me`,
  isValid: isAccountMe,
})

/** `/account/me` 를 부르고 답을 캐시에 맞춘다 — 성공이면 저장, 로그인 요구(null) · 오류면 지운다(직전 답을 믿지 않는다) */
export async function rememberMyProfile(
  cache: MeCache<AccountMe>,
  load: () => Promise<AccountMe | null>,
): Promise<AccountMe | null> {
  try {
    const me = await load()
    if (me) cache.write(me)
    else cache.clear()
    return me
  } catch (error) {
    cache.clear()
    throw error
  }
}
