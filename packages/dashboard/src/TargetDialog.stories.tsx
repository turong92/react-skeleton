import { WithQuery } from '@skeleton/ui/testing'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { useEffect, useState } from 'react'
import { expect, screen, waitFor, within } from 'storybook/test'
import { DashboardView } from './DashboardView'
import { defaultDashboardLabels } from './labels'
import {
  createFakeDashboardApi,
  fakeOverview,
  type FakeDashboardOptions,
} from './stories/fakeDashboard'
import { TargetDialog } from './TargetDialog'
import type { DashboardTargetLine } from './types'

type Fake = ReturnType<typeof createFakeDashboardApi>
const fakes: Record<string, Fake> = {}

/** 대시보드 전체 위에서 - 「목표」 단추는 `canManageTargets` 일 때만, 저장하면 개요를 다시 받아 진도가 바로 바뀐다 */
function Demo({
  id,
  options,
  canManageTargets,
}: {
  id: string
  options?: FakeDashboardOptions
  canManageTargets: boolean
}) {
  const [fake] = useState(() => (fakes[id] = createFakeDashboardApi(options)))
  return (
    <WithQuery>
      <DashboardView
        api={fake.api}
        zone="Asia/Seoul"
        locale="en-US"
        realtime={false}
        canManageTargets={canManageTargets}
      />
    </WithQuery>
  )
}

/**
 * 하루 목표 입력 - `Dialog` + `Field` + `Input`. 돈은 통화의 큰 단위(원 · 달러)로 받아 최소 단위로 보낸다. 서버가 400 을 주면 칸 오류.
 * 권한(`dashboard.manage`)은 앱이 `/me` 로 알아 `DashboardView` 의 `canManageTargets` 로 넘긴다.
 */
const meta = {
  title: 'Packages/dashboard/TargetDialog',
  component: TargetDialog,
  parameters: { layout: 'padded' },
  args: {
    metric: null,
    onClose: () => {},
    onSave: async () => {},
    onRemove: async () => {},
    labels: defaultDashboardLabels,
  },
} satisfies Meta<typeof TargetDialog>
export default meta
type Story = StoryObj<typeof meta>

const findTiles = () => screen.findByRole('group', { name: 'Key metrics' })

/** 권한이 없으면 타일에 「목표」 단추가 없다 */
export const WithoutPermission: Story = {
  render: () => <Demo id="none" canManageTargets={false} />,
  play: async () => {
    const tiles = await findTiles()
    await expect(within(tiles).queryByRole('button', { name: /target/i })).toBeNull()
  },
}

/** 넣으면 PUT 본문이 최소 단위 · 통화, 닫힌 뒤 타일에 진도가 뜬다 */
export const SetTarget: Story = {
  render: () => <Demo id="set" canManageTargets />,
  play: async ({ userEvent }) => {
    const tiles = await findTiles()
    // 활성 이용자(서로 다른 사람 수)는 목표를 넣을 수 없다
    await expect(
      within(tiles).queryByRole('button', { name: 'Set a target for Active users' }),
    ).toBeNull()
    await userEvent.click(
      within(tiles).getByRole('button', { name: 'Set a target for Net revenue' }),
    )
    const dialog = await screen.findByRole('dialog', { name: 'Daily target · Net revenue' })
    await userEvent.type(within(dialog).getByLabelText('Per day (KRW)'), '500,000')
    await userEvent.click(within(dialog).getByRole('button', { name: 'Save' }))
    await waitFor(() =>
      expect(fakes.set.calls.targetSaved).toEqual([
        { metricKey: 'payment.net-revenue', perDay: 500_000, currency: 'KRW' },
      ]),
    )
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    // 4,610,000 ÷ (500,000 × 7) = 132%
    await expect(await within(tiles).findByText('132% of target')).toBeInTheDocument()
    await expect(
      within(tiles).getByRole('button', { name: 'Change the target for Net revenue' }),
    ).toBeInTheDocument()
  },
}

/** 서버가 400(`DASHBOARD.TARGET_INVALID`)을 주면 칸 오류로, 대화상자는 열린 채 */
export const Rejected: Story = {
  render: () => <Demo id="rejected" canManageTargets options={{ targetStore: 'rejects' }} />,
  play: async ({ userEvent }) => {
    const tiles = await findTiles()
    await userEvent.click(within(tiles).getByRole('button', { name: 'Set a target for Signed up' }))
    const dialog = await screen.findByRole('dialog', { name: 'Daily target · Signed up' })
    const input = within(dialog).getByLabelText('Per day')
    // 0 은 보내지 않고 칸 오류
    await userEvent.type(input, '0')
    await userEvent.click(within(dialog).getByRole('button', { name: 'Save' }))
    await expect(await within(dialog).findByText('Enter a number above zero.')).toBeInTheDocument()
    await expect(fakes.rejected.calls.targetSaved).toEqual([])
    await userEvent.clear(input)
    await userEvent.type(input, '20')
    await userEvent.click(within(dialog).getByRole('button', { name: 'Save' }))
    await waitFor(() => expect(fakes.rejected.calls.targetSaved).toHaveLength(1))
    await expect(await within(dialog).findByText('Enter a number above zero.')).toBeInTheDocument()
    await expect(input).toHaveAttribute('aria-invalid', 'true')
  },
}

