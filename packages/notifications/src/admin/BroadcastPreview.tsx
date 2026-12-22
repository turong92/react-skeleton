import type { ReactNode } from 'react'
import { NotificationList } from '../NotificationList'
import type { NotificationItem } from '../types'
import type { BroadcastAdminLabels } from './labels'
import styles from './BroadcastPreview.module.css'

/** 앱마다 다른 것 - 이름 · 아이콘 · 서버가 광고 공지에 붙이는 표기와 수신거부 줄(서버 `advertising.title-prefix` · `body-suffix` 와 같은 값) */
export type BroadcastPreviewBranding = {
  appName: string
  /** 이미지 주소(문자열) 또는 그릴 것. 없으면 앱 이름 첫 글자 */
  appIcon?: ReactNode | string
  /** 광고 공지 제목 앞 표기(기본 「(광고)」) */
  advertisingPrefix?: string
  /** 광고 공지 본문 끝에 붙는 수신거부 안내 */
  optOutText?: string
}

export type BroadcastPreviewProps = {
  title: string
  body: string
  /** 광고 종류인가 - 서버가 제목 앞 표기와 수신거부 줄을 붙인다(푸시와 알림함 모두) */
  advertising: boolean
  /** 푸시 채널로 가는가 - 아니면 폰 알림 카드를 그리지 않는다 */
  push: boolean
  branding: BroadcastPreviewBranding
  labels: BroadcastAdminLabels['preview']
}

/** 공지 쓰기 옆 미리보기 - 폰 알림 카드(푸시일 때)와 앱 안 알림함 한 줄. 보이기만 한다 */
export function BroadcastPreview({
  title,
  body,
  advertising,
  push,
  branding,
  labels,
}: BroadcastPreviewProps) {
  const { appName, appIcon, advertisingPrefix = '(광고)', optOutText } = branding
  // 서버 `brand()` 와 같게 - 제목은 다듬어 보내고 본문은 그대로 보낸다. 표기·수신거부 줄이 이미 있으면 다시 붙이지 않는다
  const shownTitle = title.trim()
  const shownBody = body.trim() ? body : ''
  const prefixText = advertisingPrefix.trim()
  const prefix =
    advertising && prefixText && !shownTitle.startsWith(prefixText) ? advertisingPrefix : ''
  const optOut = advertising && optOutText && !shownBody.endsWith(optOutText) ? optOutText : ''
  const emptyTitle = <span className={styles.placeholder}>{labels.emptyTitle}</span>

  const item: NotificationItem = {
    id: 'preview',
    eventId: 'preview',
    recipientId: 'preview',
    topic: 'preview',
    type: 'preview',
    severity: 'INFO',
    title: shownTitle || labels.emptyTitle,
    message: null,
    payload: {},
    createdAt: new Date(0).toISOString(),
    readAt: null,
    link: null,
    collapsedCount: 1,
  }

  return (
    <aside className={styles.preview} aria-label={labels.title}>
      <h2 className={styles.heading}>{labels.title}</h2>
      {push && (
        <section className={styles.section}>
          <h3 className={styles.sub}>{labels.pushHeading}</h3>
          <div className={styles.phone} role="group" aria-label={labels.pushLabel}>
            <div className={styles.noti}>
              <div className={styles.icon} aria-hidden="true">
                {typeof appIcon === 'string' ? (
                  <img className={styles.iconImage} src={appIcon} alt="" />
                ) : (
                  (appIcon ?? appName.slice(0, 1))
                )}
              </div>
              <div className={styles.meta}>
                <span>{appName}</span>
                <span>{labels.now}</span>
              </div>
              <div className={styles.title}>
                {shownTitle ? (
                  `${prefix ? `${prefix} ` : ''}${shownTitle}`
                ) : (
                  <>
                    {prefix ? `${prefix} ` : ''}
                    {emptyTitle}
                  </>
                )}
              </div>
              {/* 서버는 본문 + 줄바꿈 + 수신거부를 한 덩어리로 보내고, 접힌 알림은 그 전체를 2줄로 자른다 */}
              <div className={styles.body}>
                {shownBody ? (
                  shownBody
                ) : (
                  <span className={styles.placeholder}>{labels.emptyBody}</span>
                )}
                {optOut && (
                  <>
                    {'\n'}
                    <span className={styles.optOut}>{optOut}</span>
                  </>
                )}
              </div>
            </div>
          </div>
          <p className={styles.note}>{labels.wrapNote}</p>
        </section>
      )}
      <section className={styles.section}>
        <h3 className={styles.sub}>{labels.inboxHeading}</h3>
        <div className={styles.inbox}>
          <NotificationList
            items={[item]}
            formatTime={() => labels.now}
            describe={() => ({
              title: (
                <>
                  {prefix && `${prefix} `}
                  {shownTitle || emptyTitle}
                </>
              ),
              message:
                shownBody || optOut ? (
                  <>
                    {shownBody || <span className={styles.placeholder}>{labels.emptyBody}</span>}
                    {optOut && (
                      <>
                        <br />
                        {optOut}
                      </>
                    )}
                  </>
                ) : undefined,
            })}
          />
        </div>
      </section>
    </aside>
  )
}
