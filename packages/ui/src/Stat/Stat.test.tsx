/// <reference types="node" />
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const css = readFileSync(new URL('./Stat.module.css', import.meta.url), 'utf8')

describe('Stat surface', () => {
  it('casts no shadow — a number tile is not a floating surface', () => {
    expect(css).not.toMatch(/box-shadow|backdrop-filter|card-shadow/)
  })

  it('inside a card body it is a plain cell, not a card in a card', () => {
    const rule = /:global\(\[data-card-body\]\) \.stat \{([^}]*)\}/.exec(css)?.[1] ?? ''
    expect(rule).toContain('border: 0;')
    expect(rule).toContain('padding: 0;')
    expect(rule).toContain('background: none;')
  })
})
