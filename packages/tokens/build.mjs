// 디자인 토큰 생성기 — 정본 tokens.json → tokens.css (+ 선택: 문서의 표 구역 · Flutter 용 Dart 파일).
// 의존성 없음(node 만). 사용: `pnpm tokens`(쓰기) · `pnpm tokens:check`(쓰지 않고 비교, 어긋나면 1).
// 경로는 모두 옵션 — root(기본: 이 패키지 폴더) 기준 상대 경로: --source · --css · --doc · --dart(뒤의 둘은 없으면 건드리지 않는다).
// 모르는 인자는 사용법을 찍고 2 — 아무것도 쓰지 않는다. 테스트는 build({ write: false }) · main(argv, { root }) 로 부른다.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve as resolvePath } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const ROOT = dirname(fileURLToPath(import.meta.url))
const SOURCE = 'tokens.json'
const CSS_OUT = 'tokens.css'
const DOC_START = '<!-- tokens:start -->'
const DOC_END = '<!-- tokens:end -->'
/** 정본의 확장 키 — `$extensions.skeleton`. 프로젝트가 이름을 바꾸려면 여기 한 줄(과 tokens.json) */
const EXT = 'skeleton'
const REF = /\{([^{}]+)\}/g

/*
 * 테마 목록 — 정본 맨 위 `$extensions.skeleton.themes`(없으면 light · dark). 첫 테마가 기본: 의미 토큰의 `$value` 가
 * 그 값이고 `:root` 블록이 된다. 나머지 테마는 의미 토큰의 `$extensions.skeleton.<이름>` 값만 덮는
 * `html[data-theme='<이름>']` 블록. `system: true` 인 테마(하나까지)는 `@media (prefers-color-scheme: <colorScheme>)`
 * 안에서 data-theme 가 없거나 `system` 일 때도 같은 값을 쓴다 — OS 설정을 새로 고침 없이, CSS 만으로 따라간다.
 */
const DEFAULT_THEMES = [
  { name: 'light', colorScheme: 'light' },
  { name: 'dark', colorScheme: 'dark', system: true },
]
const themeAttr = (name) => `[data-theme='${name}']`

function readThemes(json) {
  const themes = json?.$extensions?.[EXT]?.themes ?? DEFAULT_THEMES
  if (!Array.isArray(themes) || themes.length === 0) throw new Error('themes list is empty')
  const names = new Set()
  for (const theme of themes) {
    if (!/^[a-z][a-z0-9-]*$/.test(theme?.name ?? ''))
      throw new Error(
        `theme name must be lowercase letters, digits, "-": ${JSON.stringify(theme?.name)}`,
      )
    if (theme.name === 'system')
      throw new Error('theme name "system" is reserved for "follow the OS"')
    if (names.has(theme.name)) throw new Error(`duplicate theme name: ${theme.name}`)
    if (!['light', 'dark'].includes(theme.colorScheme))
      throw new Error(`${theme.name}: colorScheme must be light | dark (form controls, scrollbars)`)
    names.add(theme.name)
  }
  if (themes[0].system) throw new Error(`${themes[0].name}: the default theme cannot be system`)
  if (themes.filter((t) => t.system).length > 1) throw new Error('at most one system theme')
  return themes.map((t) => ({ title: t.name, ...t, system: Boolean(t.system) }))
}

/*
 * 층은 셋 — 원시(primitive) → 의미(semantic) → 부품(component).
 * 부품 토큰 `component.<부품>.<이름>` 은 부품 CSS 가 쓰는 손잡이(`--<부품>-<이름>`)다. 테마 값을 두지 않는다 —
 * 다크는 참조한 의미 토큰을 따라간다. 원시 토큰은 참조하지 않고, 어떤 값에도 색 날값(#… · rgb() · 이름 색)을 쓰지 않는다.
 * 색($type color)은 의미 · 부품 토큰을 참조하거나 끄기 값(COMPONENT_KEYWORDS)이다. 색 아닌 값(모서리 · 흐림 · 그림자)은
 * 날값도 된다 — 예: `blur(16px) saturate(1.5)` · `9999px`.
 */
const layerOf = (path) =>
  path[0] === 'semantic' ? 'semantic' : path[0] === 'component' ? 'component' : 'primitive'
