# @skeleton/dashboard

관리자 대시보드 한 벌 — 서버가 모아 준 숫자(우리 DB · Cloudflare · GA)를 한 화면에 그린다. 차트 라이브러리 없이 SVG 로 직접(선 · 퍼널 막대). 백엔드 `modules/dashboard`(+ `dashboard-jdbc` · `dashboard-cloudflare` · `dashboard-ga`) 짝, 모두 `dashboard.read` 권한.

```tsx
const api = createDashboardApi(apiClient) // 기본 경로 /admin/dashboard
<DashboardView api={api} zone="Asia/Seoul" locale="ko-KR" labels={koDashboardLabels} />
```

`QueryClientProvider` 아래에서 쓴다. 기간(오늘 · 7일 · 30일 · 직접) · 직전 기간 비교 · 타일 선택은 `DashboardView` 가 쥔다. 개요는 60초마다 다시 받고 탭이 숨으면 멈춘다.

| 내보내기                                                                                        | 하는 일                                                                                                                                                                                                         |
| ----------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `createDashboardApi(client, { basePath })`                                                      | `overview` · `ranking` · `realtime` · `layout` · `saveLayout`                                                                                                                                                   |
| `useDashboard(api, span, compare)` · `useRanking(api, key, span)`                               | TanStack Query 훅(60초 갱신)                                                                                                                                                                                    |
| `HeatmapCard` · `useHeatmap(api, key, span)`                                                    | 요일 × 시간 히트맵 카드(시간별 `hourly` 타일 하나를 골라 칸 평균을 농도 5단으로, 「표로 보기」 로 평균 표) · 그 판을 받는 훅                                                                                    |
| `DashboardView`                                                                                 | 헤더 → 타일 + 그래프 → 매출 계단 → 유입 흐름도 → 유입 → 페이지 → 지역 → 그 밖 → 재방문 → 퍼널 → 히트맵 → 앱 통계. `headerTrailing`(지금 N명 · 편집 단추 자리) · `renderLink`(타일의 `link` 를 라우터 `Link` 로) |
| `MetricTiles` · `MetricChart` · `RankingCard` · `FunnelBars` · `TrendChart` · `DashboardHeader` | 부품 — 화면을 다시 짤 때                                                                                                                                                                                        |
| `WaterfallCard` · `WaterfallBars`                                                               | 매출 계단 — 정가에서 정산받을 돈까지(`overview.waterfall`)                                                                                                                                                      |
| `FlowCard` · `FlowDiagram`                                                                      | 유입 흐름도 — 가입 출처 → 어디까지 갔나(`overview.flow`, 가입 출처를 켠 앱만)                                                                                                                                   |
| `spanOf` · `deltaOf` · `formatValue`                                                            | 기간 → 조회 날짜 · 증감 · 단위별 글자                                                                                                                                                                           |
| `defaultDashboardLabels` · `koDashboardLabels`                                                  | 문구(영어 기본). 서버가 주는 지표 · 순위 · 열 이름은 `labels.metrics` · `rankings` · `columns` 맵에 키가 있으면 그것으로                                                                                        |

## API (계약 C1)

| 호출                                                                         | 경로                                                                                                                                                                                |
| ---------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `overview(span, compare)`                                                    | `GET /admin/dashboard?from&to&compare`                                                                                                                                              |
| `ranking(key, span, limit = 100)`                                            | `GET /admin/dashboard/rankings/{key}` (전체 보기, limit ≤ 500)                                                                                                                      |
| `realtime()`                                                                 | `GET /admin/dashboard/realtime` (없으면 404)                                                                                                                                        |
| `layout()` · `saveLayout(layout)`                                            | `GET` · `PUT /admin/dashboard/layout` (저장소 없으면 404 `DASHBOARD.LAYOUT_UNAVAILABLE`)                                                                                            |
| `targets()` · `saveTarget(key, { perDay, currency? })` · `deleteTarget(key)` | `GET /admin/dashboard/targets` · `PUT` · `DELETE …/targets/{key}` (`dashboard.manage`, 저장소 없으면 404 `DASHBOARD.TARGETS_UNAVAILABLE`, 검증 실패 400 `DASHBOARD.TARGET_INVALID`) |
| `heatmap(key, span)`                                                         | `GET /admin/dashboard/heatmap/{key}?from&to` (시간별이 아닌 키는 404 `DASHBOARD.HEATMAP_NOT_FOUND`)                                                                                 |

