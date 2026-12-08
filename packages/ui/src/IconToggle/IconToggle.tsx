import type { InputHTMLAttributes, ReactNode } from 'react'
import styles from './IconToggle.module.css'

export type IconToggleProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  'type' | 'children' | 'size' | 'checked' | 'defaultChecked'
> & {
  /** 스크린 리더가 읽는 이름 — 글자 라벨이 없는 조작이라 꼭 필요하다 */
  label: string
  /** 노브 그림이 상태를 따라 바뀌므로 값은 항상 밖에서 쥔다 */
  checked: boolean
  /** 켜졌을 때 노브에 그리는 그림 */
  onIcon: ReactNode
  /** 꺼졌을 때 노브에 그리는 그림 */
  offIcon: ReactNode
  size?: 'sm' | 'md'
  /** `duo` 는 켜짐·꺼짐이 둘 다 값인 쌍(낮/밤) — 켜짐은 호박색, 꺼짐은 짙은색 트랙. 기본은 켜졌을 때만 채운다 */
  tone?: 'default' | 'duo'
}

/** 노브에 상태 그림이 얹힌 슬라이드 스위치 — `role="switch"` 를 단 네이티브 체크박스라 Space · 포커스가 그대로 동작한다 */
export function IconToggle({
  label,
  checked,
  onIcon,
  offIcon,
  size = 'md',
  tone = 'default',
  className,
  ...rest
}: IconToggleProps) {
  return (
    <label
      className={[styles.root, className].filter(Boolean).join(' ')}
      data-size={size}
      data-tone={tone}
    >
      <input
        {...rest}
        type="checkbox"
        role="switch"
        aria-label={label}
        checked={checked}
        className={styles.input}
      />
      <span className={styles.track} aria-hidden="true">
        <span className={styles.knob}>{checked ? onIcon : offIcon}</span>
      </span>
    </label>
  )
}
