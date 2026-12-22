import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { DescriptionList } from './DescriptionList'

describe('DescriptionList', () => {
  it('pairs each label with its value in a definition list', () => {
    const html = renderToStaticMarkup(
      <DescriptionList items={[{ key: 'plan', label: 'Plan', value: 'Team' }]} />,
    )
    expect(html).toMatch(/<dl[^>]*><div[^>]*><dt[^>]*>Plan<\/dt><dd[^>]*>Team<\/dd><\/div><\/dl>/)
  })
})
