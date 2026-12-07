import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { mergeBroadcastLabels } from './adminErrors'
import { BroadcastPreview, type BroadcastPreviewProps } from './BroadcastPreview'

const labels = mergeBroadcastLabels().preview

function render(props: Partial<BroadcastPreviewProps> = {}) {
  return renderToStaticMarkup(
    <BroadcastPreview
      title="새 이야기가 올라왔어요"
      body="오늘 밤 열 시에 만나요"
      advertising={false}
      push
      branding={{ appName: '예시앱' }}
      labels={labels}
      {...props}
    />,
  )
}

describe('BroadcastPreview', () => {
  it('폰 알림에 앱 이름 · 제목 · 본문 · 지금이 보이고, 광고가 아니면 광고 표기와 수신거부 줄이 없다', () => {
    const html = render({ branding: { appName: '예시앱', optOutText: '수신거부: 설정 > 알림' } })
    expect(html).toContain('예시앱')
    expect(html).toContain('새 이야기가 올라왔어요')
    expect(html).toContain('오늘 밤 열 시에 만나요')
    expect(html).toContain(labels.now)
    expect(html).not.toContain('(광고)')
    expect(html).not.toContain('수신거부')
  })

  it('광고면 서버가 붙이는 대로 제목 앞에 광고 표기, 본문 끝에 수신거부 줄이 붙는다(폰과 알림함 모두)', () => {
    const html = render({
      advertising: true,
      branding: {
        appName: '예시앱',
        advertisingPrefix: '[AD]',
        optOutText: '수신거부: 설정 > 알림',
      },
    })
    expect(html.match(/\[AD\]/g)).toHaveLength(2)
    expect(html.match(/수신거부: 설정 &gt; 알림/g)).toHaveLength(2)
  })

  it('광고 표기는 제목과 같은 글자로 이어진다(따로 색을 입힌 칸이 아니다)', () => {
    const html = render({ advertising: true })
    expect(html).toContain('>(광고) 새 이야기가 올라왔어요<')
  })

  it('광고 표기를 안 주면 「(광고)」 가 기본이다', () => {
    expect(render({ advertising: true })).toContain('(광고)')
  })

  it('푸시 채널이 아니면 폰 알림 카드는 없고 앱 안 알림함만 보인다', () => {
    const html = render({ push: false })
    expect(html).not.toContain(labels.pushHeading)
    expect(html).toContain(labels.inboxHeading)
    expect(html).toContain('새 이야기가 올라왔어요')
  })

  it('제목이 비어 있으면 흐린 안내가 보인다', () => {
    const html = render({ title: '  ', body: '' })
    expect(html).toContain(labels.emptyTitle)
    expect(html).toContain(labels.emptyBody)
  })

  it('빈 제목 안내는 폰 카드와 알림함 모두에서 흐린 글씨다', () => {
    const html = render({ title: '', body: 'x' })
    const dim = new RegExp(`<span class="[^"]*placeholder[^"]*">${labels.emptyTitle}</span>`, 'g')
    expect(html.match(dim)).toHaveLength(2)
  })

  it('폰 카드는 그림이 아니라 묶음(group)으로 낭독된다', () => {
    const html = render()
    expect(html).toContain('role="group"')
    expect(html).not.toContain('role="img"')
  })

  it('서버처럼 제목에 광고 표기가 이미 있거나 본문 끝에 수신거부 줄이 이미 있으면 다시 붙이지 않는다', () => {
    const html = render({
      advertising: true,
      title: '[AD] 새 소식',
      body: '본문\n수신거부: 설정',
      branding: { appName: '예시앱', advertisingPrefix: '[AD]', optOutText: '수신거부: 설정' },
    })
    expect(html.match(/\[AD\]/g)).toHaveLength(2)
    expect(html.match(/수신거부: 설정/g)).toHaveLength(2)
  })

  it('폰 카드 밑에 기기마다 줄바꿈이 다르다는 안내가 한 줄 있고, 푸시가 아니면 없다', () => {
    expect(render()).toContain(labels.wrapNote)
    expect(render({ push: false })).not.toContain(labels.wrapNote)
  })

  it('수신거부 줄은 본문과 같은 덩어리(2줄 자르기 안)에 들어간다', () => {
    const html = render({
      advertising: true,
      branding: { appName: '예시앱', optOutText: '수신거부: 설정' },
    })
    const body = /<div class="[^"]*_body_[^"]*">(.*?)<\/div>/.exec(html)![1]!
    expect(body).toContain('오늘 밤 열 시에 만나요')
    expect(body).toContain('수신거부: 설정')
  })

  it('본문은 다듬지 않은 보낼 값 그대로 그린다', () => {
    expect(render({ body: '  들여쓴 본문' })).toContain('  들여쓴 본문')
  })

  it('앱 아이콘 주소를 주면 이미지로, 안 주면 앱 이름 첫 글자로 그린다', () => {
    expect(render({ branding: { appName: '예시앱', appIcon: '/icon.png' } })).toContain(
      'src="/icon.png"',
    )
    expect(render()).not.toContain('<img')
  })
})
