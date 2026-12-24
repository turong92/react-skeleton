import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { LoadState } from './LoadState'

const labels = {
  loading: 'Loading jobs',
  failed: 'Could not load jobs',
  retry: 'Try again',
  off: 'This tool is off',
}
const render = (props: { loading: boolean; off?: boolean }) =>
  renderToStaticMarkup(<LoadState {...props} onRetry={() => undefined} labels={labels} />)

describe('LoadState', () => {
  it('while loading shows only the placeholder, even if the last failure said the tool is off', () => {
    const html = render({ loading: true, off: true })
    expect(html).toContain('role="status"')
    expect(html).toContain('Loading jobs')
    expect(html).not.toContain('role="alert"')
  })

  it('a failure is an alert with a retry button', () => {
    const html = render({ loading: false })
    expect(html).toContain('role="alert"')
    expect(html).toContain('Could not load jobs')
    expect(html).toMatch(/<button[^>]*>.*Try again.*<\/button>/)
  })

  it('a tool that is off says so and offers no retry', () => {
    const html = render({ loading: false, off: true })
    expect(html).toContain('This tool is off')
    expect(html).not.toContain('Could not load jobs')
    expect(html).not.toContain('<button')
  })
})
