/// <reference types="node" />
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { build, check, dartColor, main } from '../build.mjs'

/*
 * Flutter 용 Dart 출력(`--dart <파일>`) — 작은 가짜 정본으로 잰다.
 */
const roots: string[] = []
afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true })
})
const tempDir = () => {
  const root = mkdtempSync(join(tmpdir(), 'skeleton-tokens-dart-'))
  roots.push(root)
  return root
}

type Node = Record<string, unknown>
const themed = (light: string, dark: string) => ({
  $value: light,
  $extensions: { skeleton: { dark } },
})
/** 의미 · 부품 절에 더할 것만 받는 정본 */
const source = (extra: { semantic?: Node; component?: Node; themes?: Node[] } = {}) => ({
  ...(extra.themes && { $extensions: { skeleton: { themes: extra.themes } } }),
  color: {
    $type: 'color',
    white: { $value: '#ffffff' },
    black: { $value: '#111413' },
  },
  space: { $type: 'dimension', '1': { $value: '4px' } },
  semantic: {
    surface: { $type: 'color', 'code-bg': themed('{color.white}', '{color.black}') },
    spacing: { $type: 'dimension', 'space-2xl': { $value: '{space.1}' } },
    ...extra.semantic,
  },
  component: {
    card: { bg: { $value: '{semantic.surface.code-bg}', $type: 'color' } },
    ...extra.component,
  },
})

const dartOf = (json: unknown) => {
  const root = tempDir()
  writeFileSync(join(root, 'tokens.json'), JSON.stringify(json))
  return build({ root, dartOut: 'tokens.dart', write: false }).dart ?? ''
}

describe('dartColor — the colour a browser paints, as 0xAARRGGBB', () => {
  // 기대값은 Chromium 의 getComputedStyle 로 잰 값(2026-12-25)
  it.each([
    ['#abc', '0xFFAABBCC'],
    ['#0f766e80', '0x800F766E'],
    ['rgba(255, 255, 255, 0.92)', '0xEBFFFFFF'],
    ['rgb(15 118 110 / 8%)', '0x140F766E'],
    ['transparent', '0x00000000'],
    ['none', '0x00000000'],
    ['color-mix(in srgb, #111413 9%, #ffffff)', '0xFFEAEAEA'],
    ['color-mix(in srgb, #f5f7f6 9%, #161d1a)', '0xFF2A312E'],
    ['color-mix(in srgb, #5cd6c6 10%, #161d1a)', '0xFF1D302B'],
    ['color-mix(in srgb, #0f766e 8%, transparent)', '0x140F766E'],
    ['color-mix(in srgb, #17201c 55%, transparent)', '0x8C17201C'],
    ['color-mix(in srgb, #ff000080 25%, #0000ff)', '0xDF2500DA'],
    ['color-mix(in srgb, #ff0000, #0000ff)', '0xFF800080'],
  ])('%s → %s', (css, dart) => {
    expect(dartColor(css)).toBe(dart)
  })

  it.each([
    'oklch(0.7 0.1 200)',
    'hsl(10 20% 30%)',
    'rebeccapurple',
    '#12345',
    'rgb(300, 0, 0)',
    'color-mix(in oklab, #ffffff 10%, #000000)',
    'color-mix(in srgb, #ffffff 10%, #000000 20%)',
  ])('stops on a form it does not know: %s', (css) => {
    expect(() => dartColor(css)).toThrow(/colour/)
  })
})

