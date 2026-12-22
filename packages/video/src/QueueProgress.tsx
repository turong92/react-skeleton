import { useContext, useLayoutEffect, useRef, useState } from 'react'
import { defaultPlayQueueLabels, type PlayQueueLabels } from './queueLabels'
import { QueueContext } from './usePlayQueue'
import { useQueueProgress } from './useQueueProgress'
import { formatDuration } from './videoView'
import styles from './QueueProgress.module.css'

const clock = (seconds: number) => formatDuration(seconds * 1000)

export type QueueProgressViewProps = {
  currentTime: number
  duration: number
  onSeek: (seconds: number) => void
  labels?: PlayQueueLabels
  className?: string
}

/** 진행 막대의 그림 - 끌어 옮기는 동안은 놓을 때까지 손가락 자리를 보이고, 놓으면 그 시각으로 옮긴다(유튜브 · 소리 판에 옮기기를 연달아 걸지 않는다) */
export function QueueProgressView({
  currentTime,
  duration,
  onSeek,
  labels = defaultPlayQueueLabels,
  className,
}: QueueProgressViewProps) {
  const [scrub, setScrub] = useState<number | null>(null)
  const dragging = useRef(false)
  const shown = scrub ?? currentTime
  const percent = `${duration > 0 ? Math.min(100, (shown / duration) * 100) : 0}%`
  // 재생 중 앞으로 조금씩 나아갈 때는 다음 값까지 지난 간격만큼 선형으로 이어 그린다(읽는 간격마다 뚝뚝 끊기지 않게).
  // 끌기 · 옮기기 · 곡 바뀜 · 멈췄다 다시 틀기(간격이 길다)는 바로. 채움 · 손잡이의 transition-duration 만 바꾼다(다시 그리지 않게)
  const fill = useRef<HTMLSpanElement>(null)
  const thumb = useRef<HTMLSpanElement>(null)
  const last = useRef({ time: shown, at: 0 })
  useLayoutEffect(() => {
    const now = performance.now()
    const step = shown - last.current.time
    if (step === 0) return
    const gap = now - last.current.at
    const glide = scrub === null && step > 0 && step < 1.5 && gap < 1100 ? Math.round(gap) : 0
    for (const el of [fill.current, thumb.current])
      if (el) el.style.transitionDuration = `${glide}ms`
    last.current = { time: shown, at: now }
  }, [shown, scrub])
  const release = () => {
    dragging.current = false
    if (scrub === null) return
    onSeek(scrub)
    setScrub(null)
  }
  return (
    <div className={[styles.root, className].filter(Boolean).join(' ')}>
      <span className={styles.time}>{clock(shown)}</span>
      {/* 그림(틀 · 채움 · 손잡이)은 요소로 그리고, 위에 투명한 range 를 덮어 끌기 · 키보드 · 보조 기기를 받는다 */}
      <span className={styles.bar}>
        <input
          type="range"
          className={styles.range}
          min={0}
          max={duration}
          step={1}
          value={Math.min(Math.floor(shown), Math.floor(duration))}
          disabled={duration <= 0}
          aria-label={labels.seek}
          aria-valuetext={`${clock(shown)} / ${clock(duration)}`}
          onPointerDown={(event) => {
            dragging.current = true
            // 막대 밖에서 놓아도 끝을 받는다(취소 · 가로채기도 lostpointercapture 로 온다)
            event.currentTarget.setPointerCapture?.(event.pointerId)
          }}
          onPointerUp={release}
          onLostPointerCapture={release}
          onChange={(event) => {
            const value = Number(event.target.value)
            // 키보드 · 보조 기기는 바로 옮긴다
            if (dragging.current) setScrub(value)
            else onSeek(value)
          }}
        />
        <span className={styles.track} aria-hidden="true">
          <span ref={fill} className={styles.fill} style={{ inlineSize: percent }} />
        </span>
        <span
          ref={thumb}
          className={styles.thumb}
          aria-hidden="true"
          style={{ insetInlineStart: percent }}
        />
      </span>
      <span className={styles.time}>{clock(duration)}</span>
    </div>
  )
}

export type QueueProgressProps = Pick<QueueProgressViewProps, 'labels' | 'className'>

/**
 * 진행 막대 - 지금 시각 / 길이와 끌어서 옮기기. 노래(대기열 `<audio>`) · 영상 · 유튜브 모두 같다.
 * 대기열 상태(`usePlayQueue`)가 아니라 이 부품만 초당 몇 번 다시 그려진다
 */
export function QueueProgress(props: QueueProgressProps) {
  // 대기열(Provider)이 없는 곳에서는 아무것도 그리지 않는다
  return useContext(QueueContext) ? <QueueProgressConnected {...props} /> : null
}

function QueueProgressConnected(props: QueueProgressProps) {
  const { currentTime, duration, seek } = useQueueProgress()
  return (
    <QueueProgressView {...props} currentTime={currentTime} duration={duration} onSeek={seek} />
  )
}
