import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect } from 'storybook/test'
import { Skeleton } from '../Skeleton/Skeleton'
import { createChunk } from './chunk'
import { ChunkPage } from './ChunkPage'

/**
 * 나눠 받는 화면의 자리 — 받는 중이면 `loading`, 받았으면 화면, 못 받았으면 백지나 끝없는 로딩 대신 「다시 시도」(페이지를 다시 연다).
 * 라우터가 이전 화면을 붙잡아 두는 것은 `ChunkPage.test.tsx` 가 지킨다. `@skeleton/ui/router` 에서 가져온다.
 */
const meta = { title: 'UI/ChunkPage' } satisfies Meta
export default meta
type Story = StoryObj<typeof meta>

const labels = { failed: 'Something went wrong. Try again.', retry: 'Try again' }

export const Loaded: Story = {
  render: () => (
    <ChunkPage
      chunk={createChunk(async () => ({ title: 'Payments' }))}
      loading={<Skeleton label="Loading" />}
      labels={labels}
    >
      {(page) => <h1>{page.title}</h1>}
    </ChunkPage>
  ),
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole('heading', { name: 'Payments' })).toBeVisible()
  },
}

export const FileThatCannotBeFetchedOffersARetry: Story = {
  render: () => (
    <ChunkPage
      chunk={createChunk<object>(() => Promise.reject(new TypeError('Failed to fetch')))}
      loading={<p>loading</p>}
      labels={labels}
    >
      {() => <p>page</p>}
    </ChunkPage>
  ),
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole('button', { name: 'Try again' })).toBeVisible()
    await expect(canvas.getByText('Something went wrong. Try again.')).toBeVisible()
    await expect(canvas.queryByText('loading')).toBeNull()
  },
}