const COMPONENT_KEYWORDS = new Set(['none', 'transparent'])
const RAW_COLOR = /#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\(/i
/** CSS 이름 색(transparent · currentColor 는 끄기 · 물려받기라 뺀다) — 참조 `{…}` 밖의 낱말만 본다 */
const NAMED_COLORS = new Set(
  'aliceblue antiquewhite aqua aquamarine azure beige bisque black blanchedalmond blue blueviolet brown burlywood cadetblue chartreuse chocolate coral cornflowerblue cornsilk crimson cyan darkblue darkcyan darkgoldenrod darkgray darkgreen darkgrey darkkhaki darkmagenta darkolivegreen darkorange darkorchid darkred darksalmon darkseagreen darkslateblue darkslategray darkslategrey darkturquoise darkviolet deeppink deepskyblue dimgray dimgrey dodgerblue firebrick floralwhite forestgreen fuchsia gainsboro ghostwhite gold goldenrod gray green greenyellow grey honeydew hotpink indianred indigo ivory khaki lavender lavenderblush lawngreen lemonchiffon lightblue lightcoral lightcyan lightgoldenrodyellow lightgray lightgreen lightgrey lightpink lightsalmon lightseagreen lightskyblue lightslategray lightslategrey lightsteelblue lightyellow lime limegreen linen magenta maroon mediumaquamarine mediumblue mediumorchid mediumpurple mediumseagreen mediumslateblue mediumspringgreen mediumturquoise mediumvioletred midnightblue mintcream mistyrose moccasin navajowhite navy oldlace olive olivedrab orange orangered orchid palegoldenrod palegreen paleturquoise palevioletred papayawhip peachpuff peru pink plum powderblue purple rebeccapurple red rosybrown royalblue saddlebrown salmon sandybrown seagreen seashell sienna silver skyblue slateblue slategray slategrey snow springgreen steelblue tan teal thistle tomato turquoise violet wheat white whitesmoke yellow yellowgreen'.split(
    ' ',
  ),
)
const hasRawColor = (raw) =>
  RAW_COLOR.test(raw) ||
  raw
    .replace(REF, ' ')
    .split(/[^a-z]+/i)
    .some((word) => NAMED_COLORS.has(word.toLowerCase()))

function cssNameOf(path) {
  if (layerOf(path) === 'semantic') return `--${path[path.length - 1]}`
  if (layerOf(path) === 'component') return `--${path.slice(1).join('-')}`
  return `--p-${(path[0] === 'color' ? path.slice(1) : path).join('-')}`
}

const refsOf = (raw) => [...raw.matchAll(REF)].map((m) => m[1])

