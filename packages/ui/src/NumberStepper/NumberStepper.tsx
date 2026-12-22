import { Button } from '../Button/Button'
import styles from './NumberStepper.module.css'
import { stepNumber } from './stepNumber'

export type NumberStepperProps = {
  /** 묶음의 이름(예: `Seats`) */
  label: string
  value: number
  min: number
  max: number
  /** 값 뒤에 붙는 단위 */
  unit?: string
  onChange: (value: number) => void
  /** − 단추의 이름(기본 `Decrease <label>`) */
  decreaseLabel?: string
  /** + 단추의 이름(기본 `Increase <label>`) */
  increaseLabel?: string
}


/** − 값 + 로 숫자 하나를 조금씩 바꾼다. 단계 표시는 다른 부품(`Stepper`) */
export function NumberStepper({
  label,
  value,
  min,
  max,
  unit = '',
  onChange,
  decreaseLabel = `Decrease ${label}`,
  increaseLabel = `Increase ${label}`,
}: NumberStepperProps) {
  return (
    <div className={styles.stepper} role="group" aria-label={label}>
      <Button
        variant="secondary"
        size="sm"
        aria-label={decreaseLabel}
        disabled={value <= min}
        onClick={() => onChange(stepNumber(value, -1, min, max))}
      >
        −
      </Button>
      <output className={styles.value}>
        {value}
        {unit}
      </output>
      <Button
        variant="secondary"
        size="sm"
        aria-label={increaseLabel}
        disabled={value >= max}
        onClick={() => onChange(stepNumber(value, 1, min, max))}
      >
        +
      </Button>
    </div>
  )
}
