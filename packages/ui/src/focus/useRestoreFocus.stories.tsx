import type { Meta, StoryObj } from '@storybook/react-vite'
import { useEffect, useRef, useState } from 'react'
import { expect, waitFor } from 'storybook/test'
import { Button } from '../Button/Button'
import { useRestoreFocus } from './useRestoreFocus'

function Cover({ onClose }: { onClose: () => void }) {
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => heading.current?.focus(), [])
  return (
    <section aria-label="Terms changed">
      <h2 ref={heading} tabIndex={-1}>
        The terms have changed
      </h2>
      <Button onClick={onClose}>Agree</Button>
    </section>
  )
}

function Demo() {
  const [open, setOpen] = useState(false)
  useRestoreFocus(open)
  return (
    <>
      <div inert={open}>
        <Button onClick={() => setOpen(true)}>Save</Button>
      </div>
      {open && <Cover onClose={() => setOpen(false)} />}
    </>
  )
}

/**
 * 화면을 통째로 덮는 막(다시 동의 · 이메일 필수 · 2단계 등록)이 닫히면 포커스를 원래 자리로 돌려준다 — 안 그러면 막과 함께 사라져 문서 맨 앞으로 간다.
 */
const meta = { title: 'UI/useRestoreFocus', component: Demo } satisfies Meta<typeof Demo>
export default meta
type Story = StoryObj<typeof meta>

export const BackToWhereItWas: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Save' }))
    await expect(canvas.getByRole('heading', { name: 'The terms have changed' })).toHaveFocus()
    await userEvent.click(canvas.getByRole('button', { name: 'Agree' }))
    await waitFor(() => expect(canvas.getByRole('button', { name: 'Save' })).toHaveFocus())
  },
}
