/// <reference types="node" />
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

/*
 * 눌리는 것은 한눈에 눌리는 것으로 보인다(원칙: docs/ui-catalog.md 맨 위; 같은 단정의 나머지는 tests/affordance.css.test.ts) —
 * 참조 앱의 링크 부품: 글자 링크는 밑줄, 링크 카드는 쉬는 상태에서 테두리가 있고 44px 이상, hover · focus 가 다르게 보인다(링크 모양 버튼은 `@skeleton/ui/router` 의 `LinkButton`).
 */
const css = (file: string) => readFileSync(new URL(file, import.meta.url), 'utf8')
function body(text: string, selector: string): string {
  const escaped = selector.replace(/[.[\]()':>*+~^$|\\]/g, '\\$&')
  return [...text.matchAll(new RegExp(`(?:^|\\n)\\s*${escaped}\\s*\\{([^}]*)\\}`, 'g'))]
    .map((m) => m[1])
    .join('\n')
}
const value = (text: string, property: string) =>
  text.match(new RegExp(`(?:^|[\\s;])${property}:\\s*([^;]+);`))?.[1].trim()
const px = (text: string | undefined) => Number(text?.replace('px', ''))

describe('TextLink affordance', () => {
  const text = css('./TextLink.module.css')

  it('is underlined at rest, changes on hover and shows a focus ring', () => {
    expect(value(body(text, '.link'), 'text-decoration')).toMatch(/underline/)
    expect(body(text, '.link:hover')).not.toBe('')
    expect(body(text, '.link:focus-visible')).not.toBe('')
  })
})

describe('LinkCard affordance', () => {
  const text = css('./LinkCard.module.css')
  const base = body(text, '.card')

  it('is boxed at rest (a visible border, not transparent) and at least 44px tall', () => {
    expect(value(base, 'border')).toMatch(/^1px solid/)
    expect(value(base, 'border')).not.toMatch(/transparent/)
    expect(px(value(base, 'min-height'))).toBeGreaterThanOrEqual(44)
  })

  it('changes on hover and shows a focus ring', () => {
    expect(body(text, '.card:hover')).not.toBe('')
    expect(body(text, '.card:focus-visible')).not.toBe('')
  })
})