/** 정본 JSON → 토큰 목록(정본 순서). 없는 참조 · 순환 참조 · 이름 겹침 · 모르는 테마 값은 던진다 */
export function resolveTokens(json) {
  const themes = readThemes(json)
  const [base, ...others] = themes
  const otherNames = new Set(others.map((t) => t.name))
  const tokens = []
  const groups = []
  const walk = (node, path, inheritedType) => {
    const type = node.$type ?? inheritedType
    if ('$value' in node) {
      const byTheme = {}
      for (const [key, value] of Object.entries(node.$extensions?.[EXT] ?? {})) {
        if (!otherNames.has(key))
          throw new Error(
            `${path.join('.')}: unknown theme value $extensions.${EXT}.${key} — non-default themes: ${others.map((t) => t.name).join(', ') || '(none)'}`,
          )
        if (layerOf(path) !== 'semantic')
          throw new Error(
            `${path.join('.')}: theme values (${key}) belong on semantic.* tokens only`,
          )
        byTheme[key] = { raw: String(value), references: refsOf(String(value)) }
      }
      tokens.push({
        path: path.join('.'),
        layer: layerOf(path),
        group: path.slice(0, -1).join('.'),
        cssName: cssNameOf(path),
        type,
        raw: String(node.$value),
        description: node.$description ?? '',
        references: refsOf(String(node.$value)),
        byTheme,
      })
      return
    }
    if (path.length === 2 && (path[0] === 'semantic' || path[0] === 'component'))
      groups.push({
        path: path.join('.'),
        title: `${path[0] === 'component' ? 'Component · ' : ''}${node.$extensions?.[EXT]?.title ?? path[1]}`,
        note: node.$description ?? '',
      })
    for (const [key, child] of Object.entries(node)) {
      if (key.startsWith('$')) continue
      if (child === null || typeof child !== 'object')
        throw new Error(`${[...path, key].join('.')}: neither a token nor a group`)
      walk(child, [...path, key], type)
    }
  }
  walk(json, [], undefined)

  const byPath = new Map(tokens.map((t) => [t.path, t]))
  const seen = new Map()
  for (const t of tokens) {
    if (seen.has(t.cssName))
      throw new Error(`css name collision: ${t.cssName} (${seen.get(t.cssName)} · ${t.path})`)
    seen.set(t.cssName, t.path)
    const themeRefs = Object.values(t.byTheme).flatMap((v) => v.references)
    for (const ref of [...t.references, ...themeRefs])
      if (!byPath.has(ref)) throw new Error(`${t.path}: missing reference {${ref}}`)
    if (t.layer === 'component') {
      if (t.path.split('.').length !== 3)
        throw new Error(`${t.path}: component tokens are component.<part>.<name>`)
      for (const ref of t.references)
        if (byPath.get(ref).layer === 'primitive')
          throw new Error(
            `${t.path}: component tokens reference semantic or component tokens, not primitives {${ref}}`,
          )
      if (!t.type)
        throw new Error(
          `${t.path}: component tokens declare $type (color · dimension · shadow · string)`,
        )
      if (hasRawColor(t.raw))
        throw new Error(
          `${t.path}: no raw colours in component tokens — reference a semantic token instead ("${t.raw}")`,
        )
      if (t.type === 'color' && !t.references.length && !COMPONENT_KEYWORDS.has(t.raw.trim()))
        throw new Error(
          `${t.path}: a component colour references a semantic token, or is one of ${[...COMPONENT_KEYWORDS].join(' | ')} — got "${t.raw}"`,
        )
    }
  }

  // 테마마다 따로 푼다 — 그 테마 값이 있는 토큰은 그 값을, 없으면 기본 값(그 참조는 그 테마로 풀린다)을 쓴다
  const resolver = (theme) => {
    const resolved = new Map()
    const raw = (t) => t.byTheme[theme]?.raw ?? t.raw
    const resolve = (t, stack) => {
      if (resolved.has(t.path)) return resolved.get(t.path)
      if (stack.includes(t.path))
        throw new Error(`reference cycle (${theme}): ${[...stack, t.path].join(' → ')}`)
      const value = raw(t).replace(REF, (_, ref) => resolve(byPath.get(ref), [...stack, t.path]))
      resolved.set(t.path, value)
      return value
    }
    return (t) => resolve(t, [])
  }
  const asVar = (raw) => raw.replace(REF, (_, ref) => `var(${byPath.get(ref).cssName})`)
  const resolvers = new Map(themes.map((theme) => [theme.name, resolver(theme.name)]))
  for (const t of tokens) {
    t.value = asVar(t.raw)
    t.resolved = resolvers.get(base.name)(t)
    for (const theme of others) {
      const own = t.byTheme[theme.name]
      t.byTheme[theme.name] = {
        raw: own?.raw ?? null,
        references: own?.references ?? [],
        value: own ? asVar(own.raw) : null,
        resolved: resolvers.get(theme.name)(t),
      }
    }
  }
  return Object.assign(tokens, {
    groups,
    themes,
    coarse: readCoarse(json, byPath),
    scopes: readScopes(json, byPath),
  })
}

/** 「덮을 토큰 경로 → 참조 하나」를 CSS 이름 짝으로 — 원시 · 모르는 토큰은 던진다 */
function overrideRows(values, byPath, fail) {
  return Object.entries(values ?? {}).map(([target, raw]) => {
    const ref = /^\{([^{}]+)\}$/.exec(raw)?.[1]
    for (const path of [target, ref]) {
      const token = byPath.get(path)
      if (!token || token.layer === 'primitive')
        fail(`${target}: "${path ?? raw}" is not a semantic or component token`)
    }
    return [byPath.get(target).cssName, byPath.get(ref).cssName]
  })
}

/*
 * 거친 포인터(터치) 덮기 — `component.<부품>.$extensions.skeleton.coarse = { 덮을 토큰 경로: 참조 하나 }`.
 * 화면 어디서나 적용된다. 범위(아래 scope) 안의 값은 scope.coarse 가 따로 정한다.
 */
function readCoarse(json, byPath) {
  return Object.entries(json.component ?? {}).flatMap(([part, node]) =>
    overrideRows(node?.$extensions?.[EXT]?.coarse, byPath, (why) => {
      throw new Error(`component.${part} coarse: ${why}`)
    }),
  )
}

/*
 * 범위 덮기 — `component.<부품>.$extensions.skeleton.scope = { attribute, set, coarse? }`. 그 부품이 `attribute` 를 단
 * 요소 안에서만 다른 토큰의 값을 바꾼다. set(과 거친 포인터에서 다시 덮는 coarse)은 「덮을 토큰 경로 → 참조 하나」다.
 * 화면 · 부품 CSS 는 `--이름` 을 선언하지 않는다(tests/tokens.wiring.test.ts) — 덮는 곳도 생성물 하나다.
 */
