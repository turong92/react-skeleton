import type { createBrowserRouter } from 'react-router-dom'

/**
 * 화면을 옮기는 중이면 가려던 주소. 나눠 받는 화면은 파일을 다 받아야 주소가 바뀌므로, 배포로 옛 파일이 사라졌을 때
 * 지금 주소로 새로고침하면 떠나려던 화면(방금 저장한 폼)이 다시 열린다.
 */
export function intendedHref(
  router: Pick<ReturnType<typeof createBrowserRouter>, 'state' | 'createHref'>,
): string | undefined {
  const { location } = router.state.navigation
  return location && router.createHref(location)
}
