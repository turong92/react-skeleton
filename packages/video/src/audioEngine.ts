import { attachSource, type LoadHls } from './attachSource'
import { wakeAudio } from './autoAudio'
import { applySink } from './outputDevice'

/** `<audio>` 가 이 모듈에서 쓰이는 만큼 - 시험에서는 가짜로 바꿔 끼운다 */
export type AudioLike = Pick<
  HTMLAudioElement,
  | 'src'
  | 'currentTime'
  | 'duration'
  | 'volume'
  | 'muted'
  | 'paused'
  | 'addEventListener'
  | 'removeEventListener'
  | 'play'
  | 'pause'
  | 'getAttribute'
  | 'ended'
  | 'preload'
> &
  Partial<Pick<HTMLAudioElement, 'setSinkId'>>

export type AudioStart = {
  /** 소리 판 재생 목록 */
  url: string
  /** 이 시각(초)에서 */
  at: number
  /** 붙인 뒤 바로 트나 */
  play: boolean
  /** 이 소리 판이 어느 곡의 것인가 - 지워진 곡 · 이전 목록의 곡을 이어 트지 않게 엔진이 기억한다 */
  itemId?: string
}

/**
 * 대기열이 쥔 `<audio>` 둘을 번갈아 쓰는 엔진. 아이폰은 손짓 없는 새 요소의 `play()` 를 막으므로 요소를 새로 만들지 않고
 * 첫 손짓에서 깨워 둔 요소에 곡을 붙인다. 하나는 지금 소리를 내고(`element()`), 다른 하나는 쉬면서 다음 곡을 미리 받아 둔다(`preload`) -
 * 곡이 끝나 다음 곡을 시작할 때 미리 받은 요소를 바로 틀어 곡 사이 빈틈을 없앤다. hls.js 도 요소마다 붙인다
 */
export type AudioEngine = {
  /** 처음부터 소리 내는 쪽 요소를 꽂는다 */
  setElement: (element: AudioLike | null) => void
  /** 쉬는 쪽 요소(다음 곡 미리 받기)를 꽂는다 - 없으면 미리 받지 않고 한 요소만 쓴다 */
  setSpareElement: (element: AudioLike | null) => void
  /** 지금 소리 내는 요소 */
  element: () => AudioLike | null
  /** 이 요소가 지금 소리 내는 쪽인가 - 쉬는 쪽의 이벤트는 대기열이 듣지 않는다 */
  isActive: (element: AudioLike) => boolean
  /** 첫 손짓 안에서 두 요소를 깨워 둔다(네이티브 HLS 일 때만 쓰인다) */
  wake: (url: string) => void
  start: (request: AudioStart) => void
  /** 쉬는 요소에 다음 곡을 붙여 받아 둔다(틀지 않는다). 같은 곡이면 그대로 두고, 미리 받기에 실패한 곡은 다시 받지 않는다 */
  preload: (request: { url: string; itemId: string }) => void
  /** 쉬는 요소에 미리 받아 둔 곡 - 없으면 null */
  preloadedItem: () => string | null
  /** 미리 받은 것을 버린다(받는 주소는 남긴다) */
  dropPreload: () => void
  /** 멈추고 hls.js 를 걷는다 - 붙은 주소(`src`)는 남긴다 */
  stop: () => void
  pause: () => void
  resume: () => void
  restart: () => void
  position: () => number
  /** 이 기기가 소리 판(HLS)을 틀 수 있나 */
  canPlay: () => boolean
  /** 길이(초) - 모르면(NaN · 라이브) 0 */
  duration: () => number
  seek: (seconds: number) => void
  /** `volume` 0~1 - 아이폰은 `volume` 쓰기를 무시하지만 `muted` 는 먹는다 */
  setVolume: (volume: number, muted: boolean) => void
  /** 지금 붙어 있는 소리 판의 곡 - 아무것도 없으면(새로 고침 뒤 · 멈춘 뒤) null */
  loadedItem: () => string | null
  /** 소리 나올 장치(빈 값 = 기본) - 두 요소와, 나중에 꽂히는 요소에 건다. 장치가 받아들였는지(false = 거절)를 돌려준다 */
  setSink: (id: string) => Promise<boolean>
}

