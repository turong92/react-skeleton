import { createMemoryRouter } from 'react-router-dom'
import { expect, it } from 'vitest'
import { intendedHref } from './intendedHref'

it('파일을 받는 동안에는 가려던 주소, 옮기고 나면 없다', async () => {
  let arrive = () => {}
  const router = createMemoryRouter(
    [
      { path: '/notes/new' },
      {
        path: '/notes/:id',
        lazy: () => new Promise((resolve) => (arrive = () => resolve({}))),
      },
    ],
    { initialEntries: ['/notes/new'] },
  )
  expect(intendedHref(router)).toBeUndefined()
  const moving = router.navigate('/notes/7?tab=a#b')
  expect(router.state.location.pathname).toBe('/notes/new')
  expect(intendedHref(router)).toBe('/notes/7?tab=a#b')
  arrive()
  await moving
  expect(intendedHref(router)).toBeUndefined()
  router.dispose()
})
