import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { ChoiceGroup } from '../ChoiceGroup/ChoiceGroup'
import { FilterChip } from '../FilterChip/FilterChip'
import { NumberStepper } from './NumberStepper'
import { stepNumber } from './stepNumber'

describe('NumberStepper', () => {
  it('stepNumber 는 범위 안으로 가둔다', () => {
    expect(stepNumber(2, 1, 0, 20)).toBe(3)
    expect(stepNumber(0, -1, 0, 20)).toBe(0)
    expect(stepNumber(20, 1, 0, 20)).toBe(20)
  })

  it('양 끝에서는 해당 버튼이 꺼지고, 값은 단위와 함께 읽힌다', () => {
    const html = renderToStaticMarkup(
      <NumberStepper label="Seats" value={0} min={0} max={20} unit="ea" onChange={() => {}} />,
    )
    expect(html).toContain('0ea')
    expect(html).toMatch(
      /<button[^>]*disabled=""[^>]*aria-label="Decrease Seats"|<button[^>]*aria-label="Decrease Seats"[^>]*disabled=""/,
    )
    expect(html).not.toMatch(/<button[^>]*aria-label="Increase Seats"[^>]*disabled=""/)
  })
})

describe('FilterChip', () => {
  it('눌림 상태는 aria-pressed, 개수가 있으면 같이 보인다', () => {
    const on = renderToStaticMarkup(
      <FilterChip pressed count={3} onClick={() => {}}>
        Open
      </FilterChip>,
    )
    expect(on).toContain('aria-pressed="true"')
    expect(on).toContain('>3<')
    const off = renderToStaticMarkup(
      <FilterChip pressed={false} onClick={() => {}}>
        All
      </FilterChip>,
    )
    expect(off).toContain('aria-pressed="false"')
  })
})

describe('ChoiceGroup segmented', () => {
  it('알약 모양은 ✓ 없이 고른 칸만 채운 단추다', () => {
    const html = renderToStaticMarkup(
      <ChoiceGroup
        variant="segmented"
        aria-label="Kind"
        value="b"
        onChange={() => {}}
        options={[
          { value: 'a', label: 'A' },
          { value: 'b', label: 'B' },
        ]}
      />,
    )
    expect(html).not.toContain('✓')
    expect(html.match(/aria-checked="true"/g)).toHaveLength(1)
    expect(html).toContain('data-variant="primary"')
    expect(html).toContain('data-variant="ghost"')
  })
})
