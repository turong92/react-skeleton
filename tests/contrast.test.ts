import { expandVars, over, parseColor, contrast, themeVars } from '@skeleton/tokens'
import { build } from '@skeleton/tokens/build'
import { describe, expect, it } from 'vitest'
import { loadWorkspaces } from './support/loadWorkspaces'

/*
 * 앱이 실제로 쓰는 글자색 / 바탕색 짝 — 라이트 · 다크(와 시스템 다크) 모두 WCAG AA.
 * 본문 글자 4.5:1 · 큰 글자 · UI 경계(포커스 윤곽 등) 3:1. 새 화면이 새 짝을 쓰면 여기에 한 줄 더한다.
 * 장식용 선(--border · --border-strong)은 대비 대상이 아니다 — 입력칸 경계로 글자 대비처럼 지켜야 하는 곳이 생기면 짝을 더한다.
 */
type Pair = { fg: string; bg: string; min: number; use: string }

const BODY = 4.5
const UI = 3

const PAIRS: Pair[] = [
  // 본문
  ...['--bg', '--surface', '--surface-alt', '--surface-muted', '--surface-sunken'].map(
    (bg): Pair => ({ fg: '--text', bg, min: BODY, use: 'body text' }),
  ),
  ...['--bg', '--surface', '--surface-alt', '--surface-muted', '--surface-sunken', '--code-bg'].map(
    (bg): Pair => ({ fg: '--text-strong', bg, min: BODY, use: 'headings, code, pre' }),
  ),
  ...['--bg', '--surface', '--surface-alt', '--surface-muted', '--header-bg'].map(
    (bg): Pair => ({ fg: '--text-muted', bg, min: BODY, use: 'secondary text' }),
  ),
  { fg: '--text', bg: '--header-bg', min: BODY, use: 'header links' },
  // 강조 띠(앱의 안내 띠 — 강조색 바탕 위의 본문 · 제목)
  ...['--text', '--text-strong'].map(
    (fg): Pair => ({ fg, bg: '--teal-soft', min: BODY, use: 'text on the accent callout band' }),
  ),
  // 눌리는 것의 hover · active 바탕(Button · SectionCard 토글 · 헤더 내비)
  ...['--teal-wash', '--teal-soft'].map(
    (bg): Pair => ({ fg: '--text-strong', bg, min: BODY, use: 'pressable hover / active surface' }),
  ),
  { fg: '--on-inverse', bg: '--text-strong', min: BODY, use: 'primary button while pressed' },
  // 상태 글자
  ...['--bg', '--surface', '--surface-alt', '--teal-soft', '--code-bg'].map(
    (bg): Pair => ({ fg: '--teal', bg, min: BODY, use: 'accent text / pills' }),
  ),
  ...['--bg', '--surface', '--amber-soft', '--code-bg'].map(
    (bg): Pair => ({ fg: '--amber', bg, min: BODY, use: 'warning text / pills' }),
  ),
  { fg: '--amber', bg: '--card-bg', min: BODY, use: 'warning number on a card' },
  ...['--bg', '--surface', '--red-soft', '--code-bg'].map(
    (bg): Pair => ({ fg: '--red', bg, min: BODY, use: 'error text / pills' }),
  ),
  { fg: '--text-strong', bg: '--red-soft', min: BODY, use: 'error boundary message' },
  // 반전 버튼(.action-button, 브랜드 마크) · 호버 때 강조색 바탕
  { fg: '--on-inverse', bg: '--inverse', min: BODY, use: 'inverse button / brand mark' },
  { fg: '--on-inverse', bg: '--teal', min: BODY, use: 'inverse button hover' },
  {
    fg: '--inverse',
    bg: '--on-inverse',
    min: BODY,
    use: 'button on an inverse band (the inverse of the pair above)',
  },
  { fg: '--inverse', bg: '--surface-muted', min: BODY, use: 'button on an inverse band, hover' },
  { fg: '--on-inverse', bg: '--red', min: BODY, use: 'notification badge' },
  // 부품 토큰(component) — 바탕을 바꾸는 손잡이와 그 위 글자. 프로젝트가 값을 바꾸면 여기서 대비가 잡힌다
  { fg: '--button-primary-fg', bg: '--button-primary-bg', min: BODY, use: 'primary button' },
  {
    fg: '--button-primary-fg',
    bg: '--button-primary-hover-bg',
    min: BODY,
    use: 'primary button hover',
  },
  { fg: '--text-strong', bg: '--button-secondary-bg', min: BODY, use: 'secondary button' },
  { fg: '--text-strong', bg: '--button-hover-wash', min: BODY, use: 'secondary button hover' },
  ...['--button-secondary-bg', '--button-hover-wash'].map(
    (bg): Pair => ({
      fg: '--teal',
      bg,
      min: BODY,
      use: 'accent text on a button-like part (hover)',
    }),
  ),
  { fg: '--tooltip-fg', bg: '--tooltip-bg', min: BODY, use: 'tooltip' },
  ...['--card-bg', '--overlay-bg', '--field-bg'].map(
    (bg): Pair => ({ fg: '--text', bg, min: BODY, use: 'text on a component surface' }),
  ),
  { fg: '--text', bg: '--shell-bg', min: BODY, use: 'header links' },
  // 부품이 바탕을 깔고 그 위에 의미 글자색을 얹는 곳(바탕 손잡이를 바꿔도 글자가 읽혀야 한다)
  ...[
    '--field-bg',
    '--field-disabled-bg',
    '--choice-selected-bg',
    '--shell-nav-active-bg',
    '--button-quiet-hover-bg',
  ].map(
    (bg): Pair => ({
      fg: '--text-strong',
      bg,
      min: BODY,
      use: 'text on a component surface (input · selected choice · current nav link · quiet hover)',
    }),
  ),
  { fg: '--text-muted', bg: '--field-bg', min: BODY, use: 'input placeholder' },
  { fg: '--text-muted', bg: '--overlay-bg', min: BODY, use: 'combobox message · disabled option' },
  { fg: '--teal', bg: '--choice-selected-bg', min: BODY, use: 'selected choice check mark' },
  // IconToggle — 노브 위 그림(기본 tone 은 Switch 손잡이 위, duo 는 흰 노브 위)과 duo 노브 · 꺼진 트랙의 경계
  { fg: '--text-muted', bg: '--switch-thumb', min: UI, use: 'IconToggle icon (off)' },
  { fg: '--teal', bg: '--switch-thumb', min: UI, use: 'IconToggle icon (on)' },
  {
    fg: '--icon-toggle-duo-ink',
    bg: '--icon-toggle-duo-knob',
    min: UI,
    use: 'IconToggle duo icon',
  },
  {
    fg: '--icon-toggle-duo-knob',
    bg: '--icon-toggle-duo-track',
    min: UI,
    use: 'IconToggle duo knob vs night track',
  },
  // 2단계 인증 QR - 테마와 상관없이 같은 흰 바탕 · 어두운 모듈
  { fg: '--qr-fg', bg: '--qr-bg', min: BODY, use: 'two-factor QR code' },
  // 어드민 틀 · 표 머리
  { fg: '--admin-shell-rail-text', bg: '--admin-shell-rail-bg', min: BODY, use: 'admin menu' },
  { fg: '--admin-shell-rail-muted', bg: '--admin-shell-rail-bg', min: BODY, use: 'menu group' },
  {
    fg: '--admin-shell-rail-active-mark',
    bg: '--admin-shell-rail-active-bg',
    min: BODY,
    use: 'current admin menu item',
  },
  { fg: '--text-muted', bg: '--table-head-bg', min: BODY, use: 'table column headers' },
  // 입력칸 경계는 보여야 한다(3:1)
  { fg: '--field-border', bg: '--field-bg', min: UI, use: 'input boundary' },
  { fg: '--field-border', bg: '--bg', min: UI, use: 'input boundary on the page' },
  // 어드민 틀 안의 --teal-soft(surface 에 섞은 불투명 색) 위 글자
  ...['--teal', '--text-strong'].map(
    (fg): Pair => ({
      fg,
      bg: '--admin-shell-accent-soft',
      min: BODY,
      use: 'accent text / pills inside the admin shell',
    }),
  ),
  // UI 경계 · 포커스
  { fg: '--teal', bg: '--surface', min: UI, use: 'focus border' },
  { fg: '--teal', bg: '--bg', min: UI, use: 'focus border' },
  { fg: '--red', bg: '--red-soft', min: UI, use: 'error boundary border colour vs fill' },
]

