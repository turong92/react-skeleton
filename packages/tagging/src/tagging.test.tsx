// @vitest-environment jsdom
import { act, useState } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createTagsApi, knownTagCodes, TagFilter, TagList, TagPicker, type TagGroup } from './index'
;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const groups: TagGroup[] = [
  {
    code: 'topic',
    label: 'Topic',
    tags: [
      { code: 'travel', label: 'Travel' },
      { code: 'food', label: 'Food' },
    ],
  },
  { code: 'mood', label: 'Mood', tags: [{ code: 'calm', label: 'Calm' }] },
]

let root: Root
let host: HTMLElement
beforeEach(() => {
  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
})
afterEach(async () => {
  await act(async () => root.unmount())
  host.remove()
})

const chip = (name: string) =>
  [...host.querySelectorAll('button')].find((b) => b.textContent?.includes(name))!
const press = (name: string) => act(async () => chip(name).click())

async function picker(initial: string[], max = 2, shown = groups) {
  const onChange = vi.fn()
  function Form() {
    const [value, setValue] = useState(initial)
    return (
      <TagPicker
        groups={shown}
        value={value}
        max={max}
        onChange={(next) => {
          onChange(next)
          setValue(next)
        }}
      />
    )
  }
  await act(async () => root.render(<Form />))
  return onChange
}

describe('createTagsApi', () => {
  it('reads the groups of one kind, with the path escaped and the base path replaceable', async () => {
    const list = vi.fn().mockResolvedValue(groups)
    expect(await createTagsApi({ list }).groups('my post')).toBe(groups)
    await createTagsApi({ list }, { basePath: '/labels/' }).groups('post')
    expect(list.mock.calls).toEqual([['/tags/my%20post'], ['/labels/post']])
  })
})

describe('TagPicker', () => {
  it('gives the codes in list order, whatever order they were pressed in', async () => {
    const onChange = await picker([])
    await press('Calm')
    await press('Travel')
    expect(onChange).toHaveBeenLastCalledWith(['travel', 'calm'])
    expect(chip('Travel').getAttribute('aria-pressed')).toBe('true')
    await press('Calm')
    expect(onChange).toHaveBeenLastCalledWith(['travel'])
  })

  it('names each group', async () => {
    await picker([])
    const named = [...host.querySelectorAll('[role=group]')].map(
      (g) => document.getElementById(g.getAttribute('aria-labelledby')!)?.textContent,
    )
    expect(named).toEqual(['Topic', 'Mood'])
  })

  it('at the limit the rest cannot be pressed and point at the visible reason', async () => {
    const onChange = await picker(['travel', 'calm'])
    const blocked = chip('Food')
    expect(blocked.getAttribute('aria-disabled')).toBe('true')
    expect(document.getElementById(blocked.getAttribute('aria-describedby')!)?.textContent).toMatch(
      /2 of 2.*remove/i,
    )
    await press('Food')
    expect(onChange).not.toHaveBeenCalled()
    await press('Calm')
    expect(chip('Food').getAttribute('aria-disabled')).toBeNull()
  })

  it('codes that left the list are not counted and go away with the next pick, never on their own', async () => {
    const onChange = await picker(['gone', 'food'])
    expect(onChange).not.toHaveBeenCalled()
    expect(host.textContent).toContain('1 of 2')
    await press('Calm')
    expect(onChange.mock.calls).toEqual([[['food', 'calm']]])
  })

  it('over the limit it says how many to remove', async () => {
    await picker(['travel', 'food', 'calm'], 1)
    expect(host.querySelector('[role=status]')!.textContent).toMatch(/3 of 1.*remove 2/i)
  })
})

describe('knownTagCodes', () => {
  it('keeps the listed codes in list order, and touches nothing while the list has not loaded', () => {
    expect(knownTagCodes(groups, ['calm', 'gone', 'travel'])).toEqual(['travel', 'calm'])
    expect(knownTagCodes([], ['gone'])).toEqual(['gone'])
  })
})

describe('TagList', () => {
  const tags = groups[0]!.tags
  it('is plain text without renderLink, and links with it', () => {
    const plain = renderToStaticMarkup(<TagList tags={tags} />)
    expect(plain).toContain('Travel')
    expect(plain).not.toMatch(/<a |<button/)
    const linked = renderToStaticMarkup(
      <TagList tags={tags} renderLink={(tag) => <a href={`/t/${tag.code}`}>{tag.label}</a>} />,
    )
    expect(linked).toContain('<a href="/t/food">Food</a>')
  })
  it('draws nothing when there are no tags', () => {
    expect(renderToStaticMarkup(<TagList tags={[]} />)).toBe('')
  })
})

describe('TagFilter', () => {
  it('picks one, moves to another, and clears when pressed again', async () => {
    const onChange = vi.fn()
    const view = (value: string | null) => (
      <TagFilter tags={groups[0]!.tags} value={value} onChange={onChange} />
    )
    await act(async () => root.render(view(null)))
    await press('Travel')
    await act(async () => root.render(view('travel')))
    expect(chip('Travel').getAttribute('aria-pressed')).toBe('true')
    await press('Food')
    await press('Travel')
    expect(onChange.mock.calls).toEqual([['travel'], ['food'], [null]])
  })
})
