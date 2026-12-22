import type { AudioEngine, AudioLike } from './audioEngine'
import { listenAudio } from './audioEvents'
import {
  currentOf,
  emptyQueue,
  nextPlayableId,
  previousPlayableId,
  reduceQueue,
  type QueueAction,
  type QueueItem,
  type QueueState,
  type Random,
  type RepeatMode,
} from './playQueue'
import type { MediaOutput } from './mediaOutput'
import {
  grantOutputLabels,
  isRealOutput,
  listOutputDevices,
  loadOutputDevice,
  saveOutputDevice,
  type MediaDevicesLike,
  type OutputDeviceOption,
} from './outputDevice'
import type { QualityChoice } from './playbackPlan'
import {
  DEFAULT_QUEUE_KEY,
  loadQueue,
  loadVolume,
  saveQueue,
  saveVolume,
  type QueueStorage,
} from './queueStorage'
import { createAudioHost } from './queueHost'
import {
  audioUrlOf,
  canPlayNow,
  firstAudioUrl,
  hasAudio,
  routeOf,
  soundOnFrame,
  type Preference,
} from './queueRouting'

/**
 * 지금 곡을 어떻게 보이나. 소리 판이 있는 곡은 소리를 늘 대기열 `<audio>` 가 내고 이것은 화면만 가른다 - `audio` = 영상 없이(화면이 꺼져도 이어진다),
 * `video` = 그 위에 음소거 영상을 붙여 보인다. 소리 판이 없는 곡 · 유튜브는 늘 `video` - 화면의 재생기가 소리째 튼다
 */
export type QueueMode = 'audio' | 'video'

export type ControllerState = {
  queue: QueueState
  /** 지금 곡을 보이는 모드 */
  mode: QueueMode
  /** 사용자가 고른 「영상 / 노래」 - 곡이 바뀌어도 유지된다 */
  preferred: Preference
  playing: boolean
  /**
   * 화면의 재생기(유튜브 · 소리 판 없는 영상)를 (다시) 처음부터 틀라는 신호 - 대기열이 그 곡을 틀기 시작할 때마다 오른다
   * (다음 곡으로 넘어갔을 때 · 한 곡 반복 · 다시 틀기)
   */
  stageStart: number
  /** 음량 0~1 - 대기열 `<audio>` · 화면 영상 · 유튜브에 같이 걸린다 */
  volume: number
  muted: boolean
  /** 지금 곡에서 고를 수 있는 화질(둘 이상일 때만 · 유튜브 · 노래 모드는 빈 배열) · 지금 고른 것 · 지금 실제로 나오는 높이 */
  qualityOptions: QualityOption[]
  quality: QualityChoice
  playingHeight: number | null
  /** 지금 전체 화면인가 - 그려진 무대가 알려 준다 */
  fullscreen: boolean
  /** 큰 화면을 전체 화면으로 할 수 있나 - 무대가 대상을 등록했고 영상 모드일 때(노래 모드 · 아이폰의 유튜브는 아니다) */
  canFullscreen: boolean
  /** 자막을 켰나(기본 끔) · 지금 화면의 재생기가 자막을 다룰 수 있나(유튜브) */
  captions: boolean
  canCaptions: boolean
  /** 소리 나올 장치 - 빈 값은 기본. 대기열 `<audio>` · 화면 영상에 같이 걸린다(유튜브 틀은 못 바꾼다) */
  outputDevice: string
  /** 고를 수 있는 장치(이름은 마이크 권한 전에는 비어 있다) - `loadOutputDevices` · `watchOutputDevices` 가 채운다 */
  outputDevices: OutputDeviceOption[]
}

/** 화질 항목 - `height` 는 실제 높이(px), 모르면 null(자동은 늘 null) */
export type QualityOption = {
  value: QualityChoice
  height: number | null
  /** 호환 단(720p)을 아직 만드는 중이다 - 고를 수 없다(`setQuality` 도 무시). 앱이 「준비 중」으로 그린다 */
  pending?: boolean
}