/** 요소 하나가 쥔 것 - 붙은 hls.js · 붙은 곡 · 기다리는 것 */
type Slot = {
  el: AudioLike | null
  handle: { destroy: () => void } | null
  loaded: string | null
  /** 붙은 소리 판 주소 - 미리 받은 뒤 같은 곡의 주소가 바뀌었는지 가린다 */
  url: string | null
  stopWaiting: (() => void) | null
  /** 미리 받기에 실패한 곡 - 그 곡은 다시 미리 받지 않는다 */
  failed: string | null
  unwatch: (() => void) | null
}

const newSlot = (): Slot => ({
  el: null,
  handle: null,
  loaded: null,
  url: null,
  stopWaiting: null,
  failed: null,
  unwatch: null,
})

export function createAudioEngine(deps: {
  /** 이 기기가 HLS 를 어떻게 트나 - 못 틀면 null */
  engine: () => 'native' | 'hlsjs' | null
  loadHls: LoadHls
  /** 이 곡은 틀 수 없다(hls.js 치명 오류 · 불러오기 실패) */
  onFatal: () => void
  /** 폰이 `play()` 를 거절했다(손짓이 없었다) - 틀고 있다고 말하지 않도록 */
  onPlayRejected?: () => void
}): AudioEngine {
  const slots: [Slot, Slot] = [newSlot(), newSlot()]
  let active = 0
  const cur = () => slots[active]!
  const spare = () => slots[1 - active]!
  /** 틀기를 바란다 - 멈추기 · 정지가 지운다. hls.js 가 붙으며 지워진 `play()` 를 다시 걸 때 본다 */
  let wantPlay = false
  let sink = ''
  const play = () =>
    void cur()
      .el?.play()
      ?.catch((error: unknown) => {
        // 새 곡을 붙이느라 끊긴 것(AbortError)은 거절이 아니다
        if ((error as { name?: string } | null)?.name !== 'AbortError') deps.onPlayRejected?.()
      })

  const clear = (slot: Slot) => {
    slot.stopWaiting?.()
    slot.stopWaiting = null
    slot.handle?.destroy()
    slot.handle = null
    slot.loaded = null
    slot.url = null
  }
  const failPreload = (slot: Slot, itemId: string) => {
    if (slot.loaded !== itemId) return
    clear(slot)
    slot.failed = itemId
  }

  // 쉬는 요소의 오류는 곡이 틀린 것이 아니다 - 미리 받은 것만 버린다(소리 내는 쪽의 오류는 대기열이 직접 듣는다)
  const watch = (slot: Slot) => {
    const el = slot.el
    if (!el) return
    const onError = () => {
      if (slot !== cur() && slot.loaded !== null) failPreload(slot, slot.loaded)
    }
    el.addEventListener('error', onError)
    slot.unwatch = () => el.removeEventListener('error', onError)
  }
  const setSlotElement = (slot: Slot, element: AudioLike | null) => {
    slot.unwatch?.()
    slot.unwatch = null
    if (!element) {
      // 요소가 사라진다 - hls.js 를 걷는다
      clear(slot)
      slot.failed = null
    }
    slot.el = element
    watch(slot)
    if (sink) void applySink(element, sink)
  }

  return {
    setElement: (element) => setSlotElement(slots[0], element),
    setSpareElement: (element) => setSlotElement(slots[1], element),
    setSink: async (id) => {
      sink = id
      const results = await Promise.all(slots.map((slot) => applySink(slot.el, id)))
      return results.every(Boolean)
    },
    element: () => cur().el,
    isActive: (element) => cur().el === element,
    wake: (url) => {
      // 네이티브 HLS 가 아닌 기기(크롬 · 안드로이드 · 데스크톱)는 재생 목록 주소를 요소에 바로 못 튼다 - 실패한 로드가 첫 play() 를 막는다.
      // 거기서는 손짓이 한 번 있었다는 것(사용자 활성)으로 충분해 깨우지 않는다
      if (deps.engine() !== 'native') return
      // 쉬는 요소도 같이 깨운다 - 아이폰은 손짓으로 틀어 본 요소만 나중에 손짓 없이 튼다
      for (const slot of slots) if (slot.el) wakeAudio(slot.el, url)
    },
    start: ({ url, at, play: playNow, itemId }) => {
      const kind = deps.engine()
      const now = cur()
      if (!now.el || !kind) return deps.onFatal()
      spare().failed = null
      wantPlay = playNow
      const ready = spare()
      if (itemId !== undefined && ready.el && ready.loaded === itemId && ready.url === url) {
        // 미리 받아 둔 곡 - 새로 붙이지 않고 그 요소를 바로 튼다. 옛 요소는 멈추고 걷는다
        clear(now)
        now.el.pause()
        active = 1 - active
        if (at > 0) ready.el.currentTime = at
      } else {
        clear(now)
        now.handle = attachSource(now.el, url, kind, {
          loadHls: deps.loadHls,
          onFatal: deps.onFatal,
          startAt: at,
        })
        now.loaded = itemId ?? null
        now.url = url
      }
      if (wantPlay) {
        play()
        const slot = cur()
        if (kind === 'hlsjs' && slot.el) {
          // hls.js 가 스트림을 붙이면 요소가 다시 불려 먼저 건 play() 가 지워진다 - 메타데이터가 오면 아직 바라고 있을 때 다시 건다
          const element = slot.el
          const again = () => {
            if (wantPlay && element.paused) play()
          }
          element.addEventListener('loadedmetadata', again, { once: true })
          slot.stopWaiting = () => element.removeEventListener('loadedmetadata', again)
        }
      }
    },
    preload: ({ url, itemId }) => {
      const kind = deps.engine()
      const slot = spare()
      if (!slot.el || !kind || slot.failed === itemId) return
      if (slot.loaded === itemId && slot.url === url) return
      clear(slot)
      // 두 요소가 번갈아 쓰이므로(소리 내던 쪽은 `none` 일 수 있다) 받아 두려면 늘 `auto`
      slot.el.preload = 'auto'
      slot.handle = attachSource(slot.el, url, kind, {
        loadHls: deps.loadHls,
        // 미리 받는 중의 오류는 곡이 틀린 것이 아니다 - 받은 것만 버리고 그 곡의 차례에 원래 길로 다시 한다.
        // 바꿔 탄 뒤(이 요소가 소리 내는 쪽)의 오류는 틀던 곡의 오류다
        onFatal: () => (slot === cur() ? deps.onFatal() : failPreload(slot, itemId)),
      })
      slot.loaded = itemId
      slot.url = url
    },
    preloadedItem: () => spare().loaded,
    dropPreload: () => clear(spare()),
    stop: () => {
      wantPlay = false
      clear(cur())
      clear(spare())
      cur().el?.pause()
    },
    pause: () => {
      wantPlay = false
      cur().el?.pause()
    },
    resume: () => {
      wantPlay = true
      play()
    },
    restart: () => {
      const el = cur().el
      if (!el) return
      el.currentTime = 0
      wantPlay = true
      play()
    },
    position: () => cur().el?.currentTime ?? 0,
    canPlay: () => deps.engine() !== null,
    duration: () => {
      const el = cur().el
      return el && Number.isFinite(el.duration) ? el.duration : 0
    },
    seek: (seconds) => {
      const el = cur().el
      if (el) el.currentTime = seconds
    },
    setVolume: (volume, muted) => {
      for (const { el } of slots) {
        if (!el) continue
        el.volume = volume
        el.muted = muted
      }
    },
    loadedItem: () => cur().loaded,
  }
}