function readScopes(json, byPath) {
  return Object.entries(json.component ?? {}).flatMap(([part, node]) => {
    const scope = node?.$extensions?.[EXT]?.scope
    if (!scope) return []
    const fail = (why) => {
      throw new Error(`component.${part} scope: ${why}`)
    }
    if (!/^data-[a-z][a-z0-9-]*$/.test(scope.attribute ?? ''))
      fail(`attribute must be data-<name>, got ${JSON.stringify(scope.attribute)}`)
    const rows = (values) => overrideRows(values, byPath, fail)
    return [{ attribute: scope.attribute, set: rows(scope.set), coarse: rows(scope.coarse) }]
  })
}

function renderCss(tokens) {
  const [base, ...others] = tokens.themes
  const lines = [
    `/* GENERATED — do not edit; source ${SOURCE}; run \`pnpm tokens\` */`,
    '',
    '/* primitive — screen CSS never uses these directly; semantic tokens reference them (dark steps included) */',
    ':root {',
  ]
  for (const t of tokens.filter((t) => t.layer === 'primitive'))
    lines.push(`  ${t.cssName}: ${t.value};`)
  /** 묶음마다 제목 주석 + 줄 — pick 이 null 인 토큰(그 테마 값 없음)은 건너뛴다 */
  const groupBlock = (pick, indent, layer = 'semantic') => {
    let first = true
    for (const g of tokens.groups.filter((g) => g.path.startsWith(`${layer}.`))) {
      const rows = tokens.filter((t) => t.group === g.path && pick(t) !== null)
      if (!rows.length) continue
      if (!first) lines.push('')
      first = false
      lines.push(`${indent}/* ${g.title} */`)
      for (const t of rows) lines.push(`${indent}${t.cssName}: ${pick(t)};`)
    }
  }
  lines.push(
    '}',
    '',
    `/* semantic — the names screen CSS uses. ${base.title} (default): data-theme absent or "${base.name}".`,
    "   A theme attribute works on any element — a container can show a theme beside the page's — not only <html>.",
    '   Other theme blocks follow and override with the same specificity */',
    `:root,\n${themeAttr(base.name)} {`,
    `  color-scheme: ${base.colorScheme};`,
    '',
  )
  groupBlock((t) => t.value, '  ')
  lines.push('}')
  const themeBody = (theme, indent) => {
    lines.push(`${indent}color-scheme: ${theme.colorScheme};`, '')
    groupBlock((t) => t.byTheme[theme.name].value, indent)
  }
  for (const theme of others) {
    if (!tokens.some((t) => t.byTheme[theme.name].value !== null)) continue
    lines.push(
      '',
      `/* ${theme.title} — data-theme="${theme.name}" (on <html> or any container) */`,
      `${themeAttr(theme.name)} {`,
    )
    themeBody(theme, '  ')
    lines.push('}')
  }
  const system = others.find((t) => t.system)
  if (system && tokens.some((t) => t.byTheme[system.name].value !== null)) {
    // 다른 테마를 고른 화면(data-theme='<그 이름>')은 OS 가 어두워도 덮지 않는다
    const keep = tokens.themes.filter((t) => t !== system).map((t) => `:not(${themeAttr(t.name)})`)
    lines.push(
      '',
      `/* system — data-theme absent or "system" follows the OS (no reload, CSS only). Same values as the ${system.title} block above */`,
      `@media (prefers-color-scheme: ${system.colorScheme}) {`,
      `  :root${keep.join('')} {`,
    )
    themeBody(system, '    ')
    lines.push('  }', '}')
  }
  if (tokens.some((t) => t.layer === 'component')) {
    // 부품 토큰은 의미 토큰을 참조한다. 사용자 지정 속성의 var() 는 선언된 요소에서 풀려 자식에게 상속되므로,
    // 테마 속성이 달린 컨테이너마다 다시 선언해야 그 안의 부품이 그 테마의 값을 받는다
    lines.push(
      '',
      '/* component — the handles component CSS uses (--<part>-<name>). They reference semantic tokens, so',
      '   every theme follows; re-declared on [data-theme] containers so a themed container re-resolves them */',
      ':root,\n[data-theme] {',
    )
    groupBlock((t) => t.value, '  ', 'component')
    lines.push('}')
  }
  const block = (selector, rows, indent) => [
    `${indent}${selector} {`,
    ...rows.map(([name, ref]) => `${indent}  ${name}: var(${ref});`),
    `${indent}}`,
  ]
  // 범위 덮기보다 먼저 — 특정도가 같아 뒤의 범위 값이 이긴다
  if (tokens.coarse.length)
    lines.push(
      '',
      '/* touch — overrides on coarse pointers, everywhere */',
      '@media (pointer: coarse) {',
      ...block(':root,\n  [data-theme]', tokens.coarse, '  '),
      '}',
    )
  for (const { attribute, set, coarse } of tokens.scopes) {
    const scoped = (rows, indent) => block(`[${attribute}]`, rows, indent)
    lines.push('', `/* scope — overrides inside [${attribute}] only */`, ...scoped(set, ''))
    if (coarse.length) lines.push('', '@media (pointer: coarse) {', ...scoped(coarse, '  '), '}')
  }
  return `${lines.join('\n')}\n`
}