/** 화질을 등록한 재생기가 쥐는 핸들 - 높이는 이 핸들로만 보고하고(지금 등록된 것의 보고만 받는다), `release` 로 푼다 */
export type QualityHandle = { reportHeight: (height: number | null) => void; release: () => void }

/** 그려진 `VideoPlayer` 가 등록하는 화질 선택 - 고를 수 있는 것 · 지금 고른 것 · 고르는 함수 */
export type QualityTarget = {
  options: QualityOption[]
  value: QualityChoice
  set: (quality: QualityChoice) => void
}

/** 그려진 무대(우리 영상 · 유튜브)가 등록하는 전체 화면 대상 - 무대 위 칩도 같은 `toggle` 을 쓴다 */
export type FullscreenTarget = { toggle: () => void }

/** 진행 막대가 읽는 값 - 길이를 모르면 0 */
export type ProgressSnapshot = { currentTime: number; duration: number }
const NO_PROGRESS: ProgressSnapshot = { currentTime: 0, duration: 0 }
/** 곡이 끝나기 이 안(초)이 되면 다음 곡을 미리 받는다 */
const PRELOAD_AHEAD = 5

/**
 * `VideoPlayer` 가 대기열과 맺는 길. 소리 판이 있는 곡의 소리는 늘 대기열의 `<audio>` 가 내고(요소를 새로 만들지 않아 아이폰에서도 화면이 꺼진 채
 * 다음 곡으로 넘어간다) 재생기는 그 위에 음소거 영상만 붙인다 - 소리 시각을 `status` 로 읽어 따라간다
 */
export type AudioHost = {
  element: () => HTMLAudioElement | null
  /** 대기열이 지금 곡의 소리를 `<audio>` 에 붙여 쥐고 있나 - 소리 시각 · 재생 여부. 아니면 null */
  status: () => { playing: boolean; at: number } | null
  /** 선호를 정한다(사용자가 「영상 / 노래」를 눌렀다) - 소리는 건드리지 않고 영상을 붙이거나 뗀다 */
  setPreferred: (preferred: Preference) => void
  /** 그려진 재생기의 화질 - `register` 로 선택지를 꽂고 돌려받은 핸들로 지금 나오는 높이를 알리고 푼다(자기 것일 때만 먹는다) */
  quality: { register: (target: QualityTarget) => QualityHandle }
  /** 그려진 무대의 전체 화면 - `register` 로 대상을 꽂고(푸는 함수는 자기 것일 때만 지운다), `report` 로 지금 전체 화면인지 알린다 */
  fullscreen: {
    register: (target: FullscreenTarget) => () => void
    report: (active: boolean) => void
  }
  /** 소리 판 없는 영상의 `<video>` 를 소리 내는 쪽으로 등록한다(진행 막대 · 음량) - 돌려받은 함수가 푼다 */
  registerOutput: (output: MediaOutput) => () => void
}

export type QueueController = ReturnType<typeof createQueueController>

