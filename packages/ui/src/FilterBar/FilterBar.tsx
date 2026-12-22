import type { ReactNode } from 'react'
import { Field } from '../Field/Field'
import { Icon } from '../Icon/Icon'
import { Input } from '../Input/Input'
import styles from './FilterBar.module.css'

export type FilterBarProps = {
  /** 이 검색 · 필터 줄의 이름 */
  label: string
  search?: {
    label: string
    value: string
    onChange: (value: string) => void
    placeholder?: string
    /** Enter 로 보낼 때 */
    onSubmit?: () => void
    /** 칸 아래에 보이는 도움말(`aria-describedby` 로 이어진다) */
    hint?: string
    autoComplete?: string
    spellCheck?: boolean
  }
  /** 필터(`Field labelHidden` + `Select` 등) */
  children?: ReactNode
  /** 오른쪽 결과 수(예: `12 results`) — 바뀌면 낭독된다 */
  count?: ReactNode
}

/** 목록 위 한 줄: 검색 한 칸 + 필터 + 결과 수. 칸 높이는 모두 같다 */
export function FilterBar({ label, search, children, count }: FilterBarProps) {
  return (
    <form
      // 검색칸이 없으면 검색 landmark 가 아니라 이름 있는 form 이다
      role={search ? 'search' : undefined}
      aria-label={label}
      className={styles.bar}
      onSubmit={(event) => {
        event.preventDefault()
        search?.onSubmit?.()
      }}
    >
      <div className={styles.controls}>
        {search && (
          <div className={styles.search}>
            <Field label={search.label} labelHidden hint={search.hint}>
              {(control) => (
                <div className={styles.box}>
                  <Input
                    {...control}
                    type="search"
                    className={styles.input}
                    value={search.value}
                    placeholder={search.placeholder}
                    autoComplete={search.autoComplete}
                    spellCheck={search.spellCheck}
                    onChange={(event) => search.onChange(event.target.value)}
                  />
                  <span className={styles.icon}>
                    <Icon name="search" />
                  </span>
                </div>
              )}
            </Field>
          </div>
        )}
        {children}
      </div>
      {count !== undefined && (
        <p role="status" className={styles.count}>
          {count}
        </p>
      )}
    </form>
  )
}