const GENERATED = 'packages/tokens/tokens.css' // 색을 정의하는 곳이라 사용처 검사에서 뺀다
const css = build({ write: false }).css
const themes = [
  { label: 'light', vars: themeVars(css, 'light') },
  { label: 'dark', vars: themeVars(css, 'dark') },
  { label: 'dark (system)', vars: themeVars(css, 'dark', { system: true }) },
]

function colorOf(
  vars: Map<string, string>,
  name: string,
  backdrop?: ReturnType<typeof parseColor>,
) {
  const value = vars.get(name)
  if (value === undefined) throw new Error(`${name} is not defined`)
  const color = parseColor(expandVars(vars, value))
  return color.a < 1 && backdrop ? over(color, backdrop) : color
}

describe.each(themes)('WCAG AA pairs — $label', ({ vars }) => {
  it.each(PAIRS)('$fg on $bg ≥ $min ($use)', ({ fg, bg, min }) => {
    const page = colorOf(vars, '--bg')
    const ratio = contrast(colorOf(vars, fg, page), colorOf(vars, bg, page))
    expect(ratio, `${fg} on ${bg}`).toBeGreaterThanOrEqual(min)
  })
})

describe('the pair list covers what the CSS actually uses', () => {
  const screenCss = loadWorkspaces().flatMap((ws) =>
    ws.files
      .filter((f) => f.path.endsWith('.css') && `${ws.dir}/${f.path}` !== GENERATED)
      .map((f) => ({ file: `${ws.dir}/${f.path}`, text: f.text })),
  )

  it('scans some CSS (the check below is not looking at an empty list)', () => {
    expect(screenCss.length).toBeGreaterThan(0)
  })

  it('every component colour token named *-bg is the background of at least one pair', () => {
    const NO_TEXT = new Set(['--skeleton-bg']) // 로딩 자리 막대 — 글자가 얹히지 않는다
    const listed = new Set(PAIRS.map((p) => p.bg))
    const unlisted = build({ write: false })
      .tokens.filter((t) => t.layer === 'component' && t.cssName.endsWith('-bg'))
      .map((t) => t.cssName)
      .filter((name) => !listed.has(name) && !NO_TEXT.has(name))
    expect(unlisted).toEqual([])
  })

  it('every semantic colour used as a `color:` anywhere in apps or packages appears in the pair list', () => {
    const listed = new Set(PAIRS.map((p) => p.fg))
    const unlisted = screenCss.flatMap(({ file, text }) =>
      [...text.matchAll(/(?<![-\w])color:\s*var\((--[\w-]+)\)/g)]
        .map((m) => m[1])
        .filter((name) => !listed.has(name))
        .map((name) => `${name} (${file})`),
    )
    expect(unlisted).toEqual([])
  })
})
