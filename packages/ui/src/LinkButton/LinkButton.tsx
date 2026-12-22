import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import type { ButtonProps } from '../Button/Button'
import styles from '../Button/Button.module.css'

export type LinkButtonProps = {
  /** react-router 의 목적지 */
  to: string
  /** `Button` 의 것 + `inverse`(어두운 면 위) */
  variant?: NonNullable<ButtonProps['variant']> | 'inverse'
  size?: 'md' | 'sm'
  children: ReactNode
  /** 보이는 글자보다 자세한 링크 이름이 필요할 때 */
  'aria-label'?: string
}

/** 버튼 모양의 **링크**(`<a>`) — 어딘가로 가는 행동은 버튼이 아니라 링크다. 모양은 `Button` 의 CSS 를 그대로 쓴다 */
export function LinkButton({
  to,
  variant = 'primary',
  size = 'md',
  children,
  'aria-label': ariaLabel,
}: LinkButtonProps) {
  return (
    <Link
      to={to}
      className={styles.button}
      data-variant={variant}
      data-size={size}
      aria-label={ariaLabel}
    >
      {children}
    </Link>
  )
}
