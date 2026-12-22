import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { DetailLayout } from './DetailLayout'

describe('DetailLayout', () => {
  it('puts the body first and the named side panel after it, so a phone stacks them in that order', () => {
    const html = renderToStaticMarkup(
      <DetailLayout asideLabel="Properties" aside={<i>side</i>}>
        <b>body</b>
      </DetailLayout>,
    )
    expect(html).toMatch(/<b>body<\/b>[\s\S]*<aside[^>]*aria-label="Properties"[^>]*><i>side/)
  })
})
