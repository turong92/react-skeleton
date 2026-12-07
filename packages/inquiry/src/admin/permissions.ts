/** 백엔드 `inquiry` 가 선언한 운영 권한 */
export const INQUIRY_PERMISSIONS = {
  read: 'inquiry.read',
  handle: 'inquiry.handle',
  /** 가린 이메일의 원문을 여는 것(서버가 열람을 기록한다) */
  reveal: 'inquiry.reveal',
} as const

/** 부품이 받는 권한 질문 - 주지 않으면 모두 true. 서버가 다시 판정하니 화면은 단추를 숨길 뿐이다 */
export type CanFn = (key: string) => boolean
export const allowAll: CanFn = () => true
