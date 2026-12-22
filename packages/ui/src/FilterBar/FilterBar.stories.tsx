import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { expect, userEvent } from 'storybook/test'
import { Field } from '../Field/Field'
import { Select } from '../Select/Select'
import { FilterBar } from './FilterBar'

/**
 * 목록 위 한 줄 — 검색 한 칸 + 필터 + 오른쪽 결과 수. 필터는 `Field labelHidden` 안에 `Select` 를 두어
 * 이름은 남기고 높이는 검색 칸과 맞춘다.
 */
const meta = {
  title: 'UI/FilterBar',
  component: FilterBar,
  args: { label: 'Filter accounts' },
} satisfies Meta<typeof FilterBar>
export default meta
type Story = StoryObj<typeof meta>

function Demo() {
  const [query, setQuery] = useState('')
  return (
    <FilterBar
      label="Filter accounts"
      search={{ label: 'Search accounts', value: query, onChange: setQuery, placeholder: 'Search' }}
      count={query ? `Searching “${query}”` : '12 results'}
    >
      <Field label="Status" labelHidden>
        {(control) => (
          <Select {...control}>
            <option>All statuses</option>
            <option>Active</option>
          </Select>
        )}
      </Field>
    </FilterBar>
  )
}

export const Default: Story = {
  render: () => <Demo />,
  play: async ({ canvas }) => {
    await userEvent.type(canvas.getByRole('searchbox', { name: 'Search accounts' }), 'sam')
    await expect(canvas.getByRole('status')).toHaveTextContent('sam')
    await expect(canvas.getByRole('combobox', { name: 'Status' })).toBeVisible()
  },
}
