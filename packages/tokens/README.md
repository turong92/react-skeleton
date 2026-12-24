# @skeleton/tokens

디자인 토큰의 **정본 + 생성기 + 생성물**. 스켈레톤은 메커니즘만 주고, 색 · 서체 · 간격 · 모서리 · 글자 크기 취향은 이 스켈레톤에서 시작한 프로젝트가 정한다.

```
packages/tokens/
├── tokens.json    # 정본 — W3C Design Tokens 초안 형식($value · $type · $description, 참조 {경로}). 여기만 고친다
├── build.mjs      # 생성기(의존성 없음) — tokens.json → tokens.css (+ 선택: 문서의 표 구역 · Flutter 용 Dart 파일)
├── build.d.mts    # build.mjs 의 타입
├── tokens.css     # 생성물(손대지 않음) — 라이트/다크 CSS 변수
└── src/           # 토큰 층을 지키는 테스트가 쓰는 도구(색 대비 · 날 색 탐지 · 테마별 변수 표)
```

## 쓰는 법

```ts
import '@skeleton/tokens/tokens.css' // main.tsx 맨 앞 — 다른 CSS 보다 먼저
```

```bash
pnpm tokens         # tokens.json → tokens.css (+ docs/design-tokens.md 표 구역)을 다시 쓴다
pnpm tokens:check   # 쓰지 않고 비교, 어긋나면 종료 코드 1 (CI). 모르는 인자는 사용법 + 종료 코드 2
```

## 공개 표면

| export                         | 뜻                                                                                                                             |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------ |
| `@skeleton/tokens/tokens.css`  | 생성된 스타일시트(`:root, [data-theme='light']` 라이트 · `[data-theme='dark']`(`<html>` 이든 컨테이너든) · 시스템 다크)        |
| `@skeleton/tokens/tokens.json` | 정본                                                                                                                           |
| `@skeleton/tokens/build`       | `build(options)` · `check(options)` · `main(argv)` · `resolveTokens(json)`                                                     |
| `@skeleton/tokens`             | 테스트 도구: `themeVars` · `expandVars` · `parseColor` · `over` · `contrast` · `findRawColors` · `findRawLayout` · `cssBlocks` |

### 경로는 옵션이다

`build({ root, source, cssOut, docOut, dartOut, write })` — 경로는 모두 `root`(기본: 이 패키지 폴더) 기준 상대 경로이고 절대 경로도 된다. `docOut` · `dartOut` 을 주지 않으면 문서 · Dart 파일은 건드리지 않는다.
명령줄도 같다: `node build.mjs [--check] [--source <json>] [--css <file>] [--doc <md>] [--dart <file>]`. `--source` 로 다른 json 을 줄 때는 `--css` 도 같이 준다. 안 주면 이 패키지의 `tokens.css` 를 덮어쓴다. 이 레포는 `--doc ../../docs/design-tokens.md` 로 문서 표를 함께 만든다(패키지의 `tokens` 스크립트).

## Flutter 앱에 같은 색 · 크기 주기 (`--dart`)

`tokens.json` 을 고친 뒤 Flutter 레포의 생성 파일을 다시 쓴다. flutter-skeleton 에서는 `packages/ui/lib/src/design_tokens.dart` 다. 생성 파일은 Flutter 레포에 커밋한다.

```bash
pnpm tokens --dart <Flutter 레포 절대 경로>/packages/ui/lib/src/design_tokens.dart
pnpm tokens:check --dart <같은 경로>   # 쓰지 않고 비교, 어긋나면 종료 코드 1
```

- 의미 · 부품 토큰이 웹 변수 이름의 camelCase 로 나온다: `--text-strong` → `textStrong`. 색은 테마마다 `SkeletonPalette.<테마>`, 크기 · 줄 높이는 `SkeletonTokens` 상수. 토큰이나 테마를 더하면 Dart 에도 생긴다.
- 앱은 터치 화면이라, 거친 포인터에서 덮는 값(`$extensions.skeleton.coarse`)이 있으면 그 값을 쓴다(입력칸 높이 36 → 44).

| 나오지 않는 것                          | 까닭                                                  |
| --------------------------------------- | ----------------------------------------------------- |
| 원시 토큰(`--p-*`)                      | 웹 화면처럼 앱 화면도 직접 쓰지 않는다                |
| 그림자(`shadow`)                        | CSS 그림자 문법                                       |
| 서체 묶음(`fontFamily`)                 | 앱은 서체 파일을 직접 싣고 이름 하나로 부른다         |
| `string`(`backdrop` 등)                 | CSS 필터 문법                                         |
| 범위 덮기(`$extensions.skeleton.scope`) | `data-*` 속성 안에서만 바뀌는 값이라 앱에 자리가 없다 |

위 세 종류의 이름은 생성 파일 끝에도 적힌다. 움직임 시간 · 곡선과 글자 굵기는 정본에 아직 없다. 그 밖의 종류와 모르는 꼴은 생성기가 토큰 경로를 대고 멈춘다. 아는 꼴은 크기 `px`, 색 `#…` · `rgb()` · `transparent` · `none` · `color-mix(in srgb, …)` 이다. `rem` · `clamp()` · `oklch()` · `hsl()` · 이름 색, 테마마다 다른 크기, Dart 예약어와 같은 이름도 멈춘다.

## 지키는 것 (테스트)

- 생성물이 정본과 같다 · 정본 형식 · 층은 셋(`--p-*` 원시 → 의미 → 부품 `--<부품>-<이름>`, 부품은 `$type` 필수 · 의미 · 부품 토큰만 참조 · 색 날값 금지 · 테마 값 없음) · 의미 토큰은 참조만 · 생성기 CLI(`packages/tokens/src`)
- 날 색 금지 · 간격/모서리/글자 크기 날값(px · rem · em) 금지(`findRawLayout`, 워크벤치 CSS 만 예외) · `--p-*` 직접 사용 금지 · 쓰는 `var(--x)` 는 모두 정의됨 · 글자/바탕 짝 WCAG AA — 두 앱과 모든 패키지의 CSS · TSX 를 훑는다(루트 `tests/`)

규칙 · 토큰/테마 추가법 · 생성된 표: [`docs/design-tokens.md`](../../docs/design-tokens.md)
확장 키는 중립 이름 `$extensions.skeleton`. 바꾸려면 `build.mjs` 의 `EXT` 와 `tokens.json` 을 함께.
