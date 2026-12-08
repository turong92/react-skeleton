import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { IconToggle } from './IconToggle'

const on = <svg data-icon="on" />
const off = <svg data-icon="off" />

describe('IconToggle', () => {
  it('is a checkbox with role="switch" named by aria-label (Space toggles it natively)', () => {
    const html = renderToStaticMarkup(
      <IconToggle label="Sound" onIcon={on} offIcon={off} checked readOnly />,
    )
    const input = /<input[^>]*>/.exec(html)![0]
    expect(input).toContain('type="checkbox"')
    expect(input).toContain('role="switch"')
    expect(input).toContain('aria-label="Sound"')
    expect(input).toContain('checked=""')
  })

  it('draws only the icon of the current state, on the knob', () => {
    const checked = renderToStaticMarkup(
      <IconToggle label="x" onIcon={on} offIcon={off} checked readOnly />,
    )
    expect(checked).toContain('data-icon="on"')
    expect(checked).not.toContain('data-icon="off"')
    const unchecked = renderToStaticMarkup(
      <IconToggle label="x" onIcon={on} offIcon={off} checked={false} readOnly />,
    )
    expect(unchecked).toContain('data-icon="off"')
    expect(unchecked).not.toContain('data-icon="on"')
  })

  it('disabled and title pass through to the input', () => {
    const html = renderToStaticMarkup(
      <IconToggle
        label="x"
        title="hint"
        onIcon={on}
        offIcon={off}
        checked={false}
        readOnly
        disabled
      />,
    )
    const input = /<input[^>]*>/.exec(html)![0]
    expect(input).toContain('disabled=""')
    expect(input).toContain('title="hint"')
  })
})
