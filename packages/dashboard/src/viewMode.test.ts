import { describe, expect, it } from 'vitest'
import { parseViewMode, readViewMode, viewModeKey } from './viewMode'

describe('viewMode', () => {
  it('is detail when nothing is stored', () => {
    expect(parseViewMode(null)).toBe('detail')
  })

  it('is detail when the stored value is not a mode', () => {
    expect(parseViewMode('compact')).toBe('detail')
    expect(parseViewMode('')).toBe('detail')
  })

  it('keeps a stored summary or detail', () => {
    expect(parseViewMode('summary')).toBe('summary')
    expect(parseViewMode('detail')).toBe('detail')
  })

  it('puts the layout key in the browser key so accounts do not mix', () => {
    expect(viewModeKey('u1')).toBe('dashboard-view:u1')
    expect(viewModeKey('u2')).not.toBe(viewModeKey('u1'))
  })

  it('reads detail where there is no browser storage (server render)', () => {
    expect(readViewMode('u1')).toBe('detail')
  })
})
