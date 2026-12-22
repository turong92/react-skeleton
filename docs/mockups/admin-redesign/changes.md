# 어드민 재디자인: 토큰과 부품 변경 목록

`packages/tokens/tokens.json` 기준. 값이 `A / B`, `라이트 / 다크` 순이다. 적지 않은 키는 그대로 둔다.

## 먼저 알아 둘 것

- `semantic.*` 은 앱 전체(공개 화면 포함)가 같이 쓴다. 어드민만 바꾸려면 `component.admin-shell` 절을 만들고 틀의 뿌리에서 부품 변수를 덮는다. 아래 "어드민 안에서만" 표가 그 방식이다.
- 의미 토큰은 원시 참조만 되므로 새 색은 `color.*` 원시에 먼저 넣는다.
- 새 글자/바탕 짝은 `tests/contrast.test.ts` 에 등록한다. 입력칸 경계(3:1)도 짝으로 넣는다.
- 고친 뒤 `pnpm tokens` 로 `tokens.css` 와 문서 표를 다시 만든다.

## 공통 (A, B 둘 다)

### 새 키

| 키                                                       | 값                                               | 쓰는 곳                                                             |
| -------------------------------------------------------- | ------------------------------------------------ | ------------------------------------------------------------------- |
| `semantic.border.border-field`                           | A `#7c8981` / `#66786f`, B `#7d8598` / `#6a7490` | 입력칸 경계. 지금 `#d8dfda` 는 흰 바탕에서 1.4:1 수준이라 안 보인다 |
| `component.field.border`                                 | `{semantic.border.border-field}`                 | Input, Select, Textarea                                             |
| `component.button.height` / `height-sm` / `height-touch` | `32px` / `28px` / `44px`                         | 지금 `Button.module.css` 에 44px, 36px 이 직접 박혀 있다            |
| `component.field.height`                                 | `32px` (거친 포인터 44px)                        | 필터 줄에서 입력과 단추 높이를 맞춘다                               |
| `component.table.cell-pad-y`                             | `{semantic.spacing.space-sm}`                    | Table                                                               |
| `component.table.head-bg`                                | `{semantic.surface.surface-alt}`                 | Table                                                               |
| `component.table.line`                                   | `{semantic.border.border-subtle}`                | 가로줄                                                              |
| `semantic.border.border-subtle`                          | `#e6ece8` / `#202a25` (B 는 `border` 그대로)     | 표 가로줄, 그래프 눈금                                              |

### 어드민 안에서만 (`component.admin-shell`)

| 키                 | A 장부                              | B 관제                                           |
| ------------------ | ----------------------------------- | ------------------------------------------------ |
| `rail-width`       | `232px`                             | `240px`                                          |
| `rail-bg`          | `{semantic.surface.bg}`             | 새 `semantic.surface.rail` `#1c202b` / `#13161f` |
| `rail-text`        | `{semantic.text.text}`              | 새 `rail-text` `#f1f3f8`                         |
| `rail-muted`       | `{semantic.text.text-muted}`        | 새 `rail-muted` `#9aa3b8` / `#98a1b7`            |
| `rail-active-bg`   | `{semantic.status.teal-wash}`       | 새 `rail-active` `#2b3143` / `#232838`           |
| `rail-active-mark` | `{semantic.status.teal}`            | 새 `rail-accent` `#9aa7f8`                       |
| `font-size`        | `14px` (원시 `font-size.3a` 추가)   | `13px` (`font-size.2`, 표와 메뉴)                |
| `title-size`       | `{semantic.type.font-size-heading}` | 같음                                             |
| `aside-width`      | `280px` (상세 속성 칸)              | 없음                                             |
| `list-width`       | 없음                                | `360px` (목록 칸)                                |

## A 장부에서 더 바꾸는 것

색, 서체, 모서리는 지금 값 그대로다. 바뀌는 것은 밀도와 면의 쓰임이다.

| 키                                     | 지금                             | 새 값                                                                         |
| -------------------------------------- | -------------------------------- | ----------------------------------------------------------------------------- |
| `component.card.shadow` (어드민 틀 안) | `{semantic.effect.shadow}`       | `none`                                                                        |
| `shadow.raised-light`                  | `0 18px 45px rgba(36,47,43,.08)` | `0 10px 28px rgba(17,20,19,.10), 0 1px 3px rgba(17,20,19,.06)` (팝오버, 메뉴) |
| `shadow.raised-dark`                   | `0 18px 45px rgba(0,0,0,.45)`    | `0 14px 32px rgba(0,0,0,.50), 0 1px 3px rgba(0,0,0,.35)`                      |

## B 관제에서 더 바꾸는 것

