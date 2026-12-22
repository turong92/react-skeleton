import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { Icon, ICON_NAMES } from './Icon'

describe('Icon', () => {
  it('is decorative by default and takes its colour from the text', () => {
    const html = renderToStaticMarkup(<Icon name="search" />)
    expect(html).toContain('aria-hidden="true"')
    expect(html).toContain('stroke="currentColor"')
    expect(html).not.toContain('role="img"')
  })

  it('becomes a named image when it has a label', () => {
    const html = renderToStaticMarkup(<Icon name="external-link" label="Opens in a new tab" />)
    expect(html).toContain('role="img"')
    expect(html).toContain('aria-label="Opens in a new tab"')
    expect(html).not.toContain('aria-hidden')
  })

  it('draws something for every name', () => {
    for (const name of ICON_NAMES)
      expect(renderToStaticMarkup(<Icon name={name} />), name).toMatch(/<(path|circle|rect)/)
  })
})
