import { describe, expect, it, vi } from 'vitest'
import type { HlsCtor } from './attachSource'
import { createAudioEngine, type AudioLike } from './audioEngine'

/** 실제 이벤트를 주고받는 가짜 `<audio>` */
function fakeAudio() {
  const target = new EventTarget()
  const el = {
    src: '',
    currentTime: 0,
    duration: NaN,
    volume: 1,
    muted: false,
    paused: true,
    ended: false,
    preload: 'none',
    play: vi.fn(() => {
      el.paused = false
      return Promise.resolve()
    }),
    pause: vi.fn(() => {
      el.paused = true
    }),
    addEventListener: target.addEventListener.bind(target),
    removeEventListener: target.removeEventListener.bind(target),
    getAttribute: () => (el.src ? el.src : null),
    setSinkId: vi.fn(() => Promise.resolve()),
    fire: (type: string) => target.dispatchEvent(new Event(type)),
  }
  return el
}

function setup(engine: 'native' | 'hlsjs' = 'native') {
  const a = fakeAudio()
  const b = fakeAudio()
  const onFatal = vi.fn()
  const instances: Array<{ loaded: string[]; destroyed: boolean; fatal: () => void }> = []
  class Hls {
    static Events = { ERROR: 'e' }
    static isSupported = () => true
    loaded: string[] = []
    destroyed = false
    fatal: () => void = () => {}
    constructor() {
      instances.push(this)
    }
    on(_: string, fn: (e: string, d: { fatal: boolean }) => void) {
      this.fatal = () => fn('e', { fatal: true })
    }
    loadSource(url: string) {
      this.loaded.push(url)
    }
    attachMedia() {}
    destroy() {
      this.destroyed = true
    }
  }
  const audio = createAudioEngine({
    engine: () => engine,
    loadHls: async () => Hls as unknown as HlsCtor,
    onFatal,
  })
  audio.setElement(a as unknown as AudioLike)
  audio.setSpareElement(b as unknown as AudioLike)
  return { audio, a, b, onFatal, instances }
}

