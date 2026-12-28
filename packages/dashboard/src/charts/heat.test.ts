import { describe, expect, it } from 'vitest'
import { HEAT_LEVELS, heatAverages, heatLevel, seenWeekdays, weekdayNames } from './heat'

const grid = (fill: number) => Array.from({ length: 7 }, () => Array<number>(24).fill(fill))

describe('heatAverages', () => {
  it('averages a cell as totals ÷ hours, and a cell with no hours is empty (null), not 0', () => {
    const totals = grid(0)
    const hours = grid(1)
    totals[1][21] = 13
    hours[1][21] = 4
    hours[6][2] = 0 // 여름시간 시작에 빠진 시
    const averages = heatAverages(totals, hours)
    expect(averages[1][21]).toBe(3.25)
    expect(averages[0][0]).toBe(0)
    expect(averages[6][2]).toBeNull()
  })
})

describe('heatLevel', () => {
  it('splits (0, max] into five steps; 0 is step 0 and an empty cell has no step', () => {
    expect(HEAT_LEVELS).toBe(5)
    expect(heatLevel(null, 10)).toBeNull()
    expect(heatLevel(0, 10)).toBe(0)
    expect(heatLevel(0.01, 10)).toBe(1)
    expect(heatLevel(2, 10)).toBe(1)
    expect(heatLevel(2.01, 10)).toBe(2)
    expect(heatLevel(8, 10)).toBe(4)
    expect(heatLevel(8.01, 10)).toBe(5)
    expect(heatLevel(10, 10)).toBe(5)
    // 모두 0 이면 나눌 것이 없다
    expect(heatLevel(0, 0)).toBe(0)
  })
})

describe('seenWeekdays', () => {
  it('counts the weekdays the period really had (any hour in the row)', () => {
    const hours = grid(0)
    hours[0][5] = 1
    hours[3][0] = 2
    expect(seenWeekdays(hours)).toBe(2)
    expect(seenWeekdays(grid(1))).toBe(7)
  })
})

describe('weekdayNames', () => {
  it('starts on Monday in the given locale', () => {
    expect(weekdayNames('en-US')).toEqual(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'])
    expect(weekdayNames('ko-KR')[1]).toBe('화')
  })
})