- 날짜는 대시보드 시간대의 `YYYY-MM-DD`(양 끝 포함). 7일 · 30일은 오늘을 끝으로 센다.
- 출처 상태: `OK` 외(`NOT_CONNECTED` · `NO_HISTORY` · `ERROR`)는 그 타일 · 탭만 안내로 바뀐다. 직전 값이 없는 지표(활성 이용자)는 「비교 불가」.
- 돈은 통화의 최소 단위 정수, `PERCENT` 는 100분의 1 퍼센트로 가정(`format.ts`).
- **편집 모드**: 헤더 「편집」 → 타일 · 카드를 스위치로 끄고, 카드는 ▲▼(폰에서도) 또는 끌어서(넓은 화면) 순서를 바꾸고, 「완료」로 저장한다(`useDashboardLayout`). 서버(`GET/PUT /admin/dashboard/layout`, 계정별)에 저장하고, 저장소가 없으면(404 `DASHBOARD.LAYOUT_UNAVAILABLE`) 브라우저 `localStorage` 에 둔다 - `layoutKey`(보통 계정 id)가 키에 들어간다. 저장 모양 `{ hidden: [타일 키 · 카드 키], order: ['tiles', 'chart', 'rankings.traffic', …, 'funnel', 'app'] }`.
- **요약 / 상세**: 헤더의 「보기」에서 「요약」(헤더 + 타일 줄만) · 「상세」(전부, 기본)를 고른다. 고른 값은 브라우저 `localStorage`(`dashboard-view:<layoutKey>`)에만 - 기기마다 다르고 서버 화면 설정은 그대로다. 개요 질의는 그대로이고 그리지만 않는다.
- **인쇄 · PDF**: 헤더 「인쇄」는 `window.print()`(브라우저 인쇄 창의 「PDF 로 저장」). Ctrl+P 도 같다. 종이에서는 단추 · 탭 줄 · 「자세히」 · 「전체 보기」를 숨기고 기간 · 기준 시각 한 줄을 남기며, 카드를 쪽 사이에서 자르지 않고 타일은 3열이다. 지금 보기(요약/상세)를 그대로 찍는다. 인쇄하는 동안만 대시보드 뿌리에 `data-theme="light"`(다크에서도 종이는 밝게, `<html>` · 사용자 설정은 그대로). `@skeleton/ui` `AdminShell` 도 종이에서 메뉴 · 윗줄을 뺀다.
- **목표**: 서버가 타일에 `target`(기간 목표 = 하루 목표 × 일수, 칸별 `series`)을 실으면 타일에 「목표 대비 n%」 진도 막대, 추이에 점선 계단 목표선(범례 「목표」)이 뜬다. `canSetTarget` 타일에 「목표」 단추는 `DashboardView` 의 `canManageTargets`(앱이 `/me` 의 `dashboard.manage` 로 정한다)일 때만. 대화상자는 돈을 통화의 큰 단위로 받아 최소 단위로 보낸다(`@skeleton/ui` `parseAmountInput`). 400 은 칸 오류, 그 밖의 실패는 위쪽 안내. 넣거나 지우면 개요를 다시 받는다(`useTargetActions`). 스토리 `TargetDialog.stories.tsx`.
- 앱 통계: 묶음 `app` 의 순위는 `AppStatsCard`(「앱이 붙임」 배지)로 그려진다.
- 스토리: `DashboardView.stories.tsx`(정본 사용법 + 키 없음 · 로딩 · 실패 · 폰 너비).