describe('audio engine - preloading the next song on the spare element', () => {
  it('attaches the next song to the spare without playing it and leaves the sounding element alone', () => {
    const { audio, a, b } = setup()
    audio.start({ url: '/a.m3u8', at: 0, play: true, itemId: 'a' })
    audio.preload({ url: '/b.m3u8', itemId: 'b' })
    expect(b.src).toBe('/b.m3u8')
    expect(b.play).not.toHaveBeenCalled()
    expect(a.src).toBe('/a.m3u8')
    expect(audio.element()).toBe(a)
    expect(audio.loadedItem()).toBe('a')
    expect(audio.preloadedItem()).toBe('b')
  })

  it('does not attach the same song twice, and replaces it when the next song changes', () => {
    const { audio, b } = setup()
    audio.start({ url: '/a.m3u8', at: 0, play: true, itemId: 'a' })
    audio.preload({ url: '/b.m3u8', itemId: 'b' })
    b.src = '/touched' // 다시 붙였다면 이 값이 덮인다
    audio.preload({ url: '/b.m3u8', itemId: 'b' })
    expect(b.src).toBe('/touched')
    audio.preload({ url: '/c.m3u8', itemId: 'c' })
    expect(b.src).toBe('/c.m3u8')
    expect(audio.preloadedItem()).toBe('c')
  })

  it('starting the preloaded song plays the spare as is and swaps the roles - no new source, the old one stops', () => {
    const { audio, a, b } = setup()
    audio.start({ url: '/a.m3u8', at: 0, play: true, itemId: 'a' })
    audio.preload({ url: '/b.m3u8', itemId: 'b' })
    b.src = '/b-attached' // 새로 붙였다면 덮인다
    audio.start({ url: '/b.m3u8', at: 0, play: true, itemId: 'b' })
    expect(b.src).toBe('/b-attached')
    expect(b.play).toHaveBeenCalledTimes(1)
    expect(a.pause).toHaveBeenCalled()
    expect(audio.element()).toBe(b)
    expect(audio.loadedItem()).toBe('b')
    expect(audio.preloadedItem()).toBeNull()
    expect(audio.isActive(b as unknown as AudioLike)).toBe(true)
    expect(audio.isActive(a as unknown as AudioLike)).toBe(false)
    // 다음 곡은 이제 쉬는 쪽(옛 요소)에 미리 받는다
    audio.preload({ url: '/c.m3u8', itemId: 'c' })
    expect(a.src).toBe('/c.m3u8')
  })

  it('position, seek, pause and resume follow the sounding element after the swap', () => {
    const { audio, a, b } = setup()
    audio.start({ url: '/a.m3u8', at: 0, play: true, itemId: 'a' })
    audio.preload({ url: '/b.m3u8', itemId: 'b' })
    audio.start({ url: '/b.m3u8', at: 0, play: true, itemId: 'b' })
    b.currentTime = 12
    expect(audio.position()).toBe(12)
    audio.seek(30)
    expect(b.currentTime).toBe(30)
    expect(a.currentTime).toBe(0)
    audio.pause()
    expect(b.pause).toHaveBeenCalled()
  })

  it('a start for another song than the preloaded one attaches to the sounding element as before', () => {
    const { audio, a, b } = setup()
    audio.start({ url: '/a.m3u8', at: 0, play: true, itemId: 'a' })
    audio.preload({ url: '/b.m3u8', itemId: 'b' })
    audio.start({ url: '/z.m3u8', at: 0, play: true, itemId: 'z' })
    expect(a.src).toBe('/z.m3u8')
    expect(audio.element()).toBe(a)
    expect(b.play).not.toHaveBeenCalled()
  })

  it('drops the preload on request and on stop', () => {
    const { audio } = setup()
    audio.start({ url: '/a.m3u8', at: 0, play: true, itemId: 'a' })
    audio.preload({ url: '/b.m3u8', itemId: 'b' })
    audio.dropPreload()
    expect(audio.preloadedItem()).toBeNull()
    audio.preload({ url: '/b.m3u8', itemId: 'b' })
    audio.stop()
    expect(audio.preloadedItem()).toBeNull()
  })

  it('a failed preload (element error) is dropped for that song only and not retried; its turn goes the old way', () => {
    const { audio, a, b, onFatal } = setup()
    audio.start({ url: '/a.m3u8', at: 0, play: true, itemId: 'a' })
    audio.preload({ url: '/b.m3u8', itemId: 'b' })
    b.fire('error')
    expect(audio.preloadedItem()).toBeNull()
    expect(onFatal).not.toHaveBeenCalled()
    b.src = '/untouched'
    audio.preload({ url: '/b.m3u8', itemId: 'b' }) // 같은 곡은 다시 받지 않는다
    expect(b.src).toBe('/untouched')
    audio.preload({ url: '/c.m3u8', itemId: 'c' }) // 다른 곡은 받는다
    expect(audio.preloadedItem()).toBe('c')
    // b 의 차례 - 원래 길(소리 내는 요소에 붙이기)
    audio.start({ url: '/b.m3u8', at: 0, play: true, itemId: 'b' })
    expect(a.src).toBe('/b.m3u8')
    expect(audio.element()).toBe(a)
  })

  it('a fatal hls.js error while preloading only drops the preload', async () => {
    const { audio, onFatal, instances } = setup('hlsjs')
    audio.start({ url: '/a.m3u8', at: 0, play: true, itemId: 'a' })
    await vi.waitFor(() => expect(instances).toHaveLength(1))
    audio.preload({ url: '/b.m3u8', itemId: 'b' })
    await vi.waitFor(() => expect(instances).toHaveLength(2))
    instances[1]!.fatal()
    expect(onFatal).not.toHaveBeenCalled()
    expect(audio.preloadedItem()).toBeNull()
    expect(instances[1]!.destroyed).toBe(true)
  })

  it('a fatal hls.js error of the sounding element still fails the song', async () => {
    const { audio, onFatal, instances } = setup('hlsjs')
    audio.start({ url: '/a.m3u8', at: 0, play: true, itemId: 'a' })
    await vi.waitFor(() => expect(instances).toHaveLength(1))
    instances[0]!.fatal()
    expect(onFatal).toHaveBeenCalledTimes(1)
  })

  it('after the swap a fatal hls.js error of the song now sounding fails the song (not just a dropped preload)', async () => {
    const { audio, onFatal, instances } = setup('hlsjs')
    audio.start({ url: '/a.m3u8', at: 0, play: true, itemId: 'a' })
    await vi.waitFor(() => expect(instances).toHaveLength(1))
    audio.preload({ url: '/b.m3u8', itemId: 'b' })
    await vi.waitFor(() => expect(instances).toHaveLength(2))
    audio.start({ url: '/b.m3u8', at: 0, play: true, itemId: 'b' })
    instances[1]!.fatal()
    expect(onFatal).toHaveBeenCalledTimes(1)
  })

  it('makes the resting element download (preload=auto) whatever it was before, since the two elements take turns', () => {
    const { audio, a, b } = setup()
    a.preload = 'none'
    b.preload = 'none'
    audio.start({ url: '/a.m3u8', at: 0, play: true, itemId: 'a' })
    audio.preload({ url: '/b.m3u8', itemId: 'b' })
    expect(b.preload).toBe('auto')
    audio.start({ url: '/b.m3u8', at: 0, play: true, itemId: 'b' })
    a.preload = 'none'
    audio.preload({ url: '/c.m3u8', itemId: 'c' })
    expect(a.preload).toBe('auto')
  })

  it('a preload whose address changed (same song id) is re-attached, and a start with another address does not use the stale one', () => {
    const { audio, a, b } = setup()
    audio.start({ url: '/a.m3u8', at: 0, play: true, itemId: 'a' })
    audio.preload({ url: '/b-old.m3u8', itemId: 'b' })
    audio.preload({ url: '/b-new.m3u8', itemId: 'b' })
    expect(b.src).toBe('/b-new.m3u8')
    audio.start({ url: '/b-newer.m3u8', at: 0, play: true, itemId: 'b' })
    expect(a.src).toBe('/b-newer.m3u8')
    expect(audio.element()).toBe(a)
  })

  it('swapping to a preloaded hls.js song destroys the old stream and keeps the new one', async () => {
    const { audio, instances } = setup('hlsjs')
    audio.start({ url: '/a.m3u8', at: 0, play: true, itemId: 'a' })
    await vi.waitFor(() => expect(instances).toHaveLength(1))
    audio.preload({ url: '/b.m3u8', itemId: 'b' })
    await vi.waitFor(() => expect(instances).toHaveLength(2))
    audio.start({ url: '/b.m3u8', at: 0, play: true, itemId: 'b' })
    expect(instances[0]!.destroyed).toBe(true)
    expect(instances[1]!.destroyed).toBe(false)
    expect(instances).toHaveLength(2)
  })

  it('moves to the requested time when the preloaded song starts later than the beginning', () => {
    const { audio, b } = setup()
    audio.start({ url: '/a.m3u8', at: 0, play: true, itemId: 'a' })
    audio.preload({ url: '/b.m3u8', itemId: 'b' })
    audio.start({ url: '/b.m3u8', at: 42, play: true, itemId: 'b' })
    expect(b.currentTime).toBe(42)
  })
})