const cell = (text) => text.replace(/\|/g, '\\|').replace(/\n/g, ' ')

function refCell(byPath, raw, value) {
  const single = /^\{([^{}]+)\}$/.exec(raw)
  if (single) return `\`${byPath.get(single[1]).cssName}\``
  return `\`${value}\``
}

function renderDocTables(tokens) {
  const byPath = new Map(tokens.map((t) => [t.path, t]))
  const [base, ...others] = tokens.themes
  const titles = [base, ...others].map((t) => t.title)
  const out = [
    DOC_START,
    `<!-- generated region — do not edit by hand. source ${SOURCE}, run \`pnpm tokens\` -->`,
  ]
  for (const g of tokens.groups) {
    out.push(
      '',
      `### ${g.title}`,
      '',
      `| token | ${titles.join(' | ')} | reference | purpose |`,
      `|---|${titles.map(() => '---|').join('')}---|---|`,
    )
    for (const t of tokens.filter((t) => t.group === g.path)) {
      // 기본과 같으면(크기 · 서체 · 테마 무관 값) 「=」
      const themed = others.map((theme) => {
        const resolved = t.byTheme[theme.name].resolved
        return resolved === t.resolved ? '=' : `\`${cell(resolved)}\``
      })
      const refs = [refCell(byPath, t.raw, t.value)]
      for (const theme of others) {
        const own = t.byTheme[theme.name]
        if (own.raw !== null) refs.push(`${theme.title} ${refCell(byPath, own.raw, own.value)}`)
      }
      out.push(
        `| \`${t.cssName}\` | \`${cell(t.resolved)}\` | ${themed.map((v) => `${v} | `).join('')}${cell(refs.join(' · '))} | ${cell(t.description)} |`,
      )
    }
    if (g.note) out.push('', g.note)
  }
  out.push(
    '',
    '### Primitive palette (`--p-*`)',
    '',
    'Values the semantic tokens reference. Never use these directly in screen CSS or components.',
    '',
    '| token | value | description |',
    '|---|---|---|',
  )
  for (const t of tokens.filter((t) => t.layer === 'primitive'))
    out.push(`| \`${t.cssName}\` | \`${cell(t.value)}\` | ${cell(t.description)} |`)
  out.push(DOC_END)
  return out.join('\n')
}

function renderDoc(doc, tokens, docPath) {
  const start = doc.indexOf(DOC_START)
  const end = doc.indexOf(DOC_END)
  if (start < 0 || end < start)
    throw new Error(`${docPath}: ${DOC_START} … ${DOC_END} markers missing`)
  return doc.slice(0, start) + renderDocTables(tokens) + doc.slice(end + DOC_END.length)
}

/*
 * Flutter 용 Dart — 의미 · 부품 토큰을 웹 변수 이름의 camelCase 로 낸다(--text-strong → textStrong). 원시는 웹처럼 화면이
 * 직접 쓰지 않으므로 내지 않는다. 색은 테마마다 SkeletonPalette 하나, 크기 · 줄 높이는 SkeletonTokens 상수.
 * CSS 에만 뜻이 있는 종류(DART_SKIPPED)는 파일 끝에 이름을 남기고, 그 밖에 모르는 종류 · 꼴은 던진다.
 */
const DART_SKIPPED = new Set(['shadow', 'fontFamily', 'string'])
/** Dart 예약어 + 생성한 클래스가 이미 쓰는 이름 */
const DART_RESERVED = new Set(
  'assert await break case catch class const continue default do else enum extends false final finally for if in is new null rethrow return super switch this throw true try var void while with yield brightness copyWith lerp mix other t type hashCode runtimeType toString noSuchMethod'.split(
    ' ',
  ),
)

const camelCase = (name) => name.replace(/-+(.)/g, (_, c) => c.toUpperCase())

/** 괄호 밖의 쉼표로만 나눈다 — color-mix 안의 rgb(…) 를 가르지 않는다 */
const splitArgs = (text) => text.split(/,(?![^(]*\))/).map((part) => part.trim())

