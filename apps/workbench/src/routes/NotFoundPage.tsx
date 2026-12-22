import { PageBack } from '@skeleton/ui'
import { Link } from 'react-router-dom'

export function NotFoundPage() {
  return (
    <section style={{ textAlign: 'center', paddingTop: '4rem' }}>
      <h1>404 — Not Found</h1>
      <p>요청하신 페이지를 찾을 수 없습니다.</p>
      <PageBack back={<Link to="/">홈으로</Link>} backIcon />
    </section>
  )
}