describe('Dart output', () => {
  it('names every colour like the web variable, with one palette per theme', () => {
    const dart = dartOf(source())
    expect(dart).toMatch(/^\/\/ GENERATED — do not edit/)
    expect(dart).toContain('final Color codeBg;')
    const [light, dark] = dart.split('static const dark')
    expect(light).toContain('static const light')
    expect(light).toContain('brightness: Brightness.light')
    expect(light).toContain('codeBg: Color(0xFFFFFFFF)')
    expect(light).toContain('cardBg: Color(0xFFFFFFFF)')
    expect(dark).toContain('brightness: Brightness.dark')
    expect(dark).toContain('codeBg: Color(0xFF111413)')
    expect(dark).toContain('cardBg: Color(0xFF111413)')
  })

  it('follows a theme the project adds', () => {
    const dart = dartOf(
      source({
        themes: [
          { name: 'light', colorScheme: 'light' },
          { name: 'dark', colorScheme: 'dark' },
          { name: 'high-contrast', colorScheme: 'dark' },
        ],
      }),
    )
    expect(dart).toContain('static const highContrast = SkeletonPalette(')
  })

  it('stops at what would not compile: no component section, a reserved theme name', () => {
    expect(() => dartOf({ ...source(), component: undefined })).toThrow(/component/)
    const themes = [
      { name: 'default', colorScheme: 'light' },
      { name: 'dark', colorScheme: 'dark' },
    ]
    expect(() => dartOf(source({ themes }))).toThrow(/theme "default"/)
  })

  it('writes sizes and line heights as doubles', () => {
    const dart = dartOf(
      source({
        semantic: { type: { 'line-height-snug': { $value: '1.35', $type: 'number' } } },
        component: { button: { height: { $value: '36px', $type: 'dimension' } } },
      }),
    )
    expect(dart).toContain('static const space2xl = 4.0;')
    expect(dart).toContain('static const lineHeightSnug = 1.35;')
    expect(dart).toContain('static const buttonHeight = 36.0;')
  })

  it('takes the touch value where the web has one for coarse pointers', () => {
    const dart = dartOf(
      source({
        component: {
          field: {
            $type: 'dimension',
            $extensions: {
              skeleton: { coarse: { 'component.field.height': '{component.field.height-touch}' } },
            },
            height: { $value: '36px' },
            'height-touch': { $value: '44px' },
            row: { $value: '{component.field.height}' },
          },
        },
      }),
    )
    expect(dart).toContain('static const fieldHeight = 44.0;')
    expect(dart).toContain('static const fieldRow = 44.0;')
  })

  it('lists what only CSS can use instead of dropping it silently', () => {
    const dart = dartOf(
      source({
        component: {
          card: {
            shadow: { $value: 'none', $type: 'shadow' },
            backdrop: { $value: 'blur(16px)', $type: 'string' },
          },
        },
        semantic: { font: { sans: { $value: 'system-ui, sans-serif', $type: 'fontFamily' } } },
      }),
    )
    expect(dart).toContain('//   --sans (fontFamily)')
    expect(dart).toContain('//   --card-shadow (shadow)')
    expect(dart).toContain('//   --card-backdrop (string)')
    expect(dart).not.toContain('cardShadow')
  })

  it.each([
    ['a clamp() size', { $value: 'clamp(12px, 2vw, 20px)', $type: 'dimension' }, /semantic\.x\.y/],
    ['a rem size', { $value: '1rem', $type: 'dimension' }, /semantic\.x\.y/],
    ['an unknown type', { $value: '120ms', $type: 'duration' }, /duration/],
    ['a missing type', { $value: '4px' }, /semantic\.x\.y/],
    ['an unknown colour form', { $value: 'oklch(0.7 0.1 200)', $type: 'color' }, /semantic\.x\.y/],
    ['a size that changes by theme', { ...themed('4px', '8px'), $type: 'dimension' }, /theme/],
  ])('stops on %s', (_name, token, message) => {
    expect(() => dartOf(source({ semantic: { x: { y: token } } }))).toThrow(message)
  })

  it.each(['switch', '2xl', 'lerp', 'light', 'code-Bg'])(
    'stops on a name Dart cannot take: %s',
    (name) => {
      const json = source({
        semantic: { x: { [name]: { $value: '{color.white}', $type: 'color' } } },
      })
      expect(() => dartOf(json)).toThrow(/Dart name/)
    },
  )
})

describe('--dart on the command line', () => {
  const quiet = { log: () => {}, error: () => {} }
  const project = () => {
    const root = tempDir()
    writeFileSync(join(root, 'tokens.json'), JSON.stringify(source()))
    return root
  }

  it('writes the file at an absolute path outside the package and --check catches a hand edit', () => {
    const root = project()
    const file = join(tempDir(), 'lib/design_tokens.dart')
    const argv = ['--dart', file]
    expect(main(argv, { root, ...quiet })).toBe(0)
    expect(readFileSync(file, 'utf8')).toBe(build({ root, dartOut: file, write: false }).dart)
    expect(main(['--check', ...argv], { root, ...quiet })).toBe(0)

    writeFileSync(file, '// edited')
    expect(check({ root, dartOut: file })).toEqual([file])
    expect(main(['--check', ...argv], { root, ...quiet })).toBe(1)
    expect(readFileSync(file, 'utf8')).toBe('// edited')
  })

  it('without --dart it makes none, and a source Dart cannot take still builds the css', () => {
    const root = tempDir()
    const json = source({
      semantic: { x: { y: { $value: 'clamp(1px, 2vw, 3px)', $type: 'dimension' } } },
    })
    writeFileSync(join(root, 'tokens.json'), JSON.stringify(json))
    expect(build({ root }).dart).toBeNull()
    expect(() => build({ root, cssOut: 'other.css', dartOut: 'x.dart' })).toThrow()
    expect(existsSync(join(root, 'other.css'))).toBe(false)
  })
})

it('the committed tokens.json can be written as Dart', () => {
  const { dart } = build({ dartOut: 'unused.dart', write: false })
  expect(dart).toContain('static const fieldHeight = 44.0;')
  expect(dart).toContain('buttonQuietHoverBg: Color(0xFFEAEAEA)')
})
