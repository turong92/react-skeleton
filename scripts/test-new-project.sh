#!/usr/bin/env bash
# scripts/new-project.sh 의 테스트.
#
#   scripts/test-new-project.sh            # 빠른 검사 (기본, 수 초): 인자 검증 · 패키지 닫힘 · 구조 · 이름/스코프 바꾸기 · 남는 흔적
#   scripts/test-new-project.sh --quick    # 위와 같다 (`pnpm test` 가 부른다)
#   scripts/test-new-project.sh --core     # 위 + 서로 겹치지 않는 조합만(1·2·4 와 레시피) 찍어 돌린다 — push/PR 의 CI. 3·5·6·7 은 레시피가 품는다
#   scripts/test-new-project.sh --full     # 위 + 일곱 조합과 레시피(docs/new-project-recipe.md)의 작업 예 명령을 임시 디렉토리에 찍어 각각 pnpm install · lint · typecheck · test · build (네트워크 필요, 순차, 수 분)
#
# --core 는 CI 의 new-project.yml 이, --full 은 하루 한 번 nightly.yml 이 돈다. 조합:
#   1. 기본값만 (스토리집 포함)
#   2. --packages realtime,notifications,storage,i18n  (+ `pnpm test:stories` — 진짜 브라우저에서 스토리를 돌린다. Playwright chromium 이 필요하다)
#   3. --scope @acme --packages payment
#   4. --ssr --without-storybook  (서버 렌더 스타터 — 앱의 통합 테스트가 빌드한 서버를 띄워 본다 — 와 스토리집을 뗀 모양)
#   5. --with-sample  (참조 앱 apps/sample 을 함께 — install · lint · typecheck · test · build 가 샘플까지 돈다. e2e 는 백엔드가 필요해 돌리지 않는다)
#   6. --packages board  (게시판 — ui · api-client · time 으로 닫힌다. + `pnpm test:stories` — 게시판 스토리를 진짜 브라우저에서)
#   7. --packages seo,marketing  (공개 페이지 부품 + 머리 · 사이트맵 — ui · time 으로 닫힌다. + `pnpm test:stories` — 랜딩 · 요금제 · 약관 · 404 Patterns 와 동의 배너 스토리를 진짜 브라우저에서)
#   8~. docs/new-project-recipe.md 의 작업 예(`<!-- react-stamp: … -->` 블록의 명령) — 레시피가 낡을 수 없게 적힌 그대로 찍는다(첫 예는 + `pnpm test:stories`)
#
# 나눠 돌리기(CI 가 조합마다 러너 하나를 준다 — .github/workflows/new-project.yml · nightly.yml):
#   scripts/test-new-project.sh --core --list           # 그 모드가 도는 조합 이름만 한 줄에 하나씩 찍고 끝난다(--full 도 같다)
#   scripts/test-new-project.sh --core --only 1-defaults # 빠른 검사 + 그 조합 하나만
#
# 같은 스토리를 두 번 돌리지 않는다: 2 · 6 · 7 의 스토리집과 패키지가 레시피 첫 예의 것과 바이트까지 같으면 test:stories 는 그 예가 대신한다(stories_covered).
# 하나라도 다르면 그 조합도 스스로 돈다. 빠진 의존 같은 조합 고유의 문제는 조합마다 그대로 도는 typecheck · test · build · storybook:build 가 잡는다.
# macOS bash 3.2 와 GNU bash 에서 돈다. 임시 디렉토리는 끝나면 지운다 (KEEP=1 이면 남긴다).
set -euo pipefail

usage() { echo "usage: $0 [--quick|--core|--full] [--list | --only <조합>]" >&2; exit 2; }
MODE="${1:---quick}"
case "$MODE" in --quick|--core|--full) ;; *) usage ;; esac
LIST=0; ONLY=""
case "${2:-}" in
  '') [ $# -le 1 ] || usage ;;
  --list) [ $# = 2 ] && [ "$MODE" != "--quick" ] || usage; LIST=1 ;;
  --only) [ $# = 3 ] && [ "$MODE" != "--quick" ] || usage; ONLY="$3" ;;
  *) usage ;;
esac

SRC="$(cd "$(dirname "$0")/.." && pwd)"
RECIPES="$(node "$SRC/scripts/capabilities.d/stampCheck.mjs" recipe-args "$SRC")"
# 이 모드가 돌리는 조합 — 3 · 5 · 6 · 7 은 레시피 예(saas ⊃ 3, community ⊃ 5 · 6 · 7)가 품어 --core 는 건너뛴다
COMPOSITIONS="1-defaults 2-packages 4-ssr-without-storybook"
[ "$MODE" != "--full" ] || COMPOSITIONS="1-defaults 2-packages 3-scope-payment 4-ssr-without-storybook 5-with-sample 6-board 7-seo-marketing"
for rid in $(printf '%s\n' "$RECIPES" | cut -f1); do COMPOSITIONS="$COMPOSITIONS recipe-$rid"; done
if [ "$LIST" = 1 ]; then printf '%s\n' $COMPOSITIONS; exit 0; fi
if [ -n "$ONLY" ]; then
  case " $COMPOSITIONS " in *" $ONLY "*) COMPOSITIONS="$ONLY" ;; *) echo "$MODE 에 없는 조합: $ONLY (있는 것: $COMPOSITIONS)" >&2; exit 2 ;; esac
fi

SCRIPT="$SRC/scripts/new-project.sh"
HELPER="$SRC/scripts/new-project.d/stamp.mjs"
TMP="$(mktemp -d "${TMPDIR:-/tmp}/new-project-test.XXXXXX")"
trap '[ "${KEEP:-0}" = 1 ] || rm -rf "$TMP"' EXIT

FAILURES=0
pass() { echo "  ok   $1"; }
fail() { echo "  FAIL $1"; FAILURES=$((FAILURES + 1)); }
check() { # check "<설명>" <명령...>  — 명령이 성공하면 통과
  local what="$1"; shift
  if "$@" >/dev/null 2>&1; then pass "$what"; else fail "$what"; fi
}
LAST_OUTPUT=""
expect_exit() { # expect_exit <기대 종료코드> "<설명>" <명령...>
  local want="$1" what="$2"; shift 2
  local got=0
  LAST_OUTPUT="$("$@" 2>&1)" || got=$?
  if [ "$got" = "$want" ]; then pass "$what (exit $got)"; else fail "$what — exit $got, expected $want: $(echo "$LAST_OUTPUT" | head -3)"; fi
}
json() { # json <package.json> <js 식 — p 가 파싱된 객체>
  node -e "const p = JSON.parse(require('fs').readFileSync(process.argv[1], 'utf8')); console.log($2)" "$1"
}
listing() { ls "$1" | sort | tr '\n' ' ' | sed 's/ $//'; }

stamp() { # stamp <dir> <옵션...> — 항상 같은 이름으로 찍는다
  local dir="$1"; shift
  bash "$SCRIPT" "$dir" acme-app "$@"
}

