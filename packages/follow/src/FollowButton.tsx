import { Button, Icon, mergeLabels } from '@skeleton/ui'
import styles from './follow.module.css'
import { defaultFollowButtonLabels, type FollowButtonLabels } from './labels'
import type { Follow } from './useFollow'

export type FollowButtonProps = {
  /** `useFollow` 의 답 */
  follow: Follow
  /** 로그인하지 않은 사람이 눌렀을 때(로그인 화면으로 보내기 등) */
  onSignInRequired: () => void
  labels?: Partial<FollowButtonLabels>
}

/** 팔로우 · 취소 — 누르면 바로 바뀌고, 실패하면 돌아가며 이유를 아래에 보인다. 보내는 중에도 다시 누를 수 있다 */
export function FollowButton({ follow, onSignInRequired, labels }: FollowButtonProps) {
  const text = mergeLabels(defaultFollowButtonLabels, labels)
  const { following, error } = follow
  return (
    <div className={styles.root} aria-busy={follow.pending}>
      <Button
        variant={following ? 'secondary' : 'primary'}
        icon={following ? <Icon name="check" /> : undefined}
        aria-pressed={following}
        onClick={follow.signedIn ? follow.toggle : onSignInRequired}
      >
        {following ? text.following : text.follow}
      </Button>
      {error?.at === 'follow' && (
        <p role="alert" className={styles.error}>
          {error.reason === 'notFollowing' ? text.failed : text[error.reason]}
        </p>
      )}
    </div>
  )
}