/** CSS 색 → { r, g, b(0–255), a(0–1) }. #… · rgb() · transparent · none(끄기) · color-mix(in srgb, …) 만 안다 */
function parseCssColor(css) {
  const text = css.trim()
  const fail = () => {
    throw new Error(`cannot convert this colour to Dart: "${css}"`)
  }
  if (COMPONENT_KEYWORDS.has(text)) return { r: 0, g: 0, b: 0, a: 0 }
  const hex = /^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.exec(text)?.[1]
  if (hex) {
    const full = hex.length < 6 ? [...hex].map((c) => c + c).join('') : hex
    const [r, g, b, a = 255] = full.match(/../g).map((pair) => parseInt(pair, 16))
    return { r, g, b, a: a / 255 }
  }
  const n = '(\\d*\\.?\\d+)'
  const rgb = new RegExp(
    `^rgba?\\(\\s*${n}(?:\\s*,\\s*|\\s+)${n}(?:\\s*,\\s*|\\s+)${n}(?:\\s*[,/]\\s*${n}(%?))?\\s*\\)$`,
    'i',
  ).exec(text)
  if (rgb) {
    const [r, g, b] = rgb.slice(1, 4).map(Number)
    const a = rgb[4] === undefined ? 1 : Number(rgb[4]) / (rgb[5] ? 100 : 1)
    if (Math.max(r, g, b) > 255 || a > 1) fail()
    return { r, g, b, a }
  }
  const mix = /^color-mix\(\s*in srgb\s*,(.+)\)$/i.exec(text)
  const sides = mix ? splitArgs(mix[1]) : []
  if (sides.length !== 2) fail()
  const [one, two] = sides.map((side) => {
    const share = /^(.+?)\s+([\d.]+)%$/.exec(side)
    return {
      color: parseCssColor(share?.[1] ?? side),
      share: share ? Number(share[2]) / 100 : null,
    }
  })
  const p = one.share ?? 1 - (two.share ?? 0.5)
  const q = two.share ?? 1 - p
  if (p < 0 || q < 0 || Math.abs(p + q - 1) > 1e-9) fail()
  // CSS 규칙대로 알파를 곱해서 섞고 되돌린다 — transparent 와 섞어도 색조가 검어지지 않는다
  const a = one.color.a * p + two.color.a * q
  const channel = (key) =>
    a === 0 ? 0 : (one.color[key] * one.color.a * p + two.color[key] * two.color.a * q) / a
  return { r: channel('r'), g: channel('g'), b: channel('b'), a }
}

/** CSS 색 → Dart `Color` 의 0xAARRGGBB */
export function dartColor(css) {
  const { r, g, b, a } = parseCssColor(css)
  const byte = (value) => Math.round(value).toString(16).padStart(2, '0').toUpperCase()
  return `0x${[a * 255, r, g, b].map(byte).join('')}`
}

function dartDouble(css, type) {
  const number = (type === 'dimension' ? /^(-?\d*\.?\d+)px$|^0$/ : /^(-?\d*\.?\d+)$/).exec(css)
  if (!number)
    throw new Error(`cannot convert this ${type} to Dart: "${css}" (dimension: px, number: plain)`)
  const value = String(Number(number[1] ?? 0))
  return value.includes('.') ? value : `${value}.0`
}

/** 앱은 터치 화면이다 — 웹이 거친 포인터에서 덮는 값(coarse)을 기본 값 자리에 넣은 정본을 만든다 */
function withTouchValues(json) {
  const touch = structuredClone(json)
  for (const part of Object.values(json.component ?? {}))
    for (const [target, raw] of Object.entries(part?.$extensions?.[EXT]?.coarse ?? {})) {
      const token = target.split('.').reduce((node, key) => node?.[key], touch)
      token.$value = raw
      delete token.$extensions
    }
  return touch
}

