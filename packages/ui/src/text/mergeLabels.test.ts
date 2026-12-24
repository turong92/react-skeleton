import { describe, expect, it } from 'vitest'
import { mergeLabels } from './mergeLabels'

const page = (n: number) => `Page ${n}`
const base = {
  title: 'Jobs',
  errors: { generic: 'Failed', forbidden: 'Not allowed' },
  list: { empty: 'Nothing', columns: { id: 'No.', type: 'Type' }, page },
}

describe('mergeLabels', () => {
  it('overrides at any depth and keeps the neighbours', () => {
    const next = (n: number) => `${n}쪽`
    const merged = mergeLabels(base, { list: { columns: { id: '번호' }, page: next } })
    expect(merged.list.columns).toEqual({ id: '번호', type: 'Type' })
    expect(merged.list.empty).toBe('Nothing')
    expect(merged.list.page).toBe(next)
    expect(merged.errors).toBe(base.errors)
  })

  it('undefined never erases a default, at the top or inside', () => {
    expect(
      mergeLabels(base, { title: undefined, errors: undefined, list: { empty: undefined } }),
    ).toEqual(base)
    expect(mergeLabels(base, undefined)).toBe(base)
  })

  it('does not change the defaults', () => {
    mergeLabels(base, { errors: { generic: '실패' } })
    expect(base.errors.generic).toBe('Failed')
  })
})
