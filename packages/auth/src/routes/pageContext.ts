import type { ReactNode } from 'react'
import type { AccountApi } from '../account/accountApi'
import type { LoginIdRules } from '../account/loginIdRules'
import type { AuthApi } from '../authApi'
import type { EmailRequiredController } from '../emailRequired'
import type { LoginIdRequiredController } from '../loginIdRequired'
import type { MfaEnrollmentRequiredController } from '../mfa/mfaEnrollmentRequired'
import type { AccountSettingsProps } from '../screens/AccountSettings'
import type { AuthLabels } from '../screens/labels'
import type { SignInMethodsConfig } from '../screens/methods'
import type { OnceRunner } from '../screens/runOnce'
import type { SignUpPendingStore } from '../signUpPending'
import type { SocialLoginFlow } from '../social'
import type { SocialLinkFlow } from '../socialLink'
import type { AuthStorageKeys } from '../storageKeys'
import type { DiscoveredState, DiscoveryNotes, DiscoveryOptions } from './discovery'

export type AuthPaths = {
  signIn: string
  signUp: string
  forgotPassword: string
  /** 아이디 찾기(로그인 아이디를 켠 서버에서만 살아 있다) */
  forgotLoginId: string
  resetPassword: string
  magicLink: string
  socialCallback: string
  socialLinkCallback: string
  account: string
  /** 삭제를 마친 직후의 안내(로그아웃 상태) */
  accountDeleted: string
  /** 로그인의 두 번째 단계(2단계 인증을 켠 계정) - 1단계가 맞은 네 길(비밀번호 · 링크 · 소셜 · 탈퇴 취소)이 모두 여기로 온다 */
  twoFactor: string
}

export type PageContext = {
  authApi: AuthApi
  accountApi: AccountApi
  labels?: Partial<AuthLabels>
  /** 인증번호 남은 시간을 세는 시계(서버 보정) */
  now?: () => number
  /** 날짜 표기(탈퇴 예정일 …) — 앱의 로케일 · 시간대 규칙. 없으면 브라우저 로케일 */
  formatDate?: (iso: string) => string
  paths: AuthPaths
  /** 로그인 뒤 기본 목적지 */
  afterSignIn: string
  methods?: SignInMethodsConfig
  socialFlow?: SocialLoginFlow
  socialLinkFlow?: SocialLinkFlow
  /** 발견에 `loginId` 키가 있을 때만 - 가입이 아이디를 받는다 */
  loginId?: LoginIdRules
  /** 백엔드에 로그인 방법을 묻는 앱의 설정(없으면 `methods` 가 정한다) */
  discovery?: DiscoveryOptions
  /** 새 비밀번호를 한 번 더 입력받는가(가입 · 재설정 · 변경 · 첫 설정) — 기본 true */
  confirmPassword?: boolean
  /** 이메일을 필수로 켠 앱의 컨트롤러 — 계정 설정에서 첫 이메일이 확인되면 막을 걷는다(`registered()`) */
  emailRequired?: EmailRequiredController
  /** 아이디 막의 컨트롤러 - 설정에서 아이디를 정하면 막을 걷는다 */
  loginIdRequired?: LoginIdRequiredController
  mfaEnrollmentRequired?: MfaEnrollmentRequiredController
  /** 진행 중인 가입 시도(코드 입력 단계가 새로고침을 견딘다) */
  signUpPending?: SignUpPendingStore
  /** 저장 키 · 락 · 채널 이름(앱 이름공간) */
  keys: AuthStorageKeys
  /** 이 라우트 한 벌의 기억(경고를 한 번만 하기 등) */
  notes: DiscoveryNotes
  /** 일회용 값(링크 토큰 · 인가 코드)을 화면이 다시 마운트돼도 한 번만 보내는 실행기 — 이 라우트 한 벌이 쥔다(모듈 전역이 아니다) */
  once: OnceRunner
  /** 발견의 현재 상태 — 화면이 로딩 · 실패를 그린다(렌더 때 채워진다) */
  discovered?: DiscoveredState
}

export type SettingsExtras = Partial<
  Pick<
    AccountSettingsProps,
    | 'sections'
    | 'graceDays'
    | 'selfRestore'
    | 'supportHref'
    | 'formatDate'
    | 'timeZones'
    | 'onProfileChanged'
    | 'showDisplayName'
    | 'contactEmail'
    | 'preferenceRows'
    | 'deleteNotice'
    | 'twoFactor'
    | 'profilePicture'
  >
> & {
  locales: AccountSettingsProps['locales']
  /** 설정 화면 아래에 이어 붙일 것(예: `@skeleton/legal` 의 `<ConsentSettings />`) */
  after?: ReactNode
}
