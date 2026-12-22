import { createContext, useContext, useMemo, useSyncExternalStore } from 'react'
import { readCanSetVolume } from './mediaOutput'
import { canChooseOutput } from './outputDevice'
import { currentOf, upcomingOf } from './playQueue'
import { soundOnFrame } from './queueRouting'
import type { QueueController } from './queueController'

const subscribeNothing = () => () => {}
const serverFalse = () => false

export const QueueContext = createContext<QueueController | null>(null)

/**
 * 대기열 읽기 + 조작. `playerProps` 를 `VideoPlayer` 에 펼쳐 주면 그 재생기가 대기열의 `<audio>` 를 빌려 쓰고(노래 모드 · 화면이 꺼질 때의
 * 자동 전환이 대기열에 이어진다) 끝나면 다음 곡, 잠금화면 이전/다음이 대기열로 간다
 */
export function usePlayQueue() {
  const controller = useContext(QueueContext)
  if (!controller) throw new Error('usePlayQueue 는 PlayQueueProvider 안에서 써야 한다')
  const state = useSyncExternalStore(controller.subscribe, controller.getState, controller.getState)
  const current = currentOf(state.queue)
  // 지금 곡이 노래 모드가 되나 - 서버 · 하이드레이션 첫 그림은 false(기기를 모른다)
  const canAudio = useSyncExternalStore(subscribeNothing, controller.canAudio, serverFalse)
  // 이 기기가 코드로 음량을 바꿀 수 있나 - 서버 · 하이드레이션 첫 그림은 false, 브라우저가 재서 알려 준다
  const canSetVolume = useSyncExternalStore(subscribeNothing, readCanSetVolume, serverFalse)
  // 이 브라우저가 소리 장치를 고르게 해 주나(사파리 등은 false - 메뉴를 숨긴다) - 서버 · 하이드레이션 첫 그림은 false
  const canChooseOutputDevice = useSyncExternalStore(subscribeNothing, canChooseOutput, serverFalse)
  const queueMode = state.mode
  const playerProps = useMemo(
    () => ({
      audioHost: controller.host,
      queueMode,
      title: current?.title,
      onEnded: controller.videoEnded,
      onPrevious: controller.previous,
      onNext: controller.next,
      onPlayingChange: controller.setVideoPlaying,
      onFailed: controller.videoFailed,
    }),
    [controller, current?.title, queueMode],
  )
  return {
    current,
    /** 재생 순서(`order`) 안 지금 곡의 순번 - 없으면 -1 */
    currentIndex:
      state.queue.currentId === null ? -1 : state.queue.order.indexOf(state.queue.currentId),
    upcoming: upcomingOf(state.queue),
    /** 「다음 곡」을 누르면 넘어갈 곡(섞기 · 반복 · 못 트는 곡 건너뛰기까지 같은 규칙) - 없으면 undefined */
    upNext: ((id) => (id === null ? undefined : state.queue.items[id]))(controller.upNextId()),
    /** 앞 곡(이전 단추를 곡 처음 3초 안에 누르면 가는 곡) - 없으면 undefined */
    upPrev: ((id) => (id === null ? undefined : state.queue.items[id]))(controller.upPrevId()),
    order: state.queue.order.map((id) => state.queue.items[id]!),
    /** 보이는 목록 순서 - 섞기를 켜도 그대로다(목록 화면 · 기기 사이 공용 순서는 이것). 트는 순서는 `order` */
    list: state.queue.original.map((id) => state.queue.items[id]!),
    repeat: state.queue.repeat,
    shuffle: state.queue.shuffle,
    playing: state.playing,
    /** `audio` = 영상 없이(소리만), `video` = 영상을 보인다 - 소리 판이 있는 곡의 소리는 어느 쪽이든 대기열 `<audio>` 가 내고, 소리 판 없는 곡 · 유튜브는 늘 `video`(화면의 재생기가 튼다) */
    mode: state.mode,
    /** 사용자가 고른 영상 / 노래 - 곡이 바뀌어도 유지된다 */
    preferred: state.preferred,
    /** 음량 0~1 · 음소거 - 대기열 `<audio>` · 화면 영상 · 유튜브에 같이 걸린다(이 기기에 저장) */
    volume: state.volume,
    muted: state.muted,
    /** 이 기기가 코드로 음량을 바꿀 수 있나 - 아이폰은 기기 단추뿐이라 false(음량 칸을 숨긴다). 서버에서는 false */
    canSetVolume,
    /** 지금 곡을 노래(소리만)로 틀 수 있나(소리 판이 있고 이 기기가 틀 수 있다 · 유튜브는 false) - 앱의 「영상 / 노래」 알약을 보일지 정한다. 바꾸는 것은 `setPreferred` */
    canAudio,
    /** 화질 - 지금 곡에서 고를 수 있는 것(`{ value, height }`, 높이를 모르면 null · 유튜브 · 노래 모드 · 한 가지뿐이면 빈 배열) · 지금 고른 것 · 지금 실제로 나오는 높이(`videoHeight`) · 고르기 */
    qualityOptions: state.qualityOptions,
    quality: state.quality,
    playingHeight: state.playingHeight,
    setQuality: controller.setQuality,
    /** 큰 화면이 지금 전체 화면인가 · 전체 화면으로 할 수 있나(노래 모드 · 아이폰의 유튜브는 false) · 켜고 끄기 */
    fullscreen: state.fullscreen,
    canFullscreen: state.canFullscreen,
    toggleFullscreen: controller.toggleFullscreen,
    setVolume: controller.setVolume,
    /** 소리 나올 장치 고르기 - 지원 여부 · 지금 고른 것(빈 값 = 기본) · 고를 수 있는 것(이름은 권한 전에는 빈 문자열) · 고르기 · 메뉴를 열 때 부르는 목록 읽기 */
    canChooseOutput: canChooseOutputDevice,
    outputDevice: state.outputDevice,
    outputDevices: state.outputDevices,
    setOutputDevice: controller.setOutputDevice,
    loadOutputDevices: controller.loadOutputDevices,
    /** 지금 곡의 소리가 유튜브 틀에서 난다 - 틀 안의 소리는 고른 장치를 따르지 못한다(앱이 「기본 스피커로 나와」 같은 안내를 보인다) */
    soundOnFrame: soundOnFrame(current),
    /** 자막(기본 끔) · 지금 곡에서 자막 단추를 보일지(유튜브) · 켜고 끄기 */
    captions: state.captions,
    canCaptions: state.canCaptions,
    setCaptions: controller.setCaptions,
    setMuted: controller.setMuted,
    stageStart: state.stageStart,
    playerProps,
    controller,
    setQueue: controller.setQueue,
    add: controller.add,
    remove: controller.remove,
    move: controller.move,
    clear: controller.clear,
    retitle: controller.retitle,
    update: controller.update,
    setPreferred: controller.setPreferred,
    setRepeat: controller.setRepeat,
    setShuffle: controller.setShuffle,
    play: controller.play,
    pause: controller.pause,
    resume: controller.resume,
    toggle: controller.toggle,
    next: controller.next,
    previous: controller.previous,
  }
}
