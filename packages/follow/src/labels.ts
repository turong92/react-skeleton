export type FollowButtonLabels = {
  follow: string
  following: string
  /** 409 `FOLLOW.LIMIT_REACHED` */
  limit: string
  /** 404 — 없어졌거나 이 사람에게 안 보이는 대상 */
  notFound: string
  /** 429 */
  rateLimited: string
  failed: string
}

export type FollowAlertLabels = {
  alert: string
  /** 409 `FOLLOW.NOT_FOLLOWING` — 다른 곳에서 취소했다 */
  notFollowing: string
  /** 404 — 없어졌거나 이 사람에게 안 보이는 대상 */
  notFound: string
  /** 429 */
  rateLimited: string
  failed: string
}

export const defaultFollowButtonLabels: FollowButtonLabels = {
  follow: 'Follow',
  following: 'Following',
  limit: 'You have reached the follow limit. Unfollow something first.',
  notFound: 'This is no longer available.',
  rateLimited: 'Too many changes at once. Wait a moment before the next one.',
  failed: 'That did not go through. Try again.',
}

export const defaultFollowAlertLabels: FollowAlertLabels = {
  alert: 'Notify me',
  notFollowing: 'You are not following this any more, so alerts are off.',
  notFound: 'This is no longer available.',
  rateLimited: 'Too many changes at once. Wait a moment before the next one.',
  failed: 'The alert was not changed. Try again.',
}

export const koFollowButtonLabels: FollowButtonLabels = {
  follow: '팔로우',
  following: '팔로우 중',
  limit: '더 팔로우할 수 없어요. 다른 팔로우를 먼저 취소해 주세요.',
  notFound: '없어졌거나 지금은 볼 수 없어요.',
  rateLimited: '너무 자주 눌렀어요. 잠시 뒤에 해 주세요.',
  failed: '바꾸지 못했어요. 다시 눌러 주세요.',
}

export const koFollowAlertLabels: FollowAlertLabels = {
  alert: '알림 받기',
  notFollowing: '지금은 팔로우하고 있지 않아서 알림이 꺼졌어요.',
  notFound: '없어졌거나 지금은 볼 수 없어요.',
  rateLimited: '너무 자주 눌렀어요. 잠시 뒤에 해 주세요.',
  failed: '알림을 바꾸지 못했어요. 다시 눌러 주세요.',
}
