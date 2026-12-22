import { describe, expect, it, vi } from 'vitest'
import type { AudioEngine } from './audioEngine'
import type { MediaItem, QueueItem } from './playQueue'
import { createQueueController } from './queueController'

function fakeEngine() {
  let loaded: string | null = null
  let preloaded: string | null = null
  const engine = {
    time: 0,
    length: 200,
    activeEl: null as unknown,
    setElement: vi.fn(),
    setSpareElement: vi.fn(),
    element: () => null,
    isActive: (el: unknown) => el === engine.activeEl,
    wake: vi.fn(),
    start: vi.fn((r: { itemId?: string }) => {
      loaded = r.itemId ?? null
      if (preloaded === loaded) preloaded = null
    }),
    stop: vi.fn(() => {
      loaded = null
      preloaded = null
    }),
    preload: vi.fn((r: { itemId: string }) => {
      preloaded = r.itemId
    }),
    preloadedItem: () => preloaded,
    dropPreload: vi.fn(() => {
      preloaded = null
    }),
    pause: vi.fn(),
    resume: vi.fn(),
    restart: vi.fn(),
    position: () => engine.time,
    duration: () => engine.length,
    setVolume: vi.fn(),
    seek: vi.fn(),
    canPlay: () => true,
    loadedItem: () => loaded,
  }
  return engine
}

const song = (id: string): MediaItem => ({
  kind: 'media',
  id,
  title: id,
  source: { src: `/${id}/o.m3u8`, audio: `/${id}/a.m3u8` },
})
const videoOnly = (id: string): QueueItem => ({
  kind: 'media',
  id,
  title: id,
  source: { src: `/${id}/o.m3u8` },
})

function setup(items: QueueItem[]) {
  const engine = fakeEngine()
  const c = createQueueController({ audio: engine as unknown as AudioEngine, random: () => 0 })
  c.setQueue(items)
  c.play()
  return { c, engine }
}

describe('queue controller - preloading the next song', () => {
  it('preloads the song that will follow once the current one is about to end', () => {
    const { c, engine } = setup([song('a'), song('b')])
    engine.time = 190
    c.audioTime()
    expect(engine.preload).not.toHaveBeenCalled()
    engine.time = 196
    c.audioTime()
    expect(engine.preload).toHaveBeenCalledWith({ url: '/b/a.m3u8', itemId: 'b' })
  })

  it("asks again when the waiting song's sound address changed (the engine skips an unchanged one)", () => {
    const { c, engine } = setup([song('a'), song('b')])
    engine.time = 196
    c.audioTime()
    c.update({ ...song('b'), source: { src: '/b/o.m3u8', audio: '/b/new.m3u8' } })
    c.audioTime()
    expect(engine.preload).toHaveBeenLastCalledWith({ url: '/b/new.m3u8', itemId: 'b' })
  })

  it('does nothing while the length is unknown', () => {
    const { c, engine } = setup([song('a'), song('b')])
    engine.length = 0
    c.audioTime()
    expect(engine.preload).not.toHaveBeenCalled()
  })

  it('follows the same skipping rule as the automatic advance (a clip without sound is skipped)', () => {
    const { c, engine } = setup([song('a'), videoOnly('v'), song('b')])
    engine.time = 196
    c.audioTime()
    expect(engine.preload).toHaveBeenCalledWith({ url: '/b/a.m3u8', itemId: 'b' })
  })

  it('preloads nothing for repeat-one, at the end of the list, or when only a clip follows', () => {
    const one = setup([song('a'), song('b')])
    one.c.setRepeat('one')
    one.engine.time = 196
    one.c.audioTime()
    expect(one.engine.preload).not.toHaveBeenCalled()

    const last = setup([song('a'), song('b')])
    last.c.play('b')
    last.engine.time = 196
    last.c.audioTime()
    expect(last.engine.preload).not.toHaveBeenCalled()

    const clip = setup([song('a'), videoOnly('v')])
    clip.engine.time = 196
    clip.c.audioTime()
    expect(clip.engine.preload).not.toHaveBeenCalled()
  })

  it('wraps around to the first song with repeat-all', () => {
    const { c, engine } = setup([song('a'), song('b')])
    c.play('b')
    c.setRepeat('all')
    engine.time = 196
    c.audioTime()
    expect(engine.preload).toHaveBeenCalledWith({ url: '/a/a.m3u8', itemId: 'a' })
  })

  it('re-targets the preload when the queue changes which song comes next', () => {
    const { c, engine } = setup([song('a'), song('b'), song('c')])
    engine.time = 196
    c.audioTime()
    expect(engine.preloadedItem()).toBe('b')
    c.add(song('x'), 'next')
    c.audioTime()
    expect(engine.preloadedItem()).toBe('x')
    c.remove('x')
    c.audioTime()
    expect(engine.preloadedItem()).toBe('b')
  })

  it('drops a stale preload that is not the next song, also when it is not near the end', () => {
    const { c, engine } = setup([song('a'), song('b'), song('c')])
    engine.time = 196
    c.audioTime()
    c.setRepeat('one')
    c.audioTime()
    expect(engine.dropPreload).toHaveBeenCalled()
    expect(engine.preloadedItem()).toBeNull()
  })

  it('leaves the preload alone while the sounding element is not on the current song (mid-switch)', () => {
    const { c, engine } = setup([song('a'), song('b')])
    engine.time = 196
    c.audioTime()
    c.setQueue([song('a'), song('b')], { startId: 'b' }) // 현재 곡이 바뀌었지만 아직 시작 전
    engine.dropPreload.mockClear()
    c.audioTime()
    expect(engine.dropPreload).not.toHaveBeenCalled()
  })

  it('starts the next song through begin with its id, so the engine can swap to the waiting element', () => {
    const { c, engine } = setup([song('a'), song('b')])
    engine.time = 196
    c.audioTime()
    c.audioEnded()
    expect(engine.start).toHaveBeenLastCalledWith({
      url: '/b/a.m3u8',
      at: 0,
      play: true,
      itemId: 'b',
    })
  })
})