# 선언한 @scope 의존이 모두 이 워크스페이스에 있는 패키지를 가리키는지 — 지운 패키지를 가리키는 줄이 남지 않았는지
dangling_deps() { # dangling_deps <project-dir> <scope>  → 남는 줄(없으면 빈 출력)
  [ -f "$1/package.json" ] || { echo "no project at $1"; return; }
  node -e '
    const fs = require("fs"), path = require("path")
    const [root, scope] = process.argv.slice(1)
    const names = new Set()
    const manifests = []
    for (const group of ["apps", "packages"]) {
      if (!fs.existsSync(path.join(root, group))) continue
      for (const dir of fs.readdirSync(path.join(root, group))) {
        const file = path.join(root, group, dir, "package.json")
        if (fs.existsSync(file)) { const p = JSON.parse(fs.readFileSync(file, "utf8")); names.add(p.name); manifests.push([file, p]) }
      }
    }
    manifests.push([path.join(root, "package.json"), JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"))])
    for (const [file, p] of manifests)
      for (const field of ["dependencies", "devDependencies", "peerDependencies"])
        for (const dep of Object.keys(p[field] || {}))
          if (dep.startsWith(scope + "/") && !names.has(dep)) console.log(file + " -> " + dep)
  ' "$1" "$2"
}

echo "== 1. 인자 검증"
expect_exit 2 "인자 없이 부르면 사용법과 함께 exit 2" bash "$SCRIPT"
expect_exit 2 "없는 패키지는 exit 2" bash "$SCRIPT" "$TMP/x1" acme-app --packages no-such-package
echo "$LAST_OUTPUT" | grep -q "notifications" && pass "없는 패키지 오류가 유효한 패키지 목록을 보여 준다" || fail "유효한 패키지 목록이 없다: $LAST_OUTPUT"
[ ! -e "$TMP/x1" ] && pass "검증 실패는 아무것도 만들지 않는다" || fail "검증 실패인데 $TMP/x1 이 생겼다"
mkdir "$TMP/exists"
expect_exit 2 "대상 디렉토리가 이미 있으면 exit 2" bash "$SCRIPT" "$TMP/exists" acme-app
expect_exit 2 "이름은 소문자 · 숫자 · 하이픈" bash "$SCRIPT" "$TMP/x2" "Acme App"
expect_exit 2 "이름 workbench 는 예약 (apps/workbench 와 겹친다)" bash "$SCRIPT" "$TMP/x3" workbench
expect_exit 2 "이름 storybook 도 예약 (apps/storybook 와 겹친다)" bash "$SCRIPT" "$TMP/x3b" storybook
expect_exit 2 "이름 sample 도 예약 (apps/sample 과 겹친다)" bash "$SCRIPT" "$TMP/x3d" sample
expect_exit 2 "--with-showcase 는 없어졌다 — 스토리집(기본으로 따라온다)이 대신한다고 알려 준다" bash "$SCRIPT" "$TMP/x3c" acme-app --with-showcase
echo "$LAST_OUTPUT" | grep -qi "storybook" && pass "--with-showcase 오류가 스토리집을 가리킨다" || fail "--with-showcase 오류 메시지: $LAST_OUTPUT"
expect_exit 2 "--auth-methods 는 쉼표 목록" bash "$SCRIPT" "$TMP/x4a" acme-app --auth-methods "Password;rm"
expect_exit 2 "--scope 는 @이름 꼴" bash "$SCRIPT" "$TMP/x4" acme-app --scope acme
expect_exit 2 "알 수 없는 옵션은 exit 2" bash "$SCRIPT" "$TMP/x5" acme-app --nope
expect_exit 2 "--packages 값이 없으면 exit 2" bash "$SCRIPT" "$TMP/x6" acme-app --packages
expect_exit 2 "대상이 소스 레포 안이면 exit 2" bash "$SCRIPT" "$SRC/stamped-inside" acme-app
[ ! -e "$SRC/stamped-inside" ] && pass "레포 안에는 아무것도 만들지 않는다" || { fail "레포 안에 만들었다"; rm -rf "$SRC/stamped-inside"; }
# 레포 안에서 `../내-프로젝트` 로 부르는 것이 가장 흔한 첫 시도다 — 경로를 정리하지 않으면 "레포 안" 으로 오인된다
REL="$(python3 -c 'import os,sys; print(os.path.relpath(sys.argv[1], sys.argv[2]))' "$TMP/relative-target" "$SRC")"
expect_exit 0 "레포 안에서 ../ 로 레포 밖($REL)을 가리키면 찍힌다" bash -c "cd '$SRC' && bash scripts/new-project.sh '$REL' rel-app"
check "상대 경로 대상이 실제 레포 밖에 만들어졌다" test -f "$TMP/relative-target/package.json"
expect_exit 0 "--help 는 사용법과 exit 0" bash "$SCRIPT" --help

echo "== 2. 패키지 닫힘 (가짜 워크스페이스로 plan)"
FAKE="$TMP/fake"
mkdir -p "$FAKE/apps/starter" "$FAKE/packages/a" "$FAKE/packages/b" "$FAKE/packages/c" "$FAKE/packages/d" "$FAKE/packages/tokens" "$FAKE/packages/theme" "$FAKE/packages/e"
echo '{"name":"root","devDependencies":{"@skeleton/tokens":"workspace:*","@skeleton/theme":"workspace:*"}}' > "$FAKE/package.json"
echo '{"name":"starter","dependencies":{"@skeleton/a":"workspace:*"}}' > "$FAKE/apps/starter/package.json"
echo '{"name":"workbench","dependencies":{"@skeleton/e":"workspace:*"}}' > "$TMP/workbench.json"
echo '{"name":"@skeleton/a","dependencies":{"@skeleton/b":"workspace:*"}}' > "$FAKE/packages/a/package.json"
echo '{"name":"@skeleton/b","dependencies":{"@skeleton/c":"workspace:*"},"peerDependencies":{"react":"^19"}}' > "$FAKE/packages/b/package.json"
echo '{"name":"@skeleton/c"}' > "$FAKE/packages/c/package.json"
echo '{"name":"@skeleton/d","dependencies":{"@skeleton/c":"workspace:*"}}' > "$FAKE/packages/d/package.json"
echo '{"name":"@skeleton/e"}' > "$FAKE/packages/e/package.json"
echo '{"name":"@skeleton/tokens"}' > "$FAKE/packages/tokens/package.json"
echo '{"name":"@skeleton/theme"}' > "$FAKE/packages/theme/package.json"
plan_keep() { node "$HELPER" plan "$FAKE" 0 "$1" | sed -n 's/^keep //p' | tr '\n' ' ' | sed 's/ $//'; }
[ "$(plan_keep '')" = "a b c theme tokens" ] && pass "스타터가 쓰는 것 + 루트 도구(theme · tokens) + 그 닫힘(a → b → c)" || fail "plan 기본: [$(plan_keep '')]"
[ "$(plan_keep 'd')" = "a b c d theme tokens" ] && pass "--packages d 는 d 를 더하고 d 의 의존(c)은 이미 있다" || fail "plan d: [$(plan_keep 'd')]"
node "$HELPER" plan "$FAKE" 0 d | grep -q '^why d requested' && pass "고른 이유가 출력된다" || fail "고른 이유가 없다"
[ "$(node "$HELPER" plan "$FAKE" 0 '' | grep -c '^why c ')" = 1 ] && node "$HELPER" plan "$FAKE" 0 '' | grep -q '^why c needed by b' && pass "닫힘으로 따라온 것은 누가 불렀는지 출력된다" || fail "닫힘 이유가 없다"
[ "$(plan_keep 'e')" = "a b c e theme tokens" ] && pass "--packages e 도 닫힘 안에서 정렬되어 나온다" || fail "plan e: [$(plan_keep 'e')]"
mkdir -p "$FAKE/apps/sample" "$FAKE/packages/f"
echo '{"name":"sample","dependencies":{"@skeleton/e":"workspace:*","@skeleton/f":"workspace:*"}}' > "$FAKE/apps/sample/package.json"
echo '{"name":"@skeleton/f","dependencies":{"@skeleton/c":"workspace:*"}}' > "$FAKE/packages/f/package.json"
[ "$(plan_keep '')" = "a b c theme tokens" ] && pass "apps/sample 이 있어도 기본 plan 은 그 의존(e · f)을 세지 않는다" || fail "plan 기본(샘플 있음): [$(plan_keep '')]"
[ "$(node "$HELPER" plan "$FAKE" 0 '' 0 1 | sed -n 's/^keep //p' | tr '\n' ' ' | sed 's/ $//')" = "a b c e f theme tokens" ] && pass "--with-sample 은 apps/sample 이 쓰는 패키지(e · f)와 그 닫힘을 더한다" || fail "plan sample"
node "$HELPER" plan "$FAKE" 0 '' 0 1 | grep -q '^why e needed by the sample app' && pass "샘플이 부른 이유가 출력된다" || fail "샘플 이유가 없다"
mkdir -p "$FAKE/apps/starter-ssr"
echo '{"name":"starter-ssr","dependencies":{"@skeleton/d":"workspace:*"}}' > "$FAKE/apps/starter-ssr/package.json"
[ "$(node "$HELPER" plan "$FAKE" 0 '' 1 | sed -n 's/^keep //p' | tr '\n' ' ' | sed 's/ $//')" = "c d theme tokens" ] && pass "--ssr 는 apps/starter-ssr 가 쓰는 것을 센다 (apps/starter 가 아니라) — d 와 d 의 의존 c" || fail "plan ssr"
expect_exit 3 "plan 은 없는 패키지를 목록과 함께 거절한다" node "$HELPER" plan "$FAKE" 0 zzz
echo "$LAST_OUTPUT" | grep -q 'valid packages: .*a' && pass "거절 메시지에 유효한 목록" || fail "거절 메시지: $LAST_OUTPUT"

echo "== 3. 기본값만"
MARKER="$TMP/marker"; touch "$MARKER"; sleep 1
A="$TMP/a"
expect_exit 0 "기본 조합을 찍는다" stamp "$A"
check "프로젝트 앱 apps/acme-app + 스토리집 apps/storybook 만 남는다 (apps/starter · apps/workbench · apps/starter-ssr 없음)" bash -c "test -d '$A/apps/acme-app' && test -d '$A/apps/storybook' && test ! -e '$A/apps/starter' && test ! -e '$A/apps/workbench' && test ! -e '$A/apps/starter-ssr'"
check "기본으로는 apps/sample 이 따라오지 않는다 (참조 앱은 --with-sample 일 때만)" test ! -e "$A/apps/sample"
[ "$(json "$A/package.json" '["dev:sample", "e2e:sample"].every((k) => p.scripts[k] === undefined)')" = "true" ] && pass "샘플 전용 루트 스크립트(dev:sample · e2e:sample)도 없다" || fail "샘플 스크립트가 남았다"
check "샘플의 흔적(apps/sample · dev:sample · e2e:sample · sample-e2e-job)이 문서 · 설정 · CI 에 없다 (잠금 파일 · 카탈로그와 그 도구는 제외 — 카탈로그는 빠진 기능을 이름과 켜는 법으로 안내한다)" bash -c "! grep -rIE --exclude-dir=node_modules --exclude-dir=capabilities.d --exclude=pnpm-lock.yaml --exclude=capabilities.json --exclude=capabilities.md --exclude=capabilities.schema.json 'apps/sample|dev:sample|e2e:sample|sample-e2e-job|--with-sample' '$A'"
check "eslint 의 앱 이름 막기에 sample 이 없다 (앱이 없으니)" bash -c "! grep -q \"'sample'\" '$A/eslint.config.js'"
[ "$(json "$A/apps/acme-app/package.json" 'p.name')" = "acme-app" ] && pass "앱 package.json 이름" || fail "앱 package.json 이름"
check "index.html 제목" grep -q '<title>acme-app</title>' "$A/apps/acme-app/index.html"
check "헤더 브랜드 글자" grep -q '<strong>acme-app</strong>' "$A/apps/acme-app/src/layouts/RootLayout.tsx"
check "인증 이름공간(저장 키 · 락 · 채널 접두어)이 새 이름으로 찍힌다 (같은 출처의 앱끼리 토큰이 섞이지 않게)" bash -c "grep -q \"AUTH_NAMESPACE = 'acme-app'\" '$A/apps/acme-app/src/auth/authConfig.ts'"
check "앱 껍데기가 Referer 를 막는다 (일회용 토큰 유출 방지)" grep -q 'name="referrer" content="no-referrer"' "$A/apps/acme-app/index.html"
check ".env.example 첫 줄에 이름" bash -c "head -1 '$A/apps/acme-app/.env.example' | grep -q 'acme-app'"
want="api-client auth legal theme time tokens ui"
[ "$(listing "$A/packages")" = "$want" ] && pass "패키지는 스타터가 쓰는 것 + 도구만 남는다 ($want)" || fail "packages: [$(listing "$A/packages")] expected [$want]"
check "약관 · 동의(@skeleton/legal)가 스타터에 배선돼 있다 (백엔드 스타터가 legal 을 켜므로 재동의 막 · 가입 동의 없이는 가입이 막힌다)" bash -c "grep -q '@skeleton/legal' '$A/apps/acme-app/package.json' && grep -q 'recoverForbidden' '$A/apps/acme-app/src/api/client.ts' && grep -q 'renderConsents' '$A/apps/acme-app/src/auth/routes.tsx'"
[ "$(json "$A/package.json" 'p.name')" = "acme-app-workspace" ] && pass "루트 이름은 <이름>-workspace (앱 이름과 겹치지 않는다)" || fail "루트 이름"
[ "$(json "$A/package.json" 'p.scripts.dev')" = "pnpm --filter acme-app dev" ] && pass "pnpm dev 가 새 앱을 가리킨다" || fail "dev 스크립트: $(json "$A/package.json" 'p.scripts.dev')"
[ "$(json "$A/package.json" 'p.scripts["dev:workbench"] === undefined')" = "true" ] && pass "워크벤치를 안 가져오면 dev:workbench 도 없다" || fail "dev:workbench 가 남았다"
[ "$(json "$A/package.json" '[p.scripts["dev:showcase"], p.scripts["dev:ssr"]].every((s) => s === undefined)')" = "true" ] && pass "SSR 스타터를 안 가져오면 dev:ssr 도 없고 (옛 dev:showcase 도 없다)" || fail "dev:showcase 또는 dev:ssr 가 남았다"
[ "$(json "$A/package.json" '["storybook", "storybook:build", "test:stories"].every((k) => typeof p.scripts[k] === "string") && ["storybook", "@storybook/react-vite", "@storybook/addon-vitest", "@storybook/addon-a11y", "@vitest/browser-playwright", "playwright"].every((d) => p.devDependencies[d])')" = "true" ] && pass "스토리집 스크립트(storybook · storybook:build · test:stories)와 도구 의존이 남는다" || fail "스토리집 스크립트 · 의존이 없다"
check "pnpm test(빠른 단위 테스트)는 스토리를 돌리지 않는다 — 브라우저가 필요한 test:stories 는 따로다" bash -c "! grep -q 'stories' <(node -e \"console.log(JSON.parse(require('fs').readFileSync('$A/package.json','utf8')).scripts.test)\")"
check "pnpm test 가 new-project 테스트를 부르지 않는다 (새 프로젝트에는 도구가 없다)" bash -c "! grep -q 'new-project' '$A/package.json'"
check "new-project 도구 · 스켈레톤 전용 테스트 · 워크플로가 따라오지 않는다" bash -c "test ! -e '$A/scripts' -o -z \"\$(ls '$A/scripts' 2>/dev/null)\"; test ! -e '$A/tests/skeleton.repo.test.ts'; test ! -e '$A/.github/workflows/new-project.yml'; test ! -e '$A/.github/workflows/nightly.yml'"
check "CI 워크플로(ci.yml)는 남는다" test -f "$A/.github/workflows/ci.yml"
check "eslint 의 앱 이름 막기에 새 앱 이름이 더해진다" grep -q "'acme-app/\*\*'" "$A/eslint.config.js"
check "pnpm-workspace.yaml 은 apps/* · packages/* 글롭 그대로" bash -c "grep -q 'apps/\*' '$A/pnpm-workspace.yaml' && grep -q 'packages/\*' '$A/pnpm-workspace.yaml'"
[ -z "$(dangling_deps "$A" @skeleton)" ] && pass "선언된 @skeleton 의존이 모두 남아 있는 패키지를 가리킨다" || fail "끊어진 의존: $(dangling_deps "$A" @skeleton)"
check "지운 패키지(notifications · storage · payment · realtime · captcha-turnstile · board)를 가리키는 줄이 코드 · 설정에 없다" bash -c "
  ! grep -rIE '@skeleton/(notifications|storage|payment|realtime|captcha-turnstile|board)' '$A/apps' '$A/tests' '$A/eslint.config.js' '$A/package.json' '$A/tsconfig.json' '$A/tsconfig.base.json' '$A/.github' '$A/packages' --include='*.ts' --include='*.tsx' --include='*.json' --include='*.js' --include='*.yml' --exclude-dir=node_modules"
check "README · CLAUDE · CHANGELOG 는 새 프로젝트용으로 다시 쓰인다" bash -c "head -1 '$A/README.md' | grep -q '# acme-app' && head -1 '$A/AGENTS.md' | grep -q 'acme-app' && grep -qx '@AGENTS.md' '$A/CLAUDE.md' && grep -q 'Unreleased' '$A/CHANGELOG.md' && ! grep -q 'Migration —' '$A/CHANGELOG.md'"
check "README 에 남은 패키지 표와 다음 단계 명령이 있다" bash -c "grep -q '@skeleton/ui' '$A/README.md' && grep -q 'pnpm install' '$A/README.md'"
STORIES="$(cd "$A" && find packages apps -name '*.stories.tsx' -not -path '*/node_modules/*' | sort | tr '\n' ' ')"
check "남은 패키지(ui · theme · auth · time)의 스토리가 따라온다" bash -c "test -f '$A/packages/ui/src/Button/Button.stories.tsx' && test -f '$A/packages/theme/src/ThemeToggle.stories.tsx' && test -f '$A/packages/auth/src/RequireAuth.stories.tsx' && test -f '$A/packages/time/src/formats.stories.tsx'"
check "지운 패키지(notifications · storage · captcha-turnstile · board · i18n)의 스토리는 없다" bash -c "! echo '$STORIES' | grep -qE 'notifications|storage|captcha-turnstile|packages/board|packages/i18n'"
check "Patterns 8개(대시보드 · 목록 · 폼 · 상세 · 로그인 · 403 · 설정 · 어드민 틀)와 토큰 문서가 따라온다" bash -c "ls '$A/apps/storybook/src/patterns/' | grep -c stories | grep -q '^8$' &&test -f '$A/apps/storybook/src/tokens/Tokens.stories.tsx'"
check "docs/ui-catalog.md 는 남은 스토리만 적는다 (적힌 경로가 모두 있다)" bash -c "test -f '$A/docs/ui-catalog.md' && grep -oE '\`(packages|apps)/[^\` ]+\.stories\.tsx\`' '$A/docs/ui-catalog.md' | tr -d '\`' | while read -r f; do test -f '$A/'\$f || { echo missing \$f; exit 1; }; done"
check "AGENTS.md 에 에이전트 안내(스토리 먼저 · Patterns 목록)가 따라온다" bash -c "grep -q 'Storybook' '$A/AGENTS.md' && grep -q 'apps/storybook/src/patterns/ListPage.stories.tsx' '$A/AGENTS.md' && grep -q 'ui-catalog.md' '$A/AGENTS.md'"
check "날 요소 · 인라인 값 막는 ESLint 규칙과 그 테스트가 따라온다" bash -c "grep -q 'UI_ONLY' '$A/eslint.config.js' && test -f '$A/tests/eslint.uiOnly.test.ts' && test -f '$A/tests/stories.test.ts'"
check "node_modules · dist · .git 은 복사되지 않는다" bash -c "! find '$A' -name node_modules -o -name dist -o -name .git -o -name storybook-static | grep -q ."
check "소스 레포는 건드리지 않는다" bash -c "[ -z \"\$(find '$SRC' -newer '$MARKER' -type f -not -path '*/node_modules/*' -not -path '*/dist/*' -not -path '*/.git/*' 2>/dev/null | head -1)\" ]"
D="$TMP/a2"
stamp "$D" >/dev/null
check "같은 인자로 두 번 찍으면 결과가 같다" diff -r "$A" "$D"

echo "== 3b. 계정 수명주기 라우트 · --auth-methods"
check "스타터에 계정 화면 라우트(로그인 · 가입 · 메일 확인 · 비밀번호 재설정 · 계정 설정)가 따라온다" bash -c "grep -q 'createAuthRoutes' '$A/apps/acme-app/src/auth/routes.tsx' && grep -q 'accountRoutes' '$A/apps/acme-app/src/routes/routes.tsx' && test ! -e '$A/apps/acme-app/src/routes/LoginPage.tsx'"
check "auth 패키지는 ui 를 진짜 의존으로 갖는다 (화면을 그린다)" bash -c "grep -q '\"@skeleton/ui\"' '$A/packages/auth/package.json'"
check "기본 로그인 방법은 백엔드가 알려 준다(고정 목록 없음 — GET /auth/methods)" grep -q "DEFAULT_AUTH_METHODS = ''" "$A/apps/acme-app/src/auth/authConfig.ts"
check "라우트는 백엔드에 묻는 발견을 켠다(discovery)" grep -q "discovery:" "$A/apps/acme-app/src/auth/routes.tsx"
AM="$TMP/am"
expect_exit 0 "--auth-methods password,google 로 찍는다" stamp "$AM" --auth-methods password,google
check "목록이 앱 설정에 고정으로 심긴다(백엔드에 묻지 않고 이 방법)" grep -q "DEFAULT_AUTH_METHODS = 'password,google'" "$AM/apps/acme-app/src/auth/authConfig.ts"
AMS="$TMP/ams"
expect_exit 0 "SSR 스타터도 같은 옵션을 받는다" stamp "$AMS" --ssr --auth-methods magic-link
check "SSR 앱 설정에도 심긴다" grep -q "DEFAULT_AUTH_METHODS = 'magic-link'" "$AMS/apps/acme-app/src/auth/authConfig.ts"

echo "== 4. --packages realtime,notifications,storage,i18n"
B="$TMP/b"
expect_exit 0 "조합 2 를 찍는다" stamp "$B" --packages realtime,notifications,storage,i18n
want="api-client auth i18n legal notifications realtime storage theme time tokens ui"
[ "$(listing "$B/packages")" = "$want" ] && pass "고른 패키지가 더해진다 ($want)" || fail "packages: [$(listing "$B/packages")]"
[ "$(json "$B/apps/acme-app/package.json" 'Object.keys(p.dependencies).filter(d => d.startsWith("@skeleton/")).join(" ")')" = "$(json "$A/apps/acme-app/package.json" 'Object.keys(p.dependencies).filter(d => d.startsWith("@skeleton/")).join(" ")')" ] && pass "앱의 의존 줄은 늘지 않는다 (쓰기 시작할 때 한 줄을 더한다 — 안 쓰는 의존을 선언하면 루트 테스트가 막는다)" || fail "앱 의존이 바뀌었다"
[ -z "$(dangling_deps "$B" @skeleton)" ] && pass "끊어진 의존 없음" || fail "끊어진 의존: $(dangling_deps "$B" @skeleton)"
echo "$LAST_OUTPUT" | grep -q 'notifications' && pass "출력에 고른 패키지가 나온다" || fail "출력에 notifications 가 없다"
check "고른 패키지의 스토리가 따라오고 카탈로그에 적힌다" bash -c "test -f '$B/packages/notifications/src/NotificationBell.stories.tsx' && test -f '$B/packages/storage/src/useUpload.stories.tsx' && grep -q 'NotificationBell.stories.tsx' '$B/docs/ui-catalog.md' && ! grep -q 'Turnstile.stories.tsx' '$B/docs/ui-catalog.md'"
check "i18n 패키지(스토리 · README · 카탈로그 짝 맞춤 도구 @skeleton/i18n/testing)가 따라오고 카탈로그 표에 적힌다" bash -c "test -f '$B/packages/i18n/src/I18nProvider.stories.tsx' && test -f '$B/packages/i18n/README.md' && test -f '$B/packages/i18n/src/testing.ts' && grep -q 'I18nProvider.stories.tsx' '$B/docs/ui-catalog.md'"
[ "$(json "$B/packages/i18n/package.json" 'Object.keys(p.dependencies).sort().join(" ")')" = "@formatjs/icu-messageformat-parser intl-messageformat" ] && pass "i18n 은 외부 의존 둘(ICU 파서 · intl-messageformat)만 가진다" || fail "i18n 의존: $(json "$B/packages/i18n/package.json" 'Object.keys(p.dependencies).join(" ")')"

echo "== 4b. --packages board (게시판 — 보이는 부품 + 서버와 이은 부품 + 가짜 서버가 있는 패키지)"
BD="$TMP/bd"
expect_exit 0 "게시판을 찍는다" stamp "$BD" --packages board
want="api-client auth board legal theme time tokens ui"
[ "$(listing "$BD/packages")" = "$want" ] && pass "board 는 ui · api-client · time 으로 닫힌다 ($want)" || fail "packages: [$(listing "$BD/packages")]"
[ -z "$(dangling_deps "$BD" @skeleton)" ] && pass "끊어진 의존 없음" || fail "끊어진 의존: $(dangling_deps "$BD" @skeleton)"
[ "$(json "$BD/packages/board/package.json" 'Object.keys(p.dependencies).filter(d => d.startsWith("@skeleton/")).sort().join(" ")')" = "@skeleton/api-client @skeleton/time @skeleton/ui" ] && pass "board 의 @skeleton 의존은 api-client · time · ui 뿐" || fail "board 의존이 바뀌었다"
check "board 의 스토리 · 가짜 서버가 따라오고 카탈로그에 적힌다" bash -c "test -f '$BD/packages/board/src/ReactionBar.stories.tsx' && test -f '$BD/packages/board/src/stories/fakeBoard.ts' && grep -q 'ReactionBar.stories.tsx' '$BD/docs/ui-catalog.md' && ! grep -q 'NotificationBell.stories.tsx' '$BD/docs/ui-catalog.md'"
check "tests/support/ssrFixtures.ts 의 board 줄은 남는다(패키지가 있으니) — 다른 패키지의 줄은 이 폴더에 없어도 괜찮다" bash -c "grep -q \"'board#ReactionBar'\" '$BD/tests/support/ssrFixtures.ts'"
check "스토리가 쓰는 board 는 앱의 의존 줄을 늘리지 않는다 (쓰기 시작할 때 한 줄)" bash -c "! grep -q '@skeleton/board' '$BD/apps/acme-app/package.json'"

echo "== 4c. --packages seo,marketing (공개 페이지: 랜딩 · 요금제 · 약관 · 동의 배너 · 404 + 머리 · 사이트맵 — 앱이 없어도 패키지 · 스토리 · Patterns 가 닫힌다)"
MK="$TMP/mk"
expect_exit 0 "seo · marketing 을 찍는다" stamp "$MK" --packages seo,marketing
want="api-client auth legal marketing seo theme time tokens ui"
[ "$(listing "$MK/packages")" = "$want" ] && pass "marketing 은 ui · time 으로, seo 는 아무것도 없이 닫힌다 ($want)" || fail "packages: [$(listing "$MK/packages")]"
[ -z "$(dangling_deps "$MK" @skeleton)" ] && pass "끊어진 의존 없음" || fail "끊어진 의존: $(dangling_deps "$MK" @skeleton)"
[ "$(json "$MK/packages/marketing/package.json" 'Object.keys(p.dependencies).sort().join(" ")')" = "@skeleton/time @skeleton/ui" ] && pass "marketing 의 의존은 time · ui 뿐 (외부 의존 0)" || fail "marketing 의존: $(json "$MK/packages/marketing/package.json" 'Object.keys(p.dependencies).join(" ")')"
[ "$(json "$MK/packages/seo/package.json" 'Object.keys(p.dependencies || {}).length')" = "0" ] && pass "seo 는 의존이 없다 (react 는 peer)" || fail "seo 의존"
check "Patterns/Landing · Pricing · LegalDocument · NotFound 가 패키지와 함께 따라오고 카탈로그에 적힌다" bash -c "for f in Landing Pricing LegalDocument NotFound; do test -f '$MK/packages/marketing/src/patterns/'\$f.stories.tsx && grep -q \"patterns/\$f.stories.tsx\" '$MK/docs/ui-catalog.md' || exit 1; done"
check "seo 의 스토리 · 마크다운 부품(MarkdownView — ui)도 카탈로그에 적힌다" bash -c "grep -q 'packages/seo/src/Seo.stories.tsx' '$MK/docs/ui-catalog.md' && grep -q 'MarkdownView.stories.tsx' '$MK/docs/ui-catalog.md'"
check "고르지 않았으면(기본 조합) marketing · seo 의 스토리는 카탈로그에 없다" bash -c "! grep -qE 'packages/(marketing|seo)/' '$A/docs/ui-catalog.md'"
check "앱의 의존 줄은 늘지 않는다 (쓰기 시작할 때 한 줄)" bash -c "! grep -qE '@skeleton/(marketing|seo)' '$MK/apps/acme-app/package.json'"
SRK="$TMP/srk"
expect_exit 0 "--ssr 는 seo 를 스스로 가져온다(첫 응답이 머리를 쓴다)" stamp "$SRK" --ssr
[ "$(listing "$SRK/packages")" = "api-client auth legal seo theme time tokens ui" ] && pass "SSR 앱의 패키지에 seo 가 있다" || fail "ssr packages: [$(listing "$SRK/packages")]"

echo "== 5. --scope @acme --packages payment"
C="$TMP/c"
expect_exit 0 "조합 3 을 찍는다" stamp "$C" --scope @acme --packages payment
want="api-client auth legal payment theme time tokens ui"
[ "$(listing "$C/packages")" = "$want" ] && pass "패키지 ($want)" || fail "packages: [$(listing "$C/packages")]"
[ "$(json "$C/packages/payment/package.json" 'p.name')" = "@acme/payment" ] && pass "패키지 이름이 @acme/payment" || fail "패키지 이름"
[ "$(json "$C/apps/acme-app/package.json" 'p.dependencies["@acme/ui"]')" = "workspace:*" ] && pass "앱의 의존이 @acme/* 로 바뀐다" || fail "앱 의존 스코프"
if grep -rIl -e '@skeleton' "$C" --exclude-dir=node_modules --exclude=pnpm-lock.yaml 2>/dev/null | grep -q .; then
  fail "@skeleton 이 남았다 (pnpm-lock.yaml 제외): $(grep -rIl -e '@skeleton' "$C" --exclude-dir=node_modules --exclude=pnpm-lock.yaml | head -5 | tr '\n' ' ')"
else pass "@skeleton 이 (잠금 파일 말고는) 어디에도 남지 않는다"; fi
check "정규식 안의 이스케이프된 @skeleton\\/ 도 바뀐다 (tests/support/workspaceRules.ts)" bash -c "grep -q '@acme' '$C/tests/support/workspaceRules.ts' && ! grep -qF '@skeleton' '$C/tests/support/workspaceRules.ts'"
check "토큰 확장 키 \$extensions.skeleton 은 스코프가 아니라서 그대로다" grep -q '"skeleton"' "$C/packages/tokens/tokens.json"
[ -z "$(dangling_deps "$C" @acme)" ] && pass "끊어진 의존 없음" || fail "끊어진 의존: $(dangling_deps "$C" @acme)"

echo "== 6. --with-workbench"
W="$TMP/w"
expect_exit 0 "워크벤치를 함께 찍는다" stamp "$W" --with-workbench
check "apps/workbench 가 남고 dev:workbench 스크립트가 있다" bash -c "test -d '$W/apps/workbench' && node -e \"process.exit(JSON.parse(require('fs').readFileSync('$W/package.json','utf8')).scripts['dev:workbench'] ? 0 : 1)\""
want="api-client auth captcha-turnstile legal notifications payment realtime storage theme time tokens ui"
[ "$(listing "$W/packages")" = "$want" ] && pass "워크벤치가 쓰는 패키지 전부가 따라온다" || fail "packages: [$(listing "$W/packages")]"
[ -z "$(dangling_deps "$W" @skeleton)" ] && pass "끊어진 의존 없음" || fail "끊어진 의존: $(dangling_deps "$W" @skeleton)"

echo "== 7. --without-storybook (스토리집을 깨끗이 뗀다)"
NS="$TMP/ns"
expect_exit 0 "스토리집 없이 찍는다" stamp "$NS" --without-storybook
check "apps/storybook · 스토리 파일 · 스토리가 쓰던 가짜(src/stories/)가 하나도 없다" bash -c "test ! -e '$NS/apps/storybook' && [ -z \"\$(find '$NS/packages' '$NS/apps' -not -path '*/node_modules/*' \\( -name '*.stories.tsx' -o -path '*/src/stories' \\) | head -1)\" ]"
[ "$(json "$NS/package.json" '["storybook", "storybook:build", "test:stories"].every((k) => p.scripts[k] === undefined) && Object.keys(p.devDependencies).every((d) => !/storybook|playwright/.test(d))')" = "true" ] && pass "루트 스크립트 · 의존에 스토리집이 없다" || fail "루트에 스토리집 흔적: $(json "$NS/package.json" 'JSON.stringify(Object.keys(p.devDependencies).filter((d) => /storybook|playwright/.test(d)))')"
check "스토리 전용 테스트 · 카탈로그가 없다 (tests/stories.test.ts · docs/ui-catalog.md)" bash -c "test ! -e '$NS/tests/stories.test.ts' && test ! -e '$NS/docs/ui-catalog.md'"
check "스토리 때문에만 선언했던 @skeleton/ui devDependency 도 패키지에서 걷힌다 (theme · time — auth 는 화면을 그려서 진짜 의존이다)" bash -c "! grep -q '@skeleton/ui' '$NS/packages/theme/package.json' '$NS/packages/time/package.json' && grep -q '\"@skeleton/ui\"' '$NS/packages/auth/package.json'"
check "앱 · 패키지 · 문서 · CI · 루트 설정 어디에도 storybook 이 남지 않는다 (잠금 파일 · .gitignore · 예약 이름 목록 eslint.config.js · 도구 목록 tests/ 제외)" bash -c "! grep -rIil --exclude-dir=node_modules --exclude-dir=tests --exclude=pnpm-lock.yaml --exclude=.gitignore --exclude=.prettierignore --exclude=eslint.config.js storybook '$NS'"
check "CI 워크플로에 스토리 잡이 없다" bash -c "! grep -qi 'stories' '$NS/.github/workflows/ci.yml'"
check "날 요소를 막는 ESLint 규칙은 남는다 (부품은 그대로 있다)" bash -c "grep -q 'UI_ONLY' '$NS/eslint.config.js' && test -f '$NS/tests/eslint.uiOnly.test.ts'"
[ -z "$(dangling_deps "$NS" @skeleton)" ] && pass "끊어진 의존 없음" || fail "끊어진 의존: $(dangling_deps "$NS" @skeleton)"

echo "== 8. --ssr (서버 렌더 스타터가 apps/starter 대신 앱이 된다)"
SR="$TMP/sr"
expect_exit 0 "SSR 스타터를 찍는다" stamp "$SR" --ssr
check "앱은 apps/acme-app 하나(+ 스토리집) — 서버 렌더 앱(server/main.ts · src/entry-server.tsx · Dockerfile)이고 apps/starter · apps/starter-ssr 는 없다" bash -c "test -f '$SR/apps/acme-app/server/main.ts' && test -f '$SR/apps/acme-app/src/entry-server.tsx' && test -f '$SR/apps/acme-app/Dockerfile' && test ! -e '$SR/apps/starter' && test ! -e '$SR/apps/starter-ssr' && test ! -e '$SR/apps/workbench' && test -d '$SR/apps/storybook'"
[ "$(json "$SR/apps/acme-app/package.json" 'p.name')" = "acme-app" ] && pass "앱 package.json 이름" || fail "SSR 앱 이름"
[ "$(json "$SR/apps/acme-app/package.json" 'Object.keys(p.scripts).filter((k) => ["dev", "build", "start"].includes(k)).join(" ")')" = "dev build start" ] && pass "pnpm --filter acme-app dev · build · start 가 있다" || fail "SSR 스크립트"
check "앱 이름이 문서 제목 · 헤더 · Dockerfile · .env.example 에 들어간다 (src/appName.ts 한 줄)" bash -c "grep -q \"APP_NAME = 'acme-app'\" '$SR/apps/acme-app/src/appName.ts' && grep -q 'ARG APP=acme-app' '$SR/apps/acme-app/Dockerfile' && head -1 '$SR/apps/acme-app/.env.example' | grep -q 'acme-app'"
[ "$(json "$SR/package.json" 'p.scripts.dev')" = "pnpm --filter acme-app dev" ] && pass "pnpm dev 가 SSR 앱을 가리킨다" || fail "SSR dev 스크립트: $(json "$SR/package.json" 'p.scripts.dev')"
check "스켈레톤 전용 앱 이름(starter-ssr)이 코드 · 문서에 남지 않는다 (잠금 파일 · 예약 이름 목록(eslint.config.js) · 「~에서 이름만 바뀌었다」(AGENTS.md) · 카탈로그 도구(scripts/capabilities.d) 제외)" bash -c "! grep -rIl --exclude-dir=node_modules --exclude-dir=capabilities.d --exclude=pnpm-lock.yaml --exclude=eslint.config.js --exclude=AGENTS.md 'starter-ssr' '$SR'"
check "eslint 의 앱 이름 막기에 새 앱 이름이 더해진다" grep -q "'acme-app/\*\*'" "$SR/eslint.config.js"
want="api-client auth legal seo theme time tokens ui"
[ "$(listing "$SR/packages")" = "$want" ] && pass "패키지는 SSR 스타터가 쓰는 것 + 도구만 남는다 ($want)" || fail "packages: [$(listing "$SR/packages")]"
[ -z "$(dangling_deps "$SR" @skeleton)" ] && pass "끊어진 의존 없음" || fail "끊어진 의존: $(dangling_deps "$SR" @skeleton)"
check "README · CLAUDE 가 SSR 앱의 실행 · 배포 방법을 말한다" bash -c "grep -q 'pnpm --filter acme-app start' '$SR/README.md' && grep -q 'entry-server' '$SR/AGENTS.md'"
check "tests/ssr.safety.test.ts(모든 패키지가 서버에서 그려지는가)는 따라온다" test -f "$SR/tests/ssr.safety.test.ts"
SRS="$TMP/srs"
expect_exit 0 "--ssr --without-storybook 도 찍힌다" stamp "$SRS" --ssr --without-storybook
check "서버 렌더 앱만 남는다 (apps/acme-app) — 스토리집 없이" bash -c "test -f '$SRS/apps/acme-app/server/main.ts' && test ! -e '$SRS/apps/storybook' && test ! -e '$SRS/apps/starter-ssr'"

echo "== 9. --with-sample (참조 앱 apps/sample 을 함께 가져간다)"
WS="$TMP/ws"
expect_exit 0 "샘플을 함께 찍는다" stamp "$WS" --with-sample
check "apps/sample 이 이름 그대로 apps/acme-app 옆에 남는다" bash -c "test -f '$WS/apps/sample/package.json' && test -d '$WS/apps/acme-app' && test -d '$WS/apps/storybook'"
[ "$(json "$WS/apps/sample/package.json" 'p.name')" = "sample" ] && pass "샘플 앱 이름은 그대로 sample" || fail "샘플 앱 이름"
want="api-client app-control auth author-profile board booking captcha-turnstile dashboard i18n inquiry legal marketing notifications payment push realtime reviews rewards search seo storage theme time tokens ui video waiting-room workspace"
[ "$(listing "$WS/packages")" = "$want" ] && pass "샘플이 쓰는 패키지(i18n · inquiry · marketing · payment · push · reviews · rewards · search · seo · workspace 포함)가 따라온다 ($want)" || fail "packages: [$(listing "$WS/packages")]"
[ -z "$(dangling_deps "$WS" @skeleton)" ] && pass "끊어진 의존 없음" || fail "끊어진 의존: $(dangling_deps "$WS" @skeleton)"
check "eslint 의 앱 이름 막기에 sample 과 새 앱 이름이 모두 있다" bash -c "grep -q \"'sample/\*\*'\" '$WS/eslint.config.js' && grep -q \"'acme-app/\*\*'\" '$WS/eslint.config.js'"
check "새 앱 이름 acme-app 은 샘플과 별개다 (샘플은 acme-app 으로 바뀌지 않는다)" bash -c "! grep -rIl --exclude-dir=node_modules --exclude=pnpm-lock.yaml 'acme-app' '$WS/apps/sample'"
check "AGENTS.md · README 가 샘플 앱을 한 줄로 안내한다" bash -c "grep -q 'apps/sample' '$WS/AGENTS.md' && grep -q 'apps/sample' '$WS/README.md'"
check "표식 주석(sample:start/end · sample-e2e-job · skeleton-only)은 남지 않는다" bash -c "! grep -rIE --exclude-dir=node_modules --exclude=pnpm-lock.yaml 'sample:(start|end)|sample-e2e-job|skeleton-only' '$WS'"
check "찍힌 AGENTS.md 에 \"이 레포는 뼈대다\" 가 남지 않는다" bash -c "! grep -q '이 레포는 뼈대다' '$WS/AGENTS.md'"
WSS="$TMP/wss"
expect_exit 0 "--with-sample --ssr --without-storybook --scope @acme 도 함께 찍힌다" stamp "$WSS" --with-sample --ssr --without-storybook --scope @acme
check "SSR 앱 + 샘플 (스토리집 없이), 스코프가 샘플에도 적용된다" bash -c "test -f '$WSS/apps/acme-app/server/main.ts' && test -f '$WSS/apps/sample/package.json' && test ! -e '$WSS/apps/storybook' && grep -q '@acme/ui' '$WSS/apps/sample/package.json'"
[ -z "$(dangling_deps "$WSS" @acme)" ] && pass "끊어진 의존 없음" || fail "끊어진 의존: $(dangling_deps "$WSS" @acme)"

# 샘플에 딸린 도구(루트 스크립트 · CI 잡 · 문서 표식)를 가려내는 일꾼을 가짜로 심은 복사본으로 확인한다 — 샘플 도구가 실제로 들어오기 전에도, 이후 바뀌어도 맞는지 본다
SEED="$TMP/seed"
node "$HELPER" copy "$SRC" "$SEED"
node -e '
  const fs = require("fs"), path = require("path")
  const root = process.argv[1]
  const pj = path.join(root, "package.json"); const p = JSON.parse(fs.readFileSync(pj, "utf8"))
  p.scripts["dev:sample"] = "pnpm --filter sample dev"; p.scripts["e2e:sample"] = "pnpm --filter sample e2e"
  fs.writeFileSync(pj, JSON.stringify(p, null, 2) + "\n")
  const ci = path.join(root, ".github/workflows/ci.yml"); let t = fs.readFileSync(ci, "utf8")
  if (!t.includes("sample-e2e-job:start")) t = t.trimEnd() + "\n\n  # sample-e2e-job:start\n  sample-e2e:\n    runs-on: ubuntu-latest\n    steps:\n      - run: echo e2e\n  # sample-e2e-job:end\n"
  fs.writeFileSync(ci, t)
' "$SEED"
SEEDKEEP() { node "$HELPER" plan "$SEED" 0 '' 0 "$1" | sed -n 's/^keep //p' | tr '\n' ',' | sed 's/,$//'; }
SEED0="$TMP/seed0"; SEED1="$TMP/seed1"
cp -R "$SEED" "$SEED0"; cp -R "$SEED" "$SEED1"
node "$HELPER" apply "$SEED0" acme-app @skeleton 0 "$(SEEDKEEP 0)" 0 1 0
node "$HELPER" apply "$SEED1" acme-app @skeleton 0 "$(SEEDKEEP 1)" 0 1 1
[ "$(json "$SEED0/package.json" '["dev:sample", "e2e:sample"].every((k) => p.scripts[k] === undefined)')" = "true" ] && ! grep -q 'sample' "$SEED0/.github/workflows/ci.yml" && test ! -e "$SEED0/apps/sample" && pass "샘플 없이 찍으면 심은 루트 스크립트 · CI 잡(sample-e2e-job)이 떨어진다" || fail "샘플 도구가 남았다"
[ "$(json "$SEED1/package.json" '["dev:sample", "e2e:sample"].every((k) => typeof p.scripts[k] === "string")')" = "true" ] && grep -q 'sample-e2e:' "$SEED1/.github/workflows/ci.yml" && ! grep -q 'sample-e2e-job' "$SEED1/.github/workflows/ci.yml" && pass "--with-sample 이면 스크립트 · CI 잡이 남고 표식 줄만 걷힌다" || fail "샘플 도구가 사라졌거나 표식이 남았다"
check "ci.yml 은 두 경우 모두 올바른 YAML 들여쓰기 그대로다 (stories 잡이 온전)" bash -c "grep -q '^  stories:' '$SEED0/.github/workflows/ci.yml' && grep -q '^  stories:' '$SEED1/.github/workflows/ci.yml'"

echo "== 11. 카탈로그가 따라간다 (capabilities.json · docs/capabilities.md · llms.txt — 고른 것만 + 스켈레톤으로 가는 길)"
cat_ids() { json "$1/capabilities.json" 'p.capabilities.map((e) => e.id).join(" ")'; }
for d in "$A" "$BD" "$NS" "$SR" "$WS" "$C"; do
  check "$(basename "$d"): capabilities.json · docs/capabilities.md · llms.txt 가 있고 capabilities:check 가 통과한다" bash -c "test -f '$d/capabilities.json' && test -f '$d/docs/capabilities.md' && test -f '$d/llms.txt' && test -f '$d/docs/capabilities.schema.json' && cd '$d' && node scripts/build-capabilities.mjs --check"
done
[ "$(json "$A/capabilities.json" 'p.mode + " " + p.skeleton.name')" = "project react-skeleton" ] && pass "찍힌 카탈로그는 project 모드이고 스켈레톤을 가리킨다" || fail "mode/skeleton: $(json "$A/capabilities.json" 'p.mode + " " + JSON.stringify(p.skeleton)')"
case " $(cat_ids "$A") " in *" app-acme-app "*) pass "앱 항목이 새 이름으로 바뀐다 (app-acme-app)";; *) fail "앱 항목: $(cat_ids "$A")";; esac
case " $(cat_ids "$A") " in *" board "*|*" script-new-project "*|*" app-starter "*) fail "기본 조합에 없어야 할 항목: $(cat_ids "$A")";; *) pass "고르지 않은 것(board)과 스켈레톤 도구(script-new-project)와 안 쓴 스타터는 없다";; esac
[ "$(json "$A/capabilities.json" 'p.omitted.some((o) => o.id === "board" && o.stampFlag === "--packages board")')" = "true" ] && pass "빠진 것은 omitted 에 켜는 법과 함께 적힌다 (board)" || fail "omitted 에 board 없음"
case " $(cat_ids "$BD") " in *" board "*) pass "--packages board 면 board 항목이 따라온다";; *) fail "board 항목 없음: $(cat_ids "$BD")";; esac
case " $(cat_ids "$SR") " in *" app-acme-app "*) pass "--ssr 의 앱 항목도 app-acme-app (starter-ssr 가 아니라)";; *) fail "ssr 앱 항목: $(cat_ids "$SR")";; esac
case " $(cat_ids "$WS") " in *" app-sample "*) pass "--with-sample 이면 app-sample 이 따라온다";; *) fail "app-sample 없음: $(cat_ids "$WS")";; esac
case " $(cat_ids "$NS") " in *" app-storybook "*) fail "스토리집 없이 찍었는데 app-storybook 이 있다";; *) pass "--without-storybook 이면 app-storybook 항목이 없다";; esac
[ "$(json "$C/capabilities.json" 'p.scope')" = "@acme" ] && pass "--scope 가 카탈로그에도 적용된다 (@acme)" || fail "scope: $(json "$C/capabilities.json" 'p.scope')"
check "AGENTS.md · README 가 카탈로그를 먼저 읽으라고 안내한다" bash -c "grep -q 'llms.txt' '$A/AGENTS.md' && grep -q 'capabilities.json' '$A/AGENTS.md' && grep -q 'capabilities.json' '$A/README.md'"
check "스켈레톤 전용(레시피 · stampCheck · siblingCheck · new-project 전용 테스트)은 따라오지 않는다 · 일반 가드 테스트는 따라온다" bash -c "test ! -e '$A/docs/new-project-recipe.md' && test ! -e '$A/scripts/capabilities.d/stampCheck.mjs' && test ! -e '$A/scripts/capabilities.d/siblingCheck.mjs' && test ! -e '$A/tests/capabilities.skeleton.test.ts' && test -f '$A/tests/capabilities.test.ts' && test -f '$A/scripts/build-capabilities.mjs'"
check "package.json 에 capabilities · capabilities:check 스크립트가 있다" bash -c "node -e \"const s=JSON.parse(require('fs').readFileSync('$A/package.json','utf8')).scripts;process.exit(s.capabilities&&s['capabilities:check']?0:1)\""

