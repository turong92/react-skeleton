import { describe, expect, it } from 'vitest'
import { isNewerBuild } from './newBuild'

describe('isNewerBuild', () => {
  it('서버의 빌드 번호가 내 것과 다를 때만 참 — 개발 · 못 읽음은 거짓', () => {
    expect(isNewerBuild('100', { build: '200' })).toBe(true)
    expect(isNewerBuild('100', { build: '100' })).toBe(false)
    expect(isNewerBuild('dev', { build: '200' })).toBe(false)
    expect(isNewerBuild('100', null)).toBe(false)
    expect(isNewerBuild('100', { build: 7 })).toBe(false)
  })
})