export function createQueueController(deps: {
  audio: AudioEngine
  storage?: QueueStorage
  storageKey?: string
  random?: Random
  /** 고른 소리 장치를 이 기기에 기억할 키 - 없으면 기억하지 않는다(늘 기본 장치로 시작) */
  outputDeviceKey?: string
  /** 시험용 - 기본은 `navigator.mediaDevices` */
  mediaDevices?: MediaDevicesLike
}) {
  const { audio, storage, random = Math.random } = deps
  const key = deps.storageKey ?? DEFAULT_QUEUE_KEY
  let state: ControllerState = {
    queue: emptyQueue,
    mode: 'audio',
    preferred: 'audio',
    playing: false,
    stageStart: 0,
    volume: 1,
    muted: false,
    fullscreen: false,
    canFullscreen: false,
    captions: false,
    canCaptions: false,
    outputDevice: '',
    outputDevices: [],
    qualityOptions: [],
    quality: 'auto',
    playingHeight: null,
  }
  let stages = 0
  let visible = true
  let failures = 0
  /** 멈췄다(끝 · 전부 건너뜀 · 연달아 실패) - 그 뒤 늦게 오는 「playing」 이벤트가 다시 켜지 못하게 */
  let halted = false
  /** 요소를 한 번 깨웠다 */
  let awake = false
  const listeners = new Set<() => void>()
  let detach: (() => void) | null = null
  let detachSpare: (() => void) | null = null
  /** 두 요소 모두에서 듣되 지금 소리 내는 쪽의 소식만 대기열에 전한다 - 쉬는 쪽의 미리 받기 오류가 곡 실패가 되지 않게 */
  const listenSounding = (element: AudioLike) => {
    const sounding = (fn: () => void) => () => {
      if (audio.isActive(element)) fn()
    }
    return listenAudio(element, {
      ended: sounding(() => controller.audioEnded()),
      error: sounding(() => controller.audioFailed()),
      playing: sounding(() => controller.audioPlaying()),
      paused: sounding(() => controller.audioPaused()),
      time: sounding(() => controller.audioTime()),
    })
  }

  const emit = (patch: Partial<ControllerState>) => {
    const next = { ...state, ...patch }
    state = { ...next, canFullscreen: fullscreenTarget !== null && next.mode === 'video' }
    for (const listener of listeners) listener()
    refreshProgress()
  }

  let fullscreenTarget: FullscreenTarget | null = null
  let qualityTarget: QualityTarget | null = null
  const registerQuality = (target: QualityTarget): QualityHandle => {
    qualityTarget = target
    emit({ qualityOptions: target.options, quality: target.value, playingHeight: null })
    return {
      reportHeight: (height) => {
        if (qualityTarget === target && height !== state.playingHeight)
          emit({ playingHeight: height })
      },
      release: () => {
        if (qualityTarget !== target) return
        qualityTarget = null
        emit({ qualityOptions: [], quality: 'auto', playingHeight: null })
      },
    }
  }
  /** 화면의 재생기(소리 판 없는 영상 · 유튜브)가 등록한 것 - 그 곡에서 소리를 내는 쪽 */
  let output: MediaOutput | null = null
  const applyVolume = () => {
    audio.setVolume(state.volume, state.muted)
    output?.applyVolume(state.volume, state.muted)
  }

  /** 그려진 무대의 전체 화면 대상을 등록한다. 푸는 함수는 그 사이 새로 등록된 것을 지우지 않는다 */
  const registerFullscreen = (target: FullscreenTarget) => {
    fullscreenTarget = target
    emit({})
    return () => {
      if (fullscreenTarget !== target) return
      fullscreenTarget = null
      emit({ fullscreen: false })
    }
  }
  /** 소리 판 없는 영상의 `<video>` · 유튜브 플레이어를 소리 내는 쪽으로 등록한다 - 등록하자마자 지금 음량이 걸린다. 푸는 함수는 그 사이 새로 등록된 것을 지우지 않는다 */
  const registerOutput = (next: MediaOutput) => {
    output = next
    next.applyVolume(state.volume, state.muted)
    next.setCaptions?.(state.captions)
    if (state.outputDevice) routeSink(state.outputDevice, false)
    if (Boolean(next.setCaptions) !== state.canCaptions)
      emit({ canCaptions: Boolean(next.setCaptions) })
    refreshProgress()
    return () => {
      if (output !== next) return
      output = null
      if (state.canCaptions) emit({ canCaptions: false })
      refreshProgress()
    }
  }

  /** 사용자가 고른(저장된) 장치 - `state.outputDevice` 는 지금 실제로 거는 장치다(고른 장치가 빠져 있으면 기본 = 빈 값) */
  let wanted = ''
  /** 대기열 `<audio>` 와 화면 영상에 장치를 건다. 거절되면(그 사이 다른 걸 고르지 않았을 때만) 기본으로 돌아가고, `forget` 이면 저장값도 지운다 */
  function routeSink(id: string, forget: boolean) {
    void Promise.all([audio.setSink(id), output?.setSink?.(id)]).then((done) => {
      if (done.every((ok) => ok !== false) || wanted !== id) return
      if (forget) {
        wanted = ''
        saveOutputDevice(storage, deps.outputDeviceKey, '')
      }
      emit({ outputDevice: '' })
      void audio.setSink('')
      void output?.setSink?.('')
    })
  }
  const setOutputDevice = (id: string) => {
    if (id === wanted && id === state.outputDevice) return
    wanted = id
    emit({ outputDevice: id })
    routeSink(id, true)
    saveOutputDevice(storage, deps.outputDeviceKey, id)
  }
  const mediaDevices = () =>
    deps.mediaDevices ?? (typeof navigator === 'undefined' ? undefined : navigator.mediaDevices)
  let readSeq = 0
  /**
   * 장치 목록을 다시 읽는다(겹치면 마지막 읽기만 반영). 고른 장치가 목록에서 빠지면 소리만 기본으로 돌리고 저장값은 둔다 -
   * 다시 나타나면(블루투스를 나중에 켬) 그 장치로 다시 건다. 거르지 않은 전체 목록을 돌려준다
   */
  const refreshOutputDevices = async () => {
    const seq = ++readSeq
    const all = await listOutputDevices(mediaDevices())
    if (seq !== readSeq) return all
    emit({ outputDevices: all.filter(isRealOutput) })
    // 브라우저가 권한 전에 장치 id 를 숨기면(빈 값) 있는지 없는지 알 수 없다 - 그때는 두고 본다
    if (wanted && all.some((d) => d.deviceId)) {
      const here = all.some((d) => d.deviceId === wanted)
      if (here && state.outputDevice !== wanted) {
        emit({ outputDevice: wanted })
        routeSink(wanted, false)
      } else if (!here && state.outputDevice === wanted) {
        emit({ outputDevice: '' })
        void audio.setSink('')
        void output?.setSink?.('')
      }
    }
    return all
  }
  let askedLabels = false

  // 진행 막대: 소리 판이 있는 곡은 영상을 붙여도 늘 대기열 <audio>, 그 밖(소리 판 없는 영상 · 유튜브)은 등록된 출력. 이벤트가 아니라 짧은 간격으로 읽는다(유튜브는 이벤트가 없다) -
  // 상태(usePlayQueue)에 넣지 않는 것은 초당 몇 번 바뀌는 값이 대기열을 쓰는 모든 화면을 다시 그리게 하지 않으려는 것
  let progressNow: ProgressSnapshot = NO_PROGRESS
  const progressListeners = new Set<() => void>()
  let progressTimer: ReturnType<typeof setInterval> | undefined
  const readProgress = (): ProgressSnapshot => {
    const item = currentOf(state.queue)
    if (!item) return NO_PROGRESS
    if (hasAudio(item)) {
      return audio.loadedItem() === item.id
        ? { currentTime: audio.position(), duration: audio.duration() }
        : NO_PROGRESS
    }
    return output ? output.read() : NO_PROGRESS
  }
  const refreshProgress = () => {
    const next = readProgress()
    if (next.currentTime === progressNow.currentTime && next.duration === progressNow.duration)
      return
    progressNow = next
    for (const listener of progressListeners) listener()
  }
  const dispatch = (action: QueueAction) => {
    const queue = reduceQueue(state.queue, action)
    if (queue === state.queue) return
    saveQueue(storage, key, queue)
    emit({ queue })
  }

  const currentHasAudio = () => {
    const item = currentOf(state.queue)
    return item !== null && hasAudio(item)
  }
  const routing = () => ({ preferred: state.preferred, stageOpen: stages > 0 && visible })
  const canPlay = (item: QueueItem) => canPlayNow(item, routing())

  /** 손짓 안에서 요소를 깨운다 - 유튜브 · 소리 판 없는 영상으로 시작해도 나중 소리 곡의 `play()` 가 거절되지 않게 */
  const wakeForGesture = () => {
    if (awake || audio.loadedItem() !== null) return
    const url = firstAudioUrl(state.queue)
    if (!url) return
    audio.wake(url)
    awake = true
  }

  /** 소리 판이 있는 곡이면 모드를 선호 · 화면 상태에 맞춘다 - 소리는 건드리지 않고 영상을 붙이거나 뗄 뿐이다 */
  const syncMode = () => {
    const item = currentOf(state.queue)
    if (!item || !hasAudio(item)) return
    const mode = routeOf(item, routing())
    if (mode !== state.mode) emit({ mode })
  }

  /** 현재 곡을 튼다 - 소리 판이 있으면 소리는 늘 대기열 `<audio>`(선호 · 화면 상태는 영상을 붙일지만 가른다), 아니면 화면의 재생기 */
  const begin = (at = 0) => {
    const item = currentOf(state.queue)
    if (!item) return
    halted = false
    const url = audioUrlOf(item)
    if (url) {
      audio.start({ url, at, play: true, itemId: item.id })
      // 시작하자마자 못 틀어 멈췄거나 다른 곡으로 넘어갔으면(동기로 알림이 온다) 덮어쓰지 않는다
      if (halted || state.queue.currentId !== item.id) return
      awake = true
      emit({ mode: routeOf(item, routing()), playing: true })
    } else {
      audio.stop()
      emit({ mode: 'video', playing: true, stageStart: state.stageStart + 1 })
    }
  }

  /** 사용자가 고른 곡(손짓) - 영상으로만 되는 곡이면 선호도 영상으로 */
  const startChosen = () => {
    const item = currentOf(state.queue)
    if (item && !hasAudio(item) && state.preferred !== 'video') emit({ preferred: 'video' })
    failures = 0
    begin()
  }

  const halt = () => {
    halted = true
    audio.stop()
    emit({ playing: false })
  }

  /** 다음 곡으로 - 건너뛸 곡뿐이거나 끝이면 멈춘다(처음으로 돌아 무한히 건너뛰지 않는다) */
  const advance = (auto: boolean) => {
    const id = nextPlayableId(state.queue, canPlay, auto)
    if (id === null) return halt()
    dispatch({ type: 'current', id })
    begin()
  }

  /** 틀지 못했다(소리 판 · 영상 · 유튜브 오류) - 묻지 않고 다음 곡. 연달아 곡 수만큼 틀리면 멈춘다 */
  const failed = () => {
    failures += 1
    if (failures >= Math.max(1, state.queue.order.length)) {
      failures = 0
      return halt()
    }
    advance(false)
  }

  /**
   * 다음에 저절로 넘어갈 곡(`advance(true)` 와 같은 규칙)을 쉬는 `<audio>` 에 미리 받아 둔다 - 곡이 끝났을 때 새로 붙여 받지 않고 바로 틀도록.
   * 끝나기 `PRELOAD_AHEAD` 초 안에서만 받고, 다음 곡이 바뀌었으면(대기열 편집 · 반복) 받아 둔 것을 버리거나 다시 받는다.
   * 지금 곡이 아직 소리 내는 요소에 붙지 않았으면(곡을 바꾸는 도중) 건드리지 않는다
   */
  const syncPreload = () => {
    const item = currentOf(state.queue)
    if (!item || audio.loadedItem() !== item.id) return
    const nextId = nextPlayableId(state.queue, canPlay, true)
    const next = nextId !== null && nextId !== item.id ? state.queue.items[nextId] : undefined
    const url = next ? audioUrlOf(next) : null
    if (!next || !url) return audio.dropPreload()
    const length = audio.duration()
    // 이미 받아 둔 같은 곡 · 같은 주소면 엔진이 그대로 둔다(주소가 바뀌었으면 다시 받는다)
    if (length > 0 && length - audio.position() <= PRELOAD_AHEAD)
      audio.preload({ url, itemId: next.id })
    else if (audio.preloadedItem() !== next.id) audio.dropPreload()
  }

  const restartCurrent = () => {
    const item = currentOf(state.queue)
    if (item && hasAudio(item) && audio.loadedItem() === item.id) audio.restart()
    else begin()
  }

  /** 앱이 처음 선호를 정할 때(영상 앱은 `video`) - 사용자가 전환하면 그 뒤로는 사용자의 선택이 이긴다. 소리 판이 있는 곡은 모드가 함께 옮겨 가고 소리는 그대로다 */
  const setPreferred = (preferred: Preference) => {
    const item = currentOf(state.queue)
    const mode = item && hasAudio(item) ? routeOf(item, { ...routing(), preferred }) : state.mode
    emit({ preferred, mode })
  }

  const controller = {
    /** 대기열의 `<audio>` 를 꽂는다(`ref` 로 쓴다) - 곡이 끝나거나 틀리거나 틀기 시작하는 것을 대기열이 듣는다 */
    attachElement: (element: AudioLike | null) => {
      detach?.()
      detach = null
      awake = false
      audio.setElement(element)
      if (!element) return
      applyVolume()
      detach = listenSounding(element)
    },
    /** 쉬는 쪽 `<audio>` 를 꽂는다(다음 곡 미리 받기 · 곡 사이 바꿔 타기) - 소리 내는 쪽이 되면 같은 이벤트를 듣는다 */
    attachSpare: (element: AudioLike | null) => {
      detachSpare?.()
      detachSpare = null
      audio.setSpareElement(element)
      if (!element) return
      applyVolume()
      detachSpare = listenSounding(element)
    },
    getState: () => state,
    subscribe: (listener: () => void) => {
      listeners.add(listener)
      return () => void listeners.delete(listener)
    },
    /** 저장된 대기열을 불러온다 - 새로 고침 뒤 · 아직 아무것도 안 담았을 때만(자동으로 틀지는 않는다) */
    restore: () => {
      const device = loadOutputDevice(storage, deps.outputDeviceKey)
      if (device && !wanted) {
        // 저장된 장치가 지금 꺼져 있을 수 있다 - 거절돼도 저장값은 지우지 않는다(켜지면 다시 건다)
        wanted = device
        emit({ outputDevice: device })
        routeSink(device, false)
      }
      const stored = loadVolume(storage, key)
      if (stored.volume !== state.volume || stored.muted !== state.muted) {
        emit(stored)
        applyVolume()
      }
      if (state.queue.order.length > 0) return
      const queue = loadQueue(storage, key)
      if (queue !== emptyQueue) emit({ queue })
    },

    setQueue: (items: QueueItem[], options: { startId?: string; play?: boolean } = {}) => {
      dispatch({ type: 'set', items, startId: options.startId, random })
      if (!options.play) return
      wakeForGesture()
      startChosen()
    },
    add: (item: QueueItem, where: 'end' | 'next' = 'end') =>
      dispatch({ type: 'add', item, where, random }),
    remove: (id: string) => {
      const wasCurrent = state.queue.currentId === id
      dispatch({ type: 'remove', id })
      if (!wasCurrent) return
      if (state.queue.currentId === null) {
        audio.stop()
        emit({ playing: false })
      } else if (state.playing) begin()
    },
    move: (id: string, to: number) => dispatch({ type: 'move', id, to }),
    /** 곡 이름만 바꾼다(재생 · 순서는 그대로) */
    retitle: (id: string, title: string, artist?: string) =>
      dispatch({ type: 'retitle', id, title, artist }),
    /**
     * 같은 id 곡의 내용을 바꾼다. 지금 곡(화면 재생기로 트는 중)에 소리 판이 새로 생기면 - 틀고 있고 `<audio>` 를 깨워 둔 적이 있을 때만 그 자리에서 소리로 옮겨 탄다.
     * 아니면(멈춰 있음 · 손짓 없이는 `<audio>` 가 못 트는 기기) 지금 곡은 그대로 두고 바꾸지 않는다 - 앱이 곡 목록과 다시 맞출 때, 곡이 바뀐 뒤에 들어간다
     */
    update: (item: QueueItem) => {
      const was = state.queue.items[item.id]
      const gains =
        was !== undefined && state.queue.currentId === item.id && !hasAudio(was) && hasAudio(item)
      if (gains && !(state.playing && awake)) return
      dispatch({ type: 'update', item })
      if (gains) begin(output?.read().currentTime ?? 0)
    },
    clear: () => {
      dispatch({ type: 'clear' })
      audio.stop()
      emit({ playing: false })
    },
    setRepeat: (repeat: RepeatMode) => dispatch({ type: 'repeat', repeat }),
    setShuffle: (on: boolean) => dispatch({ type: 'shuffle', on, random }),
    setPreferred,

    setVolume: (volume: number) => {
      if (Number.isNaN(volume)) return
      emit({ volume: Math.min(1, Math.max(0, volume)) })
      applyVolume()
      saveVolume(storage, key, { volume: state.volume, muted: state.muted })
    },
    /** 자막 켜고 끄기 - 지금 재생기(유튜브)에 바로 걸고, 다음 곡에도 이어진다 */
    setCaptions: (on: boolean) => {
      emit({ captions: on })
      output?.setCaptions?.(on)
    },
    setOutputDevice,
    /** 앱이 떠 있는 동안 장치 변화를 듣는다(고른 장치가 빠지면 소리만 기본으로, 다시 나타나면 다시 건다) - 푸는 함수를 돌려준다 */
    watchOutputDevices: () => {
      const media = mediaDevices()
      void refreshOutputDevices()
      const onChange = () => void refreshOutputDevices()
      media?.addEventListener?.('devicechange', onChange)
      return () => media?.removeEventListener?.('devicechange', onChange)
    },
    /**
     * 장치 메뉴를 열 때 부른다 - 목록이 비었거나 이름 · id 를 읽을 수 없으면(권한 전) 마이크 권한을 한 번만 받아(바로 멈춘다) 다시 읽는다
     */
    loadOutputDevices: async () => {
      const all = await refreshOutputDevices()
      const blind = all.length === 0 || all.every((d) => !d.label) || all.every((d) => !d.deviceId)
      if (!blind || askedLabels) return
      askedLabels = true
      await grantOutputLabels(mediaDevices())
      await refreshOutputDevices()
    },
    /** 지금 곡의 소리가 유튜브 틀에서 난다 - 틀 안의 소리는 장치를 못 바꾼다(소리 판이 있는 곡은 대기열 `<audio>` 가 내서 바뀐다) */
    soundOnFrame: () => soundOnFrame(currentOf(state.queue)),
    setMuted: (muted: boolean) => {
      emit({ muted })
      applyVolume()
      saveVolume(storage, key, { volume: state.volume, muted: state.muted })
    },

    /** 앞 곡(`previous()` 가 3초 안에 눌렸을 때 가는 곡) - 없으면(맨 앞 · 틀 곡 없음) null */
    upPrevId: () => {
      const prev = previousPlayableId(state.queue, canPlay, 0)
      return prev && !prev.restart ? prev.id : null
    },

    /** 「다음 곡」을 누르면 넘어갈 곡(`next()` 와 같은 규칙) - 없으면(끝 · 틀 곡 없음) null */
    upNextId: () => {
      const id = nextPlayableId(state.queue, canPlay, false)
      return id !== null && id !== state.queue.currentId ? id : null
    },

    /** 지금 곡을 노래(소리만)로 틀 수 있나 - 소리 판이 있고 이 기기가 틀 수 있을 때(유튜브 · 소리 판 없는 영상은 false) */
    canAudio: () => {
      const item = currentOf(state.queue)
      return item !== null && hasAudio(item) && audio.canPlay()
    },

    /** 지금 시각 · 길이 - 같은 값이면 같은 객체를 돌려준다(`useSyncExternalStore` 용) */
    progress: () => progressNow,
    subscribeProgress: (listener: () => void) => {
      refreshProgress() // 구독을 시작하는 순간의 값으로 맞춘다(그리는 중에는 읽지 않는다)
      progressListeners.add(listener)
      progressTimer ??= setInterval(() => {
        if (visible) refreshProgress() // 화면이 꺼지면 읽지 않는다
      }, 250)
      return () => {
        progressListeners.delete(listener)
        if (progressListeners.size === 0) {
          clearInterval(progressTimer)
          progressTimer = undefined
        }
      }
    },
    registerOutput,
    registerQuality,
    setQuality: (quality: QualityChoice) => qualityTarget?.set(quality),
    registerFullscreen,
    setFullscreen: (active: boolean) => emit({ fullscreen: active }),
    toggleFullscreen: () => fullscreenTarget?.toggle(),
    seek: (seconds: number) => {
      if (!Number.isFinite(seconds)) return
      const t = Math.max(0, seconds)
      const item = currentOf(state.queue)
      if (item && hasAudio(item)) {
        // 읽을 때와 같은 확인 - 요소가 다른 곡(없음 포함)을 쥐고 있으면 옮기지 않는다
        if (audio.loadedItem() === item.id) audio.seek(t)
      } else output?.seek(t)
      refreshProgress()
    },

    /** 사용자 손짓 안에서 불러야 한다(첫 `play()` 는 손짓이 필요하다) */
    play: (id?: string) => {
      wakeForGesture()
      if (id !== undefined) dispatch({ type: 'current', id })
      startChosen()
    },
    pause: () => {
      audio.pause()
      emit({ playing: false })
    },
    resume: () => {
      wakeForGesture()
      const item = currentOf(state.queue)
      if (!item) return
      halted = false
      if (hasAudio(item)) {
        if (audio.loadedItem() === item.id) {
          audio.resume()
          emit({ playing: true })
        } else begin()
      } else if (state.mode === 'video') {
        emit({ playing: true }) // 화면의 재생기가 이어 튼다
      } else begin()
    },
    toggle: () => (state.playing ? controller.pause() : controller.resume()),
    next: () => {
      wakeForGesture()
      advance(false)
    },
    previous: () => {
      wakeForGesture()
      const prev = previousPlayableId(
        state.queue,
        canPlay,
        currentHasAudio() ? audio.position() : 0,
      )
      if (!prev) return
      if (prev.restart) return restartCurrent()
      dispatch({ type: 'current', id: prev.id })
      begin()
    },

    /** 화면의 재생기(영상 · 유튜브)가 보이는 동안 1 이상 */
    setStage: (open: boolean) => {
      stages = Math.max(0, stages + (open ? 1 : -1))
      syncMode()
    },
    setVisible: (value: boolean) => {
      visible = value
      if (value) refreshProgress()
      syncMode()
    },

    audioEnded: () => {
      const item = currentOf(state.queue)
      if (state.queue.repeat === 'one' && item) return audio.restart()
      advance(true)
    },
    audioFailed: failed,
    audioTime: syncPreload,
    audioPlaying: () => {
      if (halted) return
      failures = 0
      emit({ playing: true })
    },
    audioPaused: () => {
      if (currentHasAudio()) emit({ playing: false })
    },
    /** 폰이 `play()` 를 거절했다 - 틀고 있다고 하지 않는다 */
    audioRejected: () => emit({ playing: false }),

    youtubeEnded: () => advance(true),
    youtubeFailed: failed,
    youtubePlaying: (playing: boolean) => {
      if (playing) failures = 0
      emit({ playing })
    },

    /** 화면의 영상 재생기(소리 판 없는 영상)가 끝까지 틀었다 - 다음 곡은 선호(영상이면 영상, 아니면 소리 판이 있는 곡)를 따른다 */
    videoEnded: () => advance(true),
    videoFailed: failed,
    setVideoPlaying: (playing: boolean) => {
      if (state.mode === 'video') emit({ playing })
    },

    host: createAudioHost({
      audio,
      state: () => state,
      registerOutput,
      setPreferred,
      quality: { register: registerQuality },
      fullscreen: {
        register: registerFullscreen,
        report: (active) => emit({ fullscreen: active }),
      },
    }),
  }
  return controller
}