echo "== 12. 레시피(docs/new-project-recipe.md)의 작업 예 명령을 그대로 찍는다"
RECIPE_IDS=""
while IFS="$(printf '\t')" read -r rid rargs; do
  [ -n "$rid" ] || continue
  RD="$TMP/recipe-$rid"
  # shellcheck disable=SC2086
  expect_exit 0 "레시피 예 $rid: new-project.sh <target> acme-app $rargs" bash "$SCRIPT" "$RD" acme-app $rargs
  rscope="@skeleton"; case "$rargs" in *"--scope @acme"*) rscope="@acme";; esac
  [ -z "$(dangling_deps "$RD" "$rscope")" ] && pass "레시피 예 $rid: 끊어진 의존 없음" || fail "레시피 예 $rid 끊어진 의존: $(dangling_deps "$RD" "$rscope")"
  check "레시피 예 $rid: 카탈로그 검사가 통과한다" bash -c "cd '$RD' && node scripts/build-capabilities.mjs --check"
  RECIPE_IDS="$RECIPE_IDS $rid"
done <<EOF2
$RECIPES
EOF2
[ "$(printf '%s\n' $RECIPE_IDS | grep -c .)" -ge 3 ] && pass "레시피의 작업 예가 3개 이상이다 ($RECIPE_IDS)" || fail "레시피 작업 예: [$RECIPE_IDS]"