describe('audio engine - both elements', () => {
  it('applies volume and mute to both', () => {
    const { audio, a, b } = setup()
    audio.setVolume(0.3, true)
    expect(a).toMatchObject({ volume: 0.3, muted: true })
    expect(b).toMatchObject({ volume: 0.3, muted: true })
  })

  it('sends the sound of both to the chosen device, and of a spare that comes later', async () => {
    const { audio, a, b } = setup()
    expect(await audio.setSink('speaker')).toBe(true)
    expect(a.setSinkId).toHaveBeenLastCalledWith('speaker')
    expect(b.setSinkId).toHaveBeenLastCalledWith('speaker')
    const c = fakeAudio()
    audio.setSpareElement(c as unknown as AudioLike)
    expect(c.setSinkId).toHaveBeenCalledWith('speaker')
  })

  it('says the device was refused when either element refuses it', async () => {
    const { audio, b } = setup()
    b.setSinkId.mockReturnValueOnce(Promise.reject(new Error('no')))
    expect(await audio.setSink('gone')).toBe(false)
  })

  it('wakes both elements in the gesture (native HLS), so the spare can start without one later', () => {
    const { audio, a, b } = setup()
    audio.wake('/a.m3u8')
    for (const el of [a, b]) {
      expect(el.src).toBe('/a.m3u8')
      expect(el.play).toHaveBeenCalled()
      expect(el.pause).toHaveBeenCalled()
    }
  })

  it('cleans up the spare when it goes away', async () => {
    const { audio, instances } = setup('hlsjs')
    audio.start({ url: '/a.m3u8', at: 0, play: true, itemId: 'a' })
    await vi.waitFor(() => expect(instances).toHaveLength(1))
    audio.preload({ url: '/b.m3u8', itemId: 'b' })
    await vi.waitFor(() => expect(instances).toHaveLength(2))
    audio.setSpareElement(null)
    expect(instances[1]!.destroyed).toBe(true)
    expect(audio.preloadedItem()).toBeNull()
  })

  it('without a spare element nothing is preloaded and starts work as before', () => {
    const { audio, a } = setup()
    audio.setSpareElement(null)
    audio.preload({ url: '/b.m3u8', itemId: 'b' })
    expect(audio.preloadedItem()).toBeNull()
    audio.start({ url: '/b.m3u8', at: 0, play: true, itemId: 'b' })
    expect(a.src).toBe('/b.m3u8')
  })
})
