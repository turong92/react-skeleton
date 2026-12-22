import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { FilterBar } from './FilterBar'

describe('FilterBar', () => {
  it('is one search landmark with a labelled box, the filters and the result count', () => {
    const html = renderToStaticMarkup(
      <FilterBar
        label="Filter accounts"
        search={{ label: 'Search accounts', value: 'sam', onChange: () => {} }}
        count="12 results"
      >
        <i>filter</i>
      </FilterBar>,
    )
    expect(html).toContain('role="search"')
    expect(html).toContain('aria-label="Filter accounts"')
    expect(html).toMatch(/<label for="([^"]+)"[^>]*>Search accounts<\/label>/)
    expect(html).toMatch(/<input[^>]*type="search"/)
    expect(html).toMatch(/<i>filter<\/i>[\s\S]*role="status"[^>]*>12 results/)
  })

  it('ties the hint under the search box to it and passes input attributes through', () => {
    const html = renderToStaticMarkup(
      <FilterBar
        label="Filters"
        search={{
          label: 'Search',
          value: '',
          onChange: () => {},
          hint: 'Exact number only.',
          autoComplete: 'off',
          spellCheck: false,
        }}
      />,
    )
    const input = html.match(/<input[^>]*>/)?.[0] ?? ''
    const describedBy = input.match(/aria-describedby="([^"]+)"/)?.[1]
    expect(describedBy).toBeDefined()
    expect(html).toContain(`id="${describedBy}"`)
    expect(html).toMatch(/<input[\s\S]*>Exact number only\.</)
    expect(input).toContain('autoComplete="off"')
    expect(input).toContain('spellCheck="false"')
  })

  it('works without a search box or a count', () => {
    const html = renderToStaticMarkup(
      <FilterBar label="Filters">
        <i>filter</i>
      </FilterBar>,
    )
    expect(html).not.toContain('<input')
    expect(html).not.toContain('role="status"')
  })

  it('is not announced as a search when there is no search box, but keeps its name', () => {
    const html = renderToStaticMarkup(
      <FilterBar label="Filters">
        <i>filter</i>
      </FilterBar>,
    )
    expect(html).not.toContain('role="search"')
    expect(html).toMatch(/<form[^>]*aria-label="Filters"/)
  })
})
