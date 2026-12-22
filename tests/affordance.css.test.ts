/// <reference types="node" />
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { REPO } from './support/loadWorkspaces'

/*
 * 눌리는 것은 한눈에 눌리는 것으로 보인다 — 쉬는 상태에서도 테두리나 채움이 있고(글자만 있는 버튼 금지) 목표는 44px 이상이며,
 * hover · focus 가 다르게 보인다(원칙: docs/ui-catalog.md 맨 위). 스타일 파일을 읽어 단정한다.
 * 정말 인라인 링크여야 하는 것은 밑줄 + 링크색. 눌리는 요소를 더하면 아래 표에 한 줄 더한다.
 * 이 레포에서 찍은 프로젝트는 패키지를 골라 가므로, 패키지 폴더가 없는 줄은 건너뛴다(폴더가 있는데 파일이 없으면 실패 — 이름을 바꾸면 알려야 한다).
 * 참조 앱의 링크 부품(TextLink · LinkCard · LinkButton)은 apps 쪽 affordance.test.ts 가 맡는다.
 */
const css = (path: string) => readFileSync(join(REPO, path), 'utf8')
const has = (dir: string) => existsSync(join(REPO, dir))

/** `selector { … }` 의 본문(여러 규칙이면 이어 붙인다). 미디어 쿼리 안은 `within` 으로 */
function body(selector: string, within: string): string {
  const escaped = selector.replace(/[.[\]()':>*+~^$|\\]/g, '\\$&')
  const rules = [...within.matchAll(new RegExp(`(?:^|\\n)\\s*${escaped}\\s*\\{([^}]*)\\}`, 'g'))]
  return rules.map((m) => m[1]).join('\n')
}
const value = (text: string, property: string) =>
  text.match(new RegExp(`(?:^|[\\s;])${property}:\\s*([^;]+);`))?.[1].trim()
const px = (text: string | undefined) => Number(text?.replace('px', ''))
// 높이를 토큰 변수로 쓰면 tokens.css 의 기본값(첫 선언)으로 푼다
const tokensCss = css('packages/tokens/tokens.css')
const token = (ref: string | undefined): string | undefined => {
  const name = ref?.match(/^var\((--[\w-]+)\)$/)?.[1]
  if (!name) return ref
  return token(value(tokensCss, name))
}
const visible = (v: string | undefined) => v !== undefined && v !== 'transparent'

type Row = {
  name: string
  /** 이 패키지 폴더가 없으면(찍힌 프로젝트가 안 가져갔다) 건너뛴다 */
  dir: string
  file: string
  /** 쉬는 상태의 규칙 */
  base: string
  /** 마우스에서의 최소 높이(기본 44) — 작은 단추 모양인 줄 끝 링크는 32, 거친 포인터에서는 늘 44 */
  restMin?: number
}

const ROWS: Row[] = [
  {
    name: 'NotificationBell',
    dir: 'packages/notifications',
    file: 'packages/notifications/src/NotificationBell.module.css',
    base: '.bell',
  },
  {
    name: 'SeatMap seat',
    dir: 'packages/booking',
    file: 'packages/booking/src/SeatMap.module.css',
    base: '.seat',
  },
  {
    name: 'VideoPlayer play button',
    dir: 'packages/video',
    file: 'packages/video/src/VideoPlayer.module.css',
    base: '.play',
  },
  {
    name: 'VideoPlayer quality chip',
    dir: 'packages/video',
    file: 'packages/video/src/VideoPlayer.module.css',
    base: '.chip',
  },
  {
    name: 'MiniPlayer button',
    dir: 'packages/video',
    file: 'packages/video/src/MiniPlayer.module.css',
    base: '.button',
  },
  {
    name: 'VideoPlayer quality menu item',
    dir: 'packages/video',
    file: 'packages/video/src/VideoPlayer.module.css',
    base: '.menuItem',
  },
  {
    name: 'rewards admin row link',
    dir: 'packages/rewards',
    file: 'packages/rewards/src/admin/shared.module.css',
    base: '.actionLink',
    restMin: 32,
  },
  {
    name: 'two-factor "open in the app" link',
    dir: 'packages/auth',
    file: 'packages/auth/src/mfa/TwoFactorSection.module.css',
    base: '.openInApp',
  },
  {
    name: 'ThemeToggle',
    dir: 'packages/theme',
    file: 'packages/theme/src/ThemeToggle.module.css',
    base: '.toggle',
  },
]

describe.each(ROWS.filter((r) => has(r.dir)))('$name affordance', (row) => {
  const rest = body(row.base, css(row.file))

  it('is a bordered box (a visible solid border), at least 44px tall, with a pointer', () => {
    expect(value(rest, 'border')).toMatch(/solid/)
    expect(value(rest, 'border')).not.toMatch(/transparent/)
    expect(px(token(value(rest, 'min-height') ?? value(rest, 'height')))).toBeGreaterThanOrEqual(
      row.restMin ?? 44,
    )
    const coarse = css(row.file).split('@media (pointer: coarse)')[1]
    const touch = coarse === undefined ? rest : body(row.base, coarse) || rest
    expect(px(token(value(touch, 'min-height') ?? value(touch, 'height')))).toBeGreaterThanOrEqual(
      44,
    )
    expect(value(rest, 'cursor')).toBe('pointer')
  })
})

describe.skipIf(!has('packages/ui'))('Button affordance', () => {
  const button = css('packages/ui/src/Button/Button.module.css')
  const FILLED_OR_OUTLINED = ['primary', 'secondary', 'ghost', 'danger'] as const

  it.each(FILLED_OR_OUTLINED)('%s has a visible border or fill while resting', (variant) => {
    const rule = body(`.button[data-variant='${variant}']`, button)
    const border = value(rule, 'border-color')
    const background = value(rule, 'background')
    expect(
      visible(border) || visible(background),
      `${variant}: border=${border} background=${background}`,
    ).toBe(true)
  })

  it('the link variant is for inline links: underlined, in the link colour, and not boxed', () => {
    const rule = body(`.button[data-variant='link']`, button)
    expect(value(rule, 'text-decoration')).toMatch(/underline/)
    expect(value(rule, 'color')).toBe('var(--teal)')
  })

  // 높이는 토큰 변수다 — 기본값은 tokens.css 에서 푼다
  const height = (text: string) => px(token(value(text, 'min-height')))

  it('heights: 36px md and 32px sm with a mouse, both 44px on coarse pointers', () => {
    expect(height(body('.button', button))).toBe(36)
    expect(height(body(`.button[data-size='sm']`, button))).toBe(32)
    const coarse = button.slice(button.indexOf('@media (pointer: coarse)'))
    expect(height(body('.button', coarse))).toBeGreaterThanOrEqual(44)
    expect(height(body(`.button[data-size='sm']`, coarse))).toBeGreaterThanOrEqual(44)
  })

  it('secondary rests on a soft fill with a light border, lighter in weight than a heading', () => {
    expect(value(tokensCss, '--button-secondary-bg')).toBe('var(--surface-muted)')
    expect(value(tokensCss, '--button-secondary-border')).toBe('var(--border)')
    expect(value(body('.button', button), 'font-weight')).toBe('600')
    expect(button).toContain('@media (prefers-reduced-motion: reduce)')
    // 링은 바로 뜬다 — outline 은 transition 에 넣지 않는다
    expect(value(body('.button', button), 'transition')).not.toMatch(/outline|all/)
  })

  // ⋯ 아이콘 단추만 「쉬는 상태에서 테두리 · 채움」의 예외다 — 아이콘 자체가 눌리는 단서이고, 표 줄마다 상자가 반복되면 무겁다
  // (Linear · GitHub · Stripe 의 줄 동작). 대신 hover · 열림 · focus 에 바탕이 깔리고 터치 누름 영역은 44px 다.
  // 글자 등을 넣은 `trigger` 단추는 예외가 아니다 — 글자만 있는 버튼 금지
  describe('RowMenu', () => {
    const menu = css('packages/ui/src/RowMenu/RowMenu.module.css')
    const [mouse, coarse = ''] = menu.split('@media (pointer: coarse)')
    const icon = ".button[data-variant='icon']"

    it('a custom trigger stays a bordered box, as tall as a Button', () => {
      const rest = body('.button', mouse)
      expect(value(rest, 'border')).toMatch(/solid/)
      expect(height(rest)).toBe(36)
      expect(height(body('.button', coarse))).toBeGreaterThanOrEqual(44)
      expect(value(rest, 'cursor')).toBe('pointer')
    })

    it('the ⋯ button rests as a 32px muted icon without border or fill', () => {
      const rest = body(icon, mouse)
      expect(value(rest, 'border')).toBe('0')
      expect(value(rest, 'background')).toBe('transparent')
      expect(value(rest, 'color')).toBe('var(--text-muted)')
      expect(height(rest)).toBe(32)
      expect(px(token(value(rest, 'min-width')))).toBe(32)
      // 좌우 안여백이 있으면 틀 안(28px)에서 정사각이 깨진다
      expect(value(rest, 'padding')).toBe('0')
    })

    it('sits vertically centred next to taller buttons in the same row', () => {
      const root = body('.root', mouse)
      expect(value(root, 'display')).toBe('inline-flex')
      expect(value(root, 'align-items')).toBe('center')
    })

    it('hover, open and focus-visible put a fill under it and darken the icon', () => {
      const rule = mouse.match(/([^{}]*\[data-variant='icon'\]:hover[^{]*)\{([^}]*)\}/)
      expect(rule?.[1]).toContain(`${icon}[aria-expanded='true']`)
      expect(rule?.[1]).toContain(`${icon}:focus-visible`)
      expect(value(rule?.[2] ?? '', 'background')).toBe('var(--button-quiet-hover-bg)')
      expect(value(rule?.[2] ?? '', 'color')).toBe('var(--text-strong)')
    })

    it('on coarse pointers an invisible extension makes the press area the touch height', () => {
      const hit = body(`${icon}::before`, coarse)
      expect(value(hit, 'content')).toBe("''")
      expect(value(hit, 'position')).toBe('absolute')
      expect(value(hit, 'inset')).toBe(
        'calc((var(--button-height-menu) - var(--button-height-touch)) / 2)',
      )
      expect(value(body(icon, mouse), 'position')).toBe('relative')
      // 넓힌 만큼 좌우 자리도 비운다 — 안 그러면 옆 단추(틈 4px)의 누름 영역을 덮는다
      expect(value(body(icon, coarse), 'margin-inline')).toBe(
        'calc((var(--button-height-touch) - var(--button-height-menu)) / 2)',
      )
    })
  })

  it('the compact heights stay inside AdminShell: 32/28px with a mouse, 44px on coarse pointers', () => {
    // 덮기는 tokens.json 의 scope 가 만든 `[data-admin-shell]` 블록이고, AdminShell 은 그 속성만 단다
    expect(css('packages/ui/src/AdminShell/AdminShell.tsx')).toContain('data-admin-shell')
    const coarseAt = tokensCss.indexOf('@media (pointer: coarse)')
    const mouse = body('[data-admin-shell]', tokensCss.slice(0, coarseAt))
    const touch = body('[data-admin-shell]', tokensCss.slice(coarseAt))
    const compact = {
      '--button-height': '32px',
      '--button-height-sm': '28px',
      '--button-height-menu': '28px',
      '--field-height': '32px',
    }
    for (const [name, size] of Object.entries(compact)) {
      expect(token(value(mouse, name)), name).toBe(size)
      // ⋯ 는 터치에서도 보이는 크기가 같다 — 누르는 영역만 넓힌다(아래 RowMenu)
      if (name !== '--button-height-menu')
        expect(token(value(touch, name)), `${name} (coarse)`).toBe('44px')
    }
    expect(value(touch, '--button-height-menu')).toBeUndefined()
  })

  it('a FilterBar button is as tall as the fields with a mouse, and 44px on coarse pointers', () => {
    const bar = css('packages/ui/src/FilterBar/FilterBar.module.css')
    const coarse = bar.split('@media (pointer: coarse)')[1] ?? ''
    expect(value(body('.controls > button', bar.split('@media')[0]), 'min-height')).toBe(
      'var(--field-height)',
    )
    expect(height(body('.controls > button', coarse))).toBeGreaterThanOrEqual(44)
  })

  it('tables are compact only inside AdminShell', () => {
    const [component, scoped] = [
      body('[data-theme]', tokensCss),
      body('[data-admin-shell]', tokensCss),
    ]
    expect(value(component, '--table-cell-pad-y')).toBe('var(--space-md)')
    expect(value(scoped, '--table-cell-pad-y')).toBe('var(--space-sm)')
  })

  it('every state is distinguishable: hover, active, focus-visible, and a dimmed disabled', () => {
    expect(
      body(
        `.button[data-variant='ghost']:hover:not(:disabled):not([aria-disabled='true'])`,
        button,
      ),
    ).not.toBe('')
    expect(body(".button:active:not(:disabled):not([aria-disabled='true'])", button)).not.toBe('')
    expect(body('.button:focus-visible', button)).toMatch(/outline/)
    expect(value(body('.button:disabled', button), 'opacity')).toBeDefined()
    expect(value(body('.button', button), 'cursor')).toBe('pointer')
    expect(value(body('.button:disabled', button), 'cursor')).toBe('not-allowed')
  })

  it('aria-disabled looks disabled like :disabled, and hover / active effects skip it', () => {
    expect(value(body(".button[aria-disabled='true']", button), 'cursor')).toBe('not-allowed')
    expect(value(body(".button[aria-disabled='true']", button), 'opacity')).toBeDefined()
    for (const line of button.split('\n').filter((l) => /:(hover|active)/.test(l)))
      expect(line, line).toContain(":not([aria-disabled='true'])")
  })

  it('a collapsible section header is a bordered box with a chevron and a 44px target', () => {
    const toggle = body('.toggle', css('packages/ui/src/SectionCard/SectionCard.module.css'))
    expect(value(toggle, 'border')).toMatch(/solid/)
    expect(px(value(toggle, 'min-height'))).toBeGreaterThanOrEqual(44)
    expect(value(toggle, 'cursor')).toBe('pointer')
    expect(css('packages/ui/src/SectionCard/SectionCard.tsx')).toContain('styles.chevron')
  })

  it('header navigation links and the page back link are not plain text', () => {
    const shell = css('packages/ui/src/AppShell/AppShell.module.css')
    expect(body('.nav a:hover', shell)).toMatch(/background/)
    expect(body('.nav a:active', shell)).toMatch(/background/)
    const current = body(".nav a[aria-current='page']", shell) // 지금 위치는 색만이 아니다
    expect(value(current, 'font-weight')).toBe('750')
    expect(current).toMatch(/box-shadow/)
    expect(value(body('.nav a', shell), 'min-height')).toBeDefined()
    expect(
      value(
        body('.back a', css('packages/ui/src/PageHeader/PageHeader.module.css')),
        'text-decoration',
      ),
    ).toMatch(/underline/)
  })

  // 아이콘 단추 · 작은 조작: 쉬는 상태에서 테두리 + 44px
  const small: Array<[string, string, string]> = [
    ['CopyButton', 'CopyButton', '.button'],
    ['SectionIndex', 'SectionIndex', '.link'],
    // RowMenu 의 높이는 토큰 변수라 위 「RowMenu」 가 본다
    ['Dialog close', 'Dialog', '.close'],
    ['Pagination', 'Pagination', '.button'],
    ['Tabs', 'Tabs', '.tab'],
  ]
  it.each(small)('%s is a 44px target (boxed at rest, except tabs)', (_name, dir, selector) => {
    const rule = body(selector, css(`packages/ui/src/${dir}/${dir}.module.css`))
    expect(px(value(rule, 'min-height') ?? value(rule, 'height'))).toBeGreaterThanOrEqual(44)
    if (selector !== '.tab') {
      const border = value(rule, 'border')
      expect(border, 'has a visible border').toMatch(/solid/)
      expect(border).not.toMatch(/transparent/)
    }
  })
})

describe.skipIf(!has('packages/ui'))('design system defaults (Hallmark audit)', () => {
  it('links and bare buttons get an instant accent focus ring from base.css', () => {
    const ring = body(':where(a, button, summary):focus-visible', css('packages/ui/src/base.css'))
    expect(value(ring, 'outline')).toBe('2px solid var(--teal)')
  })

  it('a table inside a SectionCard draws no second card (no border, fill or head band)', () => {
    const table = css('packages/ui/src/Table/Table.module.css')
    const frame = body(':global([data-card-body]) .scroll', table)
    expect(value(frame, 'border')).toBe('0')
    expect(value(frame, 'background')).toBe('transparent')
    expect(value(body(':global([data-card-body]) .table thead th', table), 'background')).toBe(
      'transparent',
    )
    expect(css('packages/ui/src/SectionCard/SectionCard.tsx')).toContain('data-card-body')
  })

  it('table head labels are quieter than the row titles', () => {
    const head = body('.table thead th', css('packages/ui/src/Table/Table.module.css'))
    expect(value(head, 'font-weight')).toBe('600')
  })
})

describe.skipIf(!has('packages/ui'))('IconToggle affordance', () => {
  // 보이는 트랙은 64×32 · 52×26 그대로 두고, 투명한 진짜 입력이 위아래로 넓어져 누르는 자리를 채운다 — md 44px, sm 36px(거친 포인터 44px)
  const toggle = css('packages/ui/src/IconToggle/IconToggle.module.css')

  it('the input that takes the press is at least 44px tall on md, 36px on sm (44px on coarse pointers)', () => {
    expect(px(value(body('.input', toggle), 'min-height'))).toBeGreaterThanOrEqual(44)
    const sm = body(`.root[data-size='sm'] .input`, toggle)
    expect(px(value(sm, 'min-height'))).toBeGreaterThanOrEqual(36)
    const coarse = toggle.slice(toggle.indexOf('@media (pointer: coarse)'))
    expect(
      px(value(body(`.root[data-size='sm'] .input`, coarse), 'min-height')),
    ).toBeGreaterThanOrEqual(44)
  })

  it('colours come from part tokens (--switch-* · --icon-toggle-*), not borrowed ones', () => {
    expect(toggle).not.toMatch(/var\(--(amber|border-strong|qr-bg|qr-fg|device-bezel|on-inverse)\)/)
  })
})

describe.skipIf(!has('packages/ui'))('ChoiceGroup affordance', () => {
  // 선택 묶음도 눌리는 것이다 — 고른 것은 색만이 아니라 테두리 · 바탕 · 안쪽 선으로 분명하고, 안 고른 칸의 hover 는 고른 칸과 다르며, 잠긴 것은 흐려진다
  const choice = css('packages/ui/src/ChoiceGroup/ChoiceGroup.module.css')
  const rule = (selector: RegExp) => choice.match(selector)?.[1] ?? ''

  it('is at least 44px tall at rest', () => {
    const base = rule(/\.choice\s*\{([^}]*)\}/)
    expect(Number(base.match(/min-height:\s*(\d+)px/)?.[1])).toBeGreaterThanOrEqual(44)
  })

  it('the chosen one changes border, fill and weight — beyond colour alone', () => {
    const chosen = rule(/\.choice\[aria-checked='true'\]\s*\{([^}]*)\}/)
    // 고른 칸의 색은 부품 토큰(--choice-selected-*) — 기본값이 강조색(--teal · --teal-wash)이다
    expect(chosen).toMatch(/border-color:\s*var\(--choice-selected-border\)/)
    expect(chosen).toMatch(/background:\s*var\(--choice-selected-bg\)/)
    expect(chosen).toMatch(/box-shadow:\s*inset/)
  })

  it('hovering one that is not chosen never makes it look chosen (no teal border, no teal fill, no inner line)', () => {
    const hover = rule(
      /\.choice[^{]*:hover[^{]*:not\(\[aria-checked='true'\]\)[^{]*\{([^}]*)\}|\.choice[^{]*:not\(\[aria-checked='true'\]\)[^{]*:hover[^{]*\{([^}]*)\}/,
    )
    expect(hover, 'a hover rule for the choices that are not chosen').not.toBe('')
    expect(hover).not.toMatch(/--teal|--choice-selected/)
    expect(hover).not.toMatch(/box-shadow/)
    expect(hover).toMatch(/border-color:/)
  })

  it('a locked group looks locked', () => {
    expect(choice).toMatch(/\[aria-disabled='true'\]/)
  })
})