# 스토리의 기준 — 레시피 첫 예는 --core · --full 에서 늘 test:stories 까지 돈다
STORIES_BASE="$TMP/recipe-$(printf '%s\n' "$RECIPES" | head -1 | cut -f1)"
stories_covered() { # stories_covered <dir> — 스토리 시험이 읽는 것(스토리집 · 패키지 · 루트 설정 · 루트 의존)이 모두 기준에 바이트까지 같게 있나
  local dir="$1" base="$STORIES_BASE" part
  for part in "$dir"/packages/* "$dir/apps/storybook" "$dir/pnpm-workspace.yaml" "$dir/tsconfig.base.json" "$dir/tsconfig.json"; do
    diff -rq "$part" "$base/${part#"$dir/"}" >/dev/null 2>&1 || return 1
  done
  local deps='JSON.stringify([p.dependencies, p.devDependencies, p.pnpm, p.packageManager])'
  [ "$(json "$dir/package.json" "$deps")" = "$(json "$base/package.json" "$deps")" ]
}
echo "== 13. 스토리를 두 번 돌리지 않는 판정 (stories_covered)"
CV="$TMP/covered"; mkdir -p "$CV/apps"
cp -R "$STORIES_BASE/packages" "$STORIES_BASE/package.json" "$STORIES_BASE/pnpm-workspace.yaml" "$STORIES_BASE/tsconfig.base.json" "$STORIES_BASE/tsconfig.json" "$CV"
cp -R "$STORIES_BASE/apps/storybook" "$CV/apps/storybook"
rm -rf "${CV:?}/packages/board"
stories_covered "$CV" && pass "패키지가 적고 나머지가 같으면 기준이 대신한다" || fail "같은 내용인데 다르다고 본다"
echo "// 다름" >> "$CV/packages/ui/src/index.ts"
stories_covered "$CV" && fail "패키지가 달라졌는데 기준이 대신한다고 본다" || pass "패키지 파일 하나라도 다르면 스스로 돈다"
stories_covered "$C" && fail "스코프가 다른데 기준이 대신한다고 본다" || pass "스코프를 바꾼 조합은 스스로 돈다"

if [ "$MODE" != "--quick" ]; then
  echo "== 10. 조합마다 pnpm install · format · lint · typecheck · test · build ($COMPOSITIONS)"
  verify_composition() { # verify_composition <dir> <이름> [stories] — stories 면 storybook:build 와 test:stories(진짜 브라우저)도 돈다
    local dir="$1" name="$2" with_stories="${3:-}" started ended group step idle pids pid i broken times="" note=""
    # 한 줄 = 나란히 도는 묶음(| 로 나눈다). 읽기만 하는 검사만 묶는다 — test 와 build 는 dist 와 임시 설정 파일을 쓰므로 혼자 돈다. format:check 는 test 뒤 — 시험이 파일을 고치면 잡는다
    local groups=("install --no-frozen-lockfile --prefer-offline" "format" "tokens:check|capabilities:check|lint|typecheck" "test" "format:check" "build")
    if [ -n "$with_stories" ]; then
      groups+=("storybook:build")
      if [ "$dir" != "$STORIES_BASE" ] && stories_covered "$dir"; then note=" · test:stories 는 여기서 안 돌았다 — 내용이 같은 $(basename "$STORIES_BASE") 가 대신한다(--only 로 하나만 돌렸으면 그것도 돌려야 한다)"
      else groups+=("exec playwright install ${CI:+--with-deps }chromium" "test:stories"); fi
    fi
    started="$(date +%s)"
    for group in "${groups[@]}"; do
      local steps=(); IFS='|' read -r -a steps <<< "$group"
      pids=()
      for step in "${steps[@]}"; do
        # 워치독: rolldown(rc) 교착으로 멈추면 끊고 다시 돈다(README "알려진 함정"). 내려받기 단계는 CPU 를 안 써도 멀쩡해 시간 한도만 둔다
        case "$step" in install*|exec\ playwright*) idle=100000 ;; *) idle=180 ;; esac
        (
          cd "$dir"; step_started="$(date +%s)"; code=0
          node "$SRC/scripts/with-watchdog.mjs" --wall 900 --idle "$idle" --retries 2 -- pnpm $step > "$TMP/$name-${step%% *}.log" 2>&1 || code=$?
          echo "$(($(date +%s) - step_started))" > "$TMP/$name-${step%% *}.seconds"
          exit "$code"
        ) &
        pids+=("$!")
      done
      broken=0; i=0
      for pid in "${pids[@]}"; do # 하나가 실패해도 묶음을 끝까지 기다린다 — 남은 것이 도는 폴더를 다음 조합이 지우지 않게
        step="${steps[$i]%% *}"; i=$((i + 1))
        if wait "$pid"; then times="$times $step $(cat "$TMP/$name-$step.seconds")"; continue; fi
        broken=1
        fail "$name: pnpm $step 실패 ($(cat "$TMP/$name-$step.seconds")초) — 로그 마지막 줄:"
        tail -25 "$TMP/$name-$step.log" | sed 's/^/      /'
      done
      [ "$broken" = 0 ] || return 0
    done
    ended="$(date +%s)"
    pass "$name: 통과 ($((ended - started))초 —$times)$note"
  }
  for name in $COMPOSITIONS; do
    case "$name" in
      1-defaults) verify_composition "$A" "$name" ;;
      2-packages) verify_composition "$B" "$name" stories ;;
      3-scope-payment) verify_composition "$C" "$name" ;;
      4-ssr-without-storybook) verify_composition "$SRS" "$name" ;;
      5-with-sample) verify_composition "$WS" "$name" ;;
      6-board) verify_composition "$BD" "$name" stories ;;
      7-seo-marketing) verify_composition "$MK" "$name" stories ;;
      recipe-*) # 레시피의 작업 예 — 적힌 그대로 찍은 것을 정말 돌려 본다(첫 예는 스토리까지)
        if [ "$TMP/$name" = "$STORIES_BASE" ]; then verify_composition "$TMP/$name" "$name" stories; else verify_composition "$TMP/$name" "$name"; fi ;;
      *) fail "돌릴 줄 모르는 조합: $name" ;;
    esac
  done
fi

echo
if [ "$FAILURES" -gt 0 ]; then
  echo "FAIL: $FAILURES 개 실패 ($MODE)"
  exit 1
fi
echo "all passed ($MODE)"