function renderDart(json) {
  const tokens = resolveTokens(withTouchValues(json))
  const { themes } = tokens
  const themeNames = themes.map((theme) => camelCase(theme.name))
  for (const name of themeNames)
    if (DART_RESERVED.has(name))
      throw new Error(`theme "${name}" cannot be a Dart name — rename the theme`)
  // Flutter 의 theme.dart 가 부품 이름을 부른다 — 없으면 컴파일되지 않는 파일이 나온다
  if (!Object.keys(json.component ?? {}).some((key) => !key.startsWith('$')))
    throw new Error(
      '--dart needs the "component" section — take it from the skeleton tokens.json first',
    )
  const names = new Map()
  const colors = []
  const numbers = []
  const skipped = []
  const valueIn = (t, theme) => (theme === themes[0] ? t.resolved : t.byTheme[theme.name].resolved)
  for (const t of tokens.filter((t) => t.layer !== 'primitive')) {
    const fail = (why) => {
      throw new Error(`${t.path}: ${why}`)
    }
    const convert = (run) => {
      try {
        return run()
      } catch (error) {
        return fail(error.message)
      }
    }
    if (DART_SKIPPED.has(t.type)) {
      skipped.push(`//   ${t.cssName} (${t.type})`)
      continue
    }
    const name = camelCase(t.cssName.slice(2))
    if (!/^[a-z][a-zA-Z0-9]*$/.test(name) || DART_RESERVED.has(name) || themeNames.includes(name))
      fail(`"${name}" cannot be a Dart name here — rename the token`)
    if (names.has(name)) fail(`Dart name "${name}" is taken by ${names.get(name)}`)
    names.set(name, t.path)
    if (t.type === 'color')
      colors.push({ name, values: themes.map((th) => convert(() => dartColor(valueIn(t, th)))) })
    else if (t.type === 'dimension' || t.type === 'number') {
      if (themes.some((theme) => valueIn(t, theme) !== t.resolved))
        fail('a size that changes by theme has no Dart form')
      numbers.push(`  static const ${name} = ${convert(() => dartDouble(t.resolved, t.type))};`)
    } else fail(`no Dart form for $type ${t.type}`)
  }
  const each = (line) => colors.map(({ name }) => line(name))
  const lines = [
    `// GENERATED — do not edit; source: ${SOURCE} of the web repo's packages/tokens.`,
    '// Run there: pnpm tokens --dart <absolute path of this file>',
    '// Names are the web variables in camelCase: --text-strong is textStrong.',
    '// dart format off',
    '',
    "import 'package:flutter/material.dart';",
    '',
    '/// The colors of one theme.',
    '@immutable',
    'class SkeletonPalette extends ThemeExtension<SkeletonPalette> {',
    '  const SkeletonPalette({',
    '    required this.brightness,',
    ...each((name) => `    required this.${name},`),
    '  });',
    ...themes.flatMap((theme, i) => [
      '',
      `  static const ${themeNames[i]} = SkeletonPalette(`,
      `    brightness: Brightness.${theme.colorScheme},`,
      ...colors.map(({ name, values }) => `    ${name}: Color(${values[i]}),`),
      '  );',
    ]),
    '',
    '  final Brightness brightness;',
    ...each((name) => `  final Color ${name};`),
    '',
    '  /// Changes only what is named: a color made from another one does not follow it.',
    '  @override',
    '  SkeletonPalette copyWith({',
    '    Brightness? brightness,',
    ...each((name) => `    Color? ${name},`),
    '  }) => SkeletonPalette(',
    '    brightness: brightness ?? this.brightness,',
    ...each((name) => `    ${name}: ${name} ?? this.${name},`),
    '  );',
    '',
    '  @override',
    '  SkeletonPalette lerp(SkeletonPalette? other, double t) {',
    '    if (other == null) return this;',
    '    Color mix(Color a, Color b) => Color.lerp(a, b, t)!;',
    '    return SkeletonPalette(',
    '      brightness: t < 0.5 ? brightness : other.brightness,',
    ...each((name) => `      ${name}: mix(${name}, other.${name}),`),
    '    );',
    '  }',
    '}',
    '',
    '/// Sizes in logical pixels, and line heights as a multiple of the font size.',
    'abstract final class SkeletonTokens {',
    ...numbers,
    '}',
  ]
  if (skipped.length) lines.push('', '// Only CSS can use these, so they are not here:', ...skipped)
  return `${lines.join('\n')}\n`
}

/** 경로 옵션 — 모두 root 기준 상대 경로(절대 경로도 된다). docOut · dartOut 이 null 이면 만들지도 비교하지도 않는다 */
function resolvePaths({
  root = ROOT,
  source = SOURCE,
  cssOut = CSS_OUT,
  docOut = null,
  dartOut = null,
} = {}) {
  return { root, source, cssOut, docOut, dartOut }
}

/** 정본에서 생성물 글자를 만든다. write 면 파일에 쓴다(없는 폴더는 만든다). doc · dart 는 그 경로가 있을 때만 */
export function build({ write = true, ...options } = {}) {
  const { root, source, cssOut, docOut, dartOut } = resolvePaths(options)
  const json = JSON.parse(readFileSync(resolvePath(root, source), 'utf8'))
  const tokens = resolveTokens(json)
  const css = renderCss(tokens)
  // 문서는 표 구역만 갈아 끼운다 — 손으로 쓴 절이 있어 문서가 없으면 만들 수 없다
  let doc = null
  if (docOut !== null) {
    if (!existsSync(resolvePath(root, docOut)))
      throw new Error(
        `${docOut} not found — a doc with the table region (${DOC_START} … ${DOC_END}) is required`,
      )
    doc = renderDoc(readFileSync(resolvePath(root, docOut), 'utf8'), tokens, docOut)
  }
  const dart = dartOut === null ? null : renderDart(json)
  if (write) {
    writeInto(root, cssOut, css)
    if (doc !== null) writeInto(root, docOut, doc)
    if (dart !== null) writeInto(root, dartOut, dart)
  }
  return { css, doc, dart, tokens }
}

