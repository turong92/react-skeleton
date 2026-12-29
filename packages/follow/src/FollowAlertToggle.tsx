import { mergeLabels, Switch } from '@skeleton/ui'
import { useEffect, useRef } from 'react'
import styles from './follow.module.css'
import { defaultFollowAlertLabels, type FollowAlertLabels } from './labels'
import type { Follow } from './useFollow'

export type FollowAlertToggleProps = {
  /** `FollowButton` 에 준 것과 같은 `useFollow` 의 답 */
  follow: Follow
  labels?: Partial<FollowAlertLabels>
}

/** 이 대상의 알림 켜고 끄기. 팔로우가 확인되기 전에는 그리지 않는다 */
export function FollowAlertToggle({ follow, labels }: FollowAlertToggleProps) {
  const text = mergeLabels(defaultFollowAlertLabels, labels)
  const { canAlert, error } = follow
  const failed = error?.at === 'alert'
  // 초점이 있던 스위치가 사라지면 이유 문장으로 옮긴다 — 문서 맨 앞으로 튀지 않게
  const switchFocused = useRef(false)
  const message = useRef<HTMLParagraphElement>(null)
  useEffect(() => {
    if (canAlert || !switchFocused.current) return
    switchFocused.current = false
    message.current?.focus()
  }, [canAlert])

  if (!canAlert && !failed) return null
  return (
    <div className={styles.root}>
      {canAlert && (
        <Switch
          label={text.alert}
          checked={follow.alert}
          onChange={(event) => follow.setAlert(event.currentTarget.checked)}
          onFocus={() => (switchFocused.current = true)}
          onBlur={() => (switchFocused.current = false)}
        />
      )}
      {failed && (
        <p ref={message} role="alert" tabIndex={-1} className={styles.error}>
          {error.reason === 'limit' ? text.failed : text[error.reason]}
        </p>
      )}
    </div>
  )
}