describe('queue controller - the song the next button goes to', () => {
  it('skips a clip without sound, wraps only with repeat-all, and is null at the end', () => {
    const { c } = setup([song('a'), videoOnly('v'), song('b')])
    expect(c.upNextId()).toBe('b')
    c.play('b')
    expect(c.upNextId()).toBeNull()
    c.setRepeat('all')
    expect(c.upNextId()).toBe('a')
  })
})

describe('queue controller - the song the previous button goes back to', () => {
  it('is the song before, null at the start, and wraps with repeat-all', () => {
    const { c } = setup([song('a'), videoOnly('v'), song('b')])
    expect(c.upPrevId()).toBeNull()
    c.play('b')
    expect(c.upPrevId()).toBe('a')
    c.play('a')
    c.setRepeat('all')
    expect(c.upPrevId()).toBe('b')
  })
})

describe('queue controller - two elements', () => {
  const element = () => {
    const target = new EventTarget()
    return Object.assign(target, { fire: (type: string) => target.dispatchEvent(new Event(type)) })
  }

  it('hands both elements to the engine and puts the volume on them', () => {
    const { c, engine } = setup([song('a')])
    const spare = element()
    engine.setVolume.mockClear()
    c.attachSpare(spare as never)
    expect(engine.setSpareElement).toHaveBeenCalledWith(spare)
    expect(engine.setVolume).toHaveBeenCalled()
  })

  it("passes only the sounding element's events on - a spare element's error is not a failed song", () => {
    const { c, engine } = setup([song('a'), song('b')])
    const main = element()
    const spare = element()
    c.attachElement(main as never)
    c.attachSpare(spare as never)
    engine.activeEl = main
    engine.start.mockClear()
    spare.fire('error')
    spare.fire('ended')
    expect(engine.start).not.toHaveBeenCalled()
    expect(c.getState().queue.currentId).toBe('a')
    // 바꿔 타면 이제 spare 가 소리 내는 쪽
    engine.activeEl = spare
    main.fire('ended')
    expect(c.getState().queue.currentId).toBe('a')
    spare.fire('ended')
    expect(c.getState().queue.currentId).toBe('b')
  })

  it("preloads from the sounding element's time updates", () => {
    const { c, engine } = setup([song('a'), song('b')])
    const main = element()
    c.attachElement(main as never)
    engine.activeEl = main
    engine.time = 196
    main.fire('timeupdate')
    expect(engine.preload).toHaveBeenCalledWith({ url: '/b/a.m3u8', itemId: 'b' })
  })

  it('lets go of the spare element', () => {
    const { c, engine } = setup([song('a')])
    c.attachSpare(element() as never)
    c.attachSpare(null)
    expect(engine.setSpareElement).toHaveBeenLastCalledWith(null)
  })
})