/** 400 이 아닌 실패(여기선 저장소 없음 404)는 칸 오류가 아니라 위쪽 안내로, 대화상자는 열린 채 */
export const SaveFailed: Story = {
  render: () => <Demo id="failed" canManageTargets options={{ targetStore: 'unavailable' }} />,
  play: async ({ userEvent }) => {
    const tiles = await findTiles()
    await userEvent.click(within(tiles).getByRole('button', { name: 'Set a target for Signed up' }))
    const dialog = await screen.findByRole('dialog', { name: 'Daily target · Signed up' })
    const input = within(dialog).getByLabelText('Per day')
    await userEvent.type(input, '20')
    await userEvent.click(within(dialog).getByRole('button', { name: 'Save' }))
    await expect(
      await within(dialog).findByText('Could not save the target. Try again.'),
    ).toBeInTheDocument()
    await expect(within(dialog).queryByText('Enter a number above zero.')).toBeNull()
    await expect(input).not.toHaveAttribute('aria-invalid', 'true')
  },
}

/** 새 앱(설정 통화 없음 · 결제 0건 · 목표 없음)은 통화를 모른다 - 통화 칸을 받고, 비우면 그 칸 오류(숫자 칸 오류가 아니다) */
export const NoCurrencyYet: Story = {
  render: () => <Demo id="nocurrency" canManageTargets options={{ noRevenue: true }} />,
  play: async ({ userEvent }) => {
    const tiles = await findTiles()
    await userEvent.click(
      within(tiles).getByRole('button', { name: 'Set a target for Net revenue' }),
    )
    const dialog = await screen.findByRole('dialog', { name: 'Daily target · Net revenue' })
    await userEvent.type(within(dialog).getByLabelText('Per day'), '500000')
    await userEvent.click(within(dialog).getByRole('button', { name: 'Save' }))
    await expect(
      await within(dialog).findByText('Enter a three letter currency code, like KRW.'),
    ).toBeInTheDocument()
    await expect(within(dialog).queryByText('Enter a number above zero.')).toBeNull()
    await expect(fakes.nocurrency.calls.targetSaved).toEqual([])
    await userEvent.type(within(dialog).getByLabelText('Currency'), 'krw')
    await userEvent.click(within(dialog).getByRole('button', { name: 'Save' }))
    await waitFor(() =>
      expect(fakes.nocurrency.calls.targetSaved).toEqual([
        { metricKey: 'payment.net-revenue', perDay: 500_000, currency: 'KRW' },
      ]),
    )
  },
}

/** 저장된 목표가 타일의 첫 통화와 달라 개요에 `target` 이 없어도, 대화상자는 저장된 줄(`GET targets`)로 채워 열고 「지우기」가 보인다 */
export const SavedInOtherCurrency: Story = {
  render: () => (
    <Demo
      id="other"
      canManageTargets
      options={{ targets: { 'payment.net-revenue': { perDay: 1000, currency: 'USD' } } }}
    />
  ),
  play: async ({ userEvent }) => {
    const tiles = await findTiles()
    await userEvent.click(
      within(tiles).getByRole('button', { name: 'Set a target for Net revenue' }),
    )
    const dialog = await screen.findByRole('dialog', { name: 'Daily target · Net revenue' })
    await expect(await within(dialog).findByLabelText('Per day (USD)')).toHaveValue('10.00')
    await expect(within(dialog).getByRole('button', { name: 'Remove target' })).toBeInTheDocument()
  },
}

let deliverSaved: (line: DashboardTargetLine) => void = () => {}

/** 대화상자만 - 저장된 줄(`GET targets`)을 놀이 함수가 늦게 넣는다 */
function LateSaved() {
  const [saved, setSaved] = useState<DashboardTargetLine | null>(null)
  useEffect(() => {
    deliverSaved = setSaved
  }, [])
  const metric = fakeOverview().metrics.find((m) => m.key === 'payment.net-revenue')!
  return (
    <TargetDialog
      metric={metric}
      saved={saved}
      onClose={() => {}}
      onSave={async () => {}}
      onRemove={async () => {}}
      labels={defaultDashboardLabels}
    />
  )
}

/** 칸을 건드린 뒤에 저장된 목표가 늦게 와도 적던 값을 덮지 않는다(안 건드렸으면 채운다) */
export const LateSavedKeepsTyping: Story = {
  render: () => <LateSaved />,
  play: async ({ userEvent }) => {
    const dialog = await screen.findByRole('dialog', { name: 'Daily target · Net revenue' })
    const input = within(dialog).getByLabelText('Per day (KRW)')
    await userEvent.type(input, '700000')
    deliverSaved({
      metricKey: 'payment.net-revenue',
      perDay: 600_000,
      currency: 'KRW',
      updatedBy: 'acc_1',
      updatedAt: '2026-10-26T04:30:00Z',
    })
    await expect(
      await within(dialog).findByRole('button', { name: 'Remove target' }),
    ).toBeInTheDocument()
    await expect(input).toHaveValue('700000')
  },
}

/** 있는 목표는 큰 단위로 채워져 열리고, 「지우기」는 DELETE */
export const RemoveTarget: Story = {
  render: () => (
    <Demo
      id="remove"
      canManageTargets
      options={{ targets: { 'payment.net-revenue': { perDay: 600_000, currency: 'KRW' } } }}
    />
  ),
  play: async ({ userEvent }) => {
    const tiles = await findTiles()
    await userEvent.click(
      await within(tiles).findByRole('button', { name: 'Change the target for Net revenue' }),
    )
    const dialog = await screen.findByRole('dialog', { name: 'Daily target · Net revenue' })
    await expect(within(dialog).getByLabelText('Per day (KRW)')).toHaveValue('600000')
    await userEvent.click(within(dialog).getByRole('button', { name: 'Remove target' }))
    await waitFor(() => expect(fakes.remove.calls.targetDeleted).toEqual(['payment.net-revenue']))
    await waitFor(() =>
      expect(
        within(tiles).getByRole('button', { name: 'Set a target for Net revenue' }),
      ).toBeInTheDocument(),
    )
  },
}