function writeInto(root, path, text) {
  mkdirSync(dirname(resolvePath(root, path)), { recursive: true })
  writeFileSync(resolvePath(root, path), text)
}

/** 쓰지 않고 정본에서 다시 만든 결과와 커밋된 생성물을 비교 — 어긋난 파일 경로(root 기준). 없는 생성물도 어긋남이다 */
export function check(options = {}) {
  const { root, cssOut, docOut, dartOut } = resolvePaths(options)
  const missing = (path) => `${path} (missing)`
  if (docOut !== null && !existsSync(resolvePath(root, docOut))) return [missing(docOut)]
  const { css, doc, dart } = build({ ...options, write: false })
  return [
    [cssOut, css],
    [docOut, doc],
    [dartOut, dart],
  ]
    .filter(([path]) => path !== null)
    .map(([path, expected]) => {
      if (!existsSync(resolvePath(root, path))) return missing(path)
      return readFileSync(resolvePath(root, path), 'utf8') === expected ? null : path
    })
    .filter((path) => path !== null)
}

const USAGE = `usage: node build.mjs [--check] [--source <json>] [--css <file>] [--doc <md>] [--dart <file>]
  (no args)  regenerate ${CSS_OUT} from ${SOURCE}                                    (pnpm tokens)
  --check    compare without writing — exit 1 on drift                              (pnpm tokens:check)
  --source   token source, relative to the package folder   (default ${SOURCE})
  --css      generated stylesheet                           (default ${CSS_OUT})
  --doc      also rewrite the table region (${DOC_START} … ${DOC_END}) of this markdown file; omitted = docs untouched
  --dart     also write the colours and sizes as a Flutter file; omitted = none`

const VALUE_FLAGS = {
  '--source': 'source',
  '--css': 'cssOut',
  '--doc': 'docOut',
  '--dart': 'dartOut',
}

/** 명령줄 인자 → { check, help, options } — 모르는 인자 · 값 없는 플래그는 unknown 에 담는다 */
function parseArgs(argv) {
  const parsed = { check: false, help: false, options: {}, unknown: [] }
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i]
    if (arg === '--check') parsed.check = true
    else if (arg === '--help' || arg === '-h') parsed.help = true
    else if (arg in VALUE_FLAGS) {
      const value = argv[i + 1]
      if (value === undefined || value.startsWith('--')) parsed.unknown.push(arg)
      else {
        parsed.options[VALUE_FLAGS[arg]] = value
        i += 1
      }
    } else parsed.unknown.push(arg)
  }
  return parsed
}

/** 명령줄 — 끝 코드: 0 성공 · 1 어긋남(--check) · 2 모르는 인자(아무것도 쓰지 않는다) */
export function main(argv, { root = ROOT, log = console.log, error = console.error } = {}) {
  const { check: checking, help, options, unknown } = parseArgs(argv)
  if (unknown.length) {
    error(`unknown argument: ${unknown.join(' ')}\n${USAGE}`)
    return 2
  }
  if (help) {
    log(USAGE)
    return 0
  }
  const paths = resolvePaths({ root, ...options })
  const outputs = [paths.cssOut, paths.docOut, paths.dartOut]
    .filter((path) => path !== null)
    .join(', ')
  if (checking) {
    const drifted = check(paths)
    if (drifted.length) {
      error(
        `tokens: generated files drifted from ${paths.source} — ${drifted.join(', ')}\n` +
          '  do not edit generated files by hand: edit tokens.json, then run `pnpm tokens`',
      )
      return 1
    }
    log(`tokens: generated files match the source (${outputs})`)
    return 0
  }
  const { tokens } = build(paths)
  const count = (layer) => tokens.filter((t) => t.layer === layer).length
  const themed = tokens.themes
    .slice(1)
    .map(
      (theme) => `${theme.name} ${tokens.filter((t) => t.byTheme[theme.name].raw !== null).length}`,
    )
    .join(' · ')
  log(
    `tokens: primitive ${count('primitive')} · semantic ${count('semantic')} (${themed}) · component ${count('component')} → ${outputs}`,
  )
  return 0
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  process.exitCode = main(process.argv.slice(2))