| 키                                              | 지금 (라이트 / 다크)         | 새 값                                             |
| ----------------------------------------------- | ---------------------------- | ------------------------------------------------- |
| `semantic.surface.bg`                           | `#f5f7f6` / `#0f1412`        | `#f2f4f8` / `#171a24`                             |
| `semantic.surface.surface`                      | `#ffffff` / `#161d1a`        | `#ffffff` / `#1f2330`                             |
| `semantic.surface.surface-alt`                  | `#fbfcfb` / `#131a17`        | `#f7f8fb` / `#252a39`                             |
| `semantic.surface.surface-muted`                | `#eef2f0` / `#1d2622`        | `#ebedf3` / `#2c3244`                             |
| `semantic.surface.surface-sunken`               | `#eff4f1` / `#0b100e`        | `#eef0f6` / `#13161f`                             |
| `semantic.surface.inverse`                      | `#17201c` / `#e7ece9`        | `#1c202b` / `#e7eaf3`                             |
| `semantic.text.text`                            | `#2a2d2b` / `#d8dfda`        | `#252938` / `#e0e4ef`                             |
| `semantic.text.text-muted`                      | `#69706c` / `#9aa6a0`        | `#545b70` / `#99a2b8`                             |
| `semantic.text.text-strong`                     | `#111413` / `#f5f7f6`        | `#131622` / `#f6f7fb`                             |
| `semantic.border.border`                        | `#d8dfda` / `#2b3631`        | `#dfe3ec` / `#2e3446`                             |
| `semantic.border.border-strong`                 | `#b9c4bd` / `#3d4a44`        | `#c2c8d6` / `#454d64`                             |
| `semantic.status.teal`                          | `#0f766e` / `#5cd6c6`        | `#4957b8` / `#8f9df5`                             |
| `semantic.status.teal-soft`                     | `#dff5f0` / `#12332f`        | `#ebeefb` / `#252b4a`                             |
| `semantic.status.teal-wash`                     | teal 8% / 10%                | `rgba(73,87,184,.08)` / `rgba(143,157,245,.12)`   |
| `component.button.primary-bg`, `primary-border` | `{semantic.surface.inverse}` | `{semantic.status.teal}`                          |
| `radius.2` (입력, 단추)                         | `6px`                        | `8px`                                             |
| `radius.3` (면, 팝오버)                         | `8px`                        | `10px`                                            |
| `shadow.raised-*`                               | 45px 번짐                    | `0 1px 2px` + `0 4px 12px`, 팝오버는 `0 8px 24px` |

B 를 고르면 `teal` 이라는 키 이름이 색과 안 맞는다. `accent` 로 이름을 바꾸는 작업이 따로 필요하다(전 패키지 CSS 치환).

## `@skeleton/ui` 부품

### 새로 만들 것

| 부품              | 하는 일                                                           | 지금 흩어진 곳                                            | A    | B    |
| ----------------- | ----------------------------------------------------------------- | --------------------------------------------------------- | ---- | ---- |
| `AdminShell`      | 왼쪽 메뉴(묶음, 배지, 앱 고르기 자리), 위 머리, 폰에서는 `Drawer` | 스켈레톤에 없음. 다른 어드민 앱은 `AppShell` + 단추 두 줄 | 필요 | 필요 |
| `Icon` (SVG 모음) | 메뉴, 행 메뉴, 검색, 복사 그림                                    | `⋯` 글자, `↗` 글자, 다른 어드민 앱의 아이콘 묶음          | 필요 | 필요 |
| `FilterBar`       | 검색 한 칸, 필터, 결과 수. 높이 통일                              | `auth.module.css` `.row`, `job-queue` `.toolbar` 등       | 필요 | 필요 |
| `DescriptionList` | 속성 이름과 값                                                    | `job-queue`, `inquiry` 의 `.facts` 가 따로 있다           | 필요 | 필요 |
| `DetailLayout`    | 본문 + 오른쪽 속성 칸                                             | 없음                                                      | 필요 |      |
| `SplitView`       | 목록 + 상세, 폰에서는 "목록" 뒤로                                 | 없음                                                      |      | 필요 |

B 의 `SplitView` 는 부품만으로 안 끝난다. 작업 큐와 문의 패키지에서 목록과 상세를 잇는 배선을 바꿔야 한다.

### 고칠 것

| 부품          | 바꿀 것                                                                             |
| ------------- | ----------------------------------------------------------------------------------- |
| `Table`       | `captionHidden`(머리 제목과 겹칠 때), 부품 토큰, 폰에서 줄마다 쌓기, 줄 가운데 정렬 |
| `RowMenu`     | 기본 단추 글자 `⋯` 를 SVG 로, 28px                                                  |
| `Button`      | 높이를 토큰으로, `icon` 자리                                                        |
| `PageHeader`  | `back` 을 SVG 꺾쇠와 함께, 제목 옆 배지 자리                                        |
| `Badge`       | 모양 그대로                                                                         |
| `Stat`        | 붙어 있는 띠 모양(`variant="strip"`). `dashboard` 의 숫자 칸도 이것을 쓰게 한다     |
| `Field`       | 라벨 숨김(`labelHidden`), 필터 줄에서 사용                                          |
| `ChoiceGroup` | 분절 컨트롤 모양. 다른 어드민 앱의 `SegmentedControl` 을 없앤다                     |

## 화면별로 꼭 손대야 하는 것

| 화면                        | 이유                                                                         |
| --------------------------- | ---------------------------------------------------------------------------- |
| `auth/AdminAccountsTable`   | 검색 두 칸과 "Find" 단추를 `FilterBar` 로. 사용자 열에 `Avatar` 와 이메일    |
| `auth/AdminRoles`           | 줄마다 있는 채운 빨강 "Delete" 를 `RowMenu` 안으로                           |
| `job-queue`, `inquiry` 상세 | 머리(제목, 배지, 주 단추)와 `DescriptionList`                                |
| `app-control`               | 입력 줄 정렬, 스위치 줄을 `SettingsRow` 로                                   |
| 시각 표시                   | 한국어 화면에 `Dec 3, 2026, 6:00 PM` 이 나온다. `locale` 을 틀에서 내려 준다 |

## 시안의 한계

- 메뉴의 "운영자", "Acme", 다른 작업 `#11`, `#10`, "결제 취소 요청" 은 화면을 채우려고 넣은 예시다.
- 그래프 일별 값은 지금 캡처의 선 모양을 흉내 낸 값이다.
- 폰 폭 그래프는 SVG 를 그대로 줄여 글자가 작다. 실제 구현은 `dashboard` 의 `LineChart` 를 쓴다.
- B 시안의 거친 포인터 처리는 `--ctrl-h` 를 44px 로 올리는 방식이다.
