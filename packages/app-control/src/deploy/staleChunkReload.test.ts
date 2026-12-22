import { describe, expect, it, vi } from 'vitest'
import {
  installStaleChunkReload,
  isChunkLoadError,
  reloadOnceForNewVersion,
} from './staleChunkReload'

function fakeWindow() {
  const target = new EventTarget() as unknown as Window
  const reload = vi.fn()
  const assign = vi.fn()
  Object.defineProperty(target, 'location', { value: { reload, assign } })
  return { target, reload, assign }
}

function memory() {
  const map = new Map<string, string>()
  return {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => void map.set(k, v),
  }
}

describe('installStaleChunkReload', () => {
  it('옛 조각을 못 부르면 한 번 다시 열고, 1분 안에 또 실패하면 되풀이하지 않는다', () => {
    const { target, reload } = fakeWindow()
    let t = 1_000_000
    installStaleChunkReload(target, memory(), () => t)
    const first = new Event('vite:preloadError', { cancelable: true })
    target.dispatchEvent(first)
    expect(reload).toHaveBeenCalledTimes(1)
    expect(first.defaultPrevented).toBe(true)
    t += 5_000
    const second = new Event('vite:preloadError', { cancelable: true })
    target.dispatchEvent(second)
    expect(reload).toHaveBeenCalledTimes(1)
    expect(second.defaultPrevented).toBe(false)
    t += 60_000
    target.dispatchEvent(new Event('vite:preloadError', { cancelable: true }))
    expect(reload).toHaveBeenCalledTimes(2)
  })

  // 누른 길이 아직 안 열렸을 때(lazy 조각 실패) 현재 주소로 새로고침하면 사용자가 가려던 곳이 아니다
  it('가려던 주소가 있으면 그 주소로 다시 연다', () => {
    const { target, reload, assign } = fakeWindow()
    installStaleChunkReload(
      target,
      memory(),
      () => 1_000_000,
      () => '/settings?tab=a',
    )
    target.dispatchEvent(new Event('vite:preloadError', { cancelable: true }))
    expect(assign).toHaveBeenCalledWith('/settings?tab=a')
    expect(reload).not.toHaveBeenCalled()
  })

  it('오류 화면도 같은 표시를 쓴다 — 첫 번째만 다시 열고 두 번째는 화면에 맡긴다', () => {
    const { target, reload } = fakeWindow()
    const storage = memory()
    expect(reloadOnceForNewVersion(target, storage, () => 1_000_000)).toBe(true)
    expect(reloadOnceForNewVersion(target, storage, () => 1_005_000)).toBe(false)
    expect(reload).toHaveBeenCalledTimes(1)
  })

  it('조각을 못 받은 오류만 알아본다', () => {
    expect(
      isChunkLoadError(
        new TypeError('Failed to fetch dynamically imported module: https://x/a.js'),
      ),
    ).toBe(true)
    expect(isChunkLoadError(new Error('Unable to preload CSS for https://x/a.css'))).toBe(true)
    expect(isChunkLoadError(new TypeError('error loading dynamically imported module'))).toBe(true)
    expect(isChunkLoadError(new Error('boom'))).toBe(false)
    expect(isChunkLoadError('Failed to fetch dynamically imported module')).toBe(false)
  })

  // 미리 받기 실패로 화면 전체가 새로고침되면 저장 안 된 작업이 사라진다
  it('미리 받는 동안 난 조각 실패는 새로고침하지 않고, 끝난 뒤의 실패는 다시 새로고침한다', async () => {
    const { target, reload } = fakeWindow()
    const { quiet } = installStaleChunkReload(target, memory(), () => 1_000_000)
    const during = new Event('vite:preloadError', { cancelable: true })
    await quiet(async () => {
      target.dispatchEvent(during)
    })
    expect(reload).not.toHaveBeenCalled()
    expect(during.defaultPrevented).toBe(false)
    target.dispatchEvent(new Event('vite:preloadError', { cancelable: true }))
    expect(reload).toHaveBeenCalledTimes(1)
  })

  it('미리 받기 표시는 설치마다 따로다', async () => {
    const a = fakeWindow()
    const b = fakeWindow()
    const first = installStaleChunkReload(a.target, memory(), () => 1_000_000)
    installStaleChunkReload(b.target, memory(), () => 1_000_000)
    await first.quiet(async () => {
      b.target.dispatchEvent(new Event('vite:preloadError', { cancelable: true }))
    })
    expect(b.reload).toHaveBeenCalledTimes(1)
  })

  it('uninstall 뒤에는 새로고침하지 않는다', () => {
    const { target, reload } = fakeWindow()
    installStaleChunkReload(target, memory(), () => 1_000_000).uninstall()
    target.dispatchEvent(new Event('vite:preloadError', { cancelable: true }))
    expect(reload).not.toHaveBeenCalled()
  })

  it('저장소가 없거나 쓰기가 던지면 새로고침하지 않고 오류 화면에 맡긴다', () => {
    const throwing = {
      getItem: () => null,
      setItem: () => {
        throw new Error('blocked')
      },
    }
    for (const storage of [null, throwing]) {
      const { target, reload } = fakeWindow()
      installStaleChunkReload(target, storage)
      const event = new Event('vite:preloadError', { cancelable: true })
      target.dispatchEvent(event)
      expect(reload).not.toHaveBeenCalled()
      expect(event.defaultPrevented).toBe(false)
    }
  })
})
