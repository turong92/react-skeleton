# nginx 컨테이너 배포 (선택)

SPA 앱 한 개를 이미지 하나로 — 빌드한 `dist/` 를 nginx 가 주고 같은 출처의 `/api/v1/` · `/ws/notifications` 를 백엔드로 넘긴다(CORS 불필요). 컨테이너 하나를 받는 곳(Cloud Run 등)에 쓴다. Cloudflare Pages(`.github/workflows/deploy-pages.yml`) · Caddy 를 쓰면 이것은 필요 없다. 서버 렌더 앱은 앱 폴더의 `Dockerfile`.

| 파일                      | 하는 일                                                                                                                                             |
| ------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Dockerfile`              | 1단계 `pnpm install --frozen-lockfile` → `pnpm --filter <APP> build`, 2단계 비루트 nginx(`nginx-unprivileged`, uid 101)                             |
| `nginx.conf.template`     | SPA 서빙 · `/api/v1/` · `/ws/notifications` 프록시 · 엣지 헤더. 시작할 때 nginx 이미지가 `${…}` 를 환경변수로 채운다                                |
| `env.envsh`               | nginx 전에 환경변수의 기본값을 채우고 검사한다(없는 `API_UPSTREAM` · 경로가 붙은 주소 · 잘못된 포트 · 겹치거나 예약된 헤더 이름 · 설정을 깨는 글자) |
| `Dockerfile.dockerignore` | 빌드 컨텍스트 제외 목록(BuildKit)                                                                                                                   |

## 실행

빌드 컨텍스트는 레포 루트, `APP` 은 `apps/` 아래 앱 이름(필수):

```bash
docker build -f deploy/nginx/Dockerfile --build-arg APP=<앱> -t <앱>-web .
docker run --rm -p 8080:8080 -e API_UPSTREAM=http://<백엔드 호스트>:8080 <앱>-web
```

설치는 `--frozen-lockfile` 이라 `pnpm-lock.yaml` 이 워크스페이스와 맞아야 한다(찍은 직후면 `pnpm install --no-frozen-lockfile` 결과를 먼저 커밋). `VITE_API_BASE_URL` 은 주지 않는다 — 앱이 상대 주소 `/api/v1` 로 부르고 nginx 가 받는다. 그 밖의 `VITE_*`(`VITE_SITE_URL` 등)는 빌드 때 굳으므로 필요하면 Dockerfile 의 빌드 단계에 `ARG` · `ENV` 로 더한다.

| 환경변수                | 기본값             | 뜻                                                                                                                                                                                                                               |
| ----------------------- | ------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `API_UPSTREAM`          | (필수)             | 백엔드 `scheme://호스트[:포트]` — 경로 · 끝의 `/` 없이(요청 경로 `/api/v1/…` · `/ws/notifications` 가 그대로 간다). `Host` · TLS SNI 는 이 호스트, https 면 인증서를 확인한다. 호스트는 영문 · 숫자 · `._-`(IPv6 주소는 안 된다) |
| `PORT`                  | `8080`             | 듣는 포트(Cloud Run 이 주는 값)                                                                                                                                                                                                  |
| `FORWARDED_PROTO`       | `https`            | 백엔드에 보내는 `X-Forwarded-Proto`(`http` · `https`)와 그 포트 `X-Forwarded-Port`(443 · 80). 브라우저가 보낸 값은 쓰지 않는다 — 앞단이 TLS 를 끝내는 배포의 기본값, 앞단 없이 http 로 바로 열면 `http`                          |
| `EDGE_SECRET`           | (비어 있음)        | 백엔드에 보낼 엣지 비밀. 비면 그 헤더를 보내지 않는다. 영문 · 숫자 · `._~+/=-` 만(`openssl rand -hex 32`)                                                                                                                        |
| `EDGE_SECRET_HEADER`    | `X-Origin-Auth`    | 엣지 비밀을 싣는 헤더 이름. 세 이름은 서로 겹칠 수 없고(대소문자 무시) `Host` · `Connection` · `Upgrade` · `Content-Length` · `Forwarded` · `X-Forwarded-*` · `X-Real-IP` 는 못 쓴다                                             |
| `CLIENT_IP_HEADER`      | `CF-Connecting-IP` | 클라이언트 주소를 싣는 헤더 이름                                                                                                                                                                                                 |
| `CLIENT_COUNTRY_HEADER` | `CF-IPCountry`     | 나라 헤더 이름 — 이 nginx 는 나라를 모르므로 늘 비워(지워) 보낸다                                                                                                                                                                |

헤더 이름 기본값은 kotlin-skeleton 의 클라이언트 IP 방식 `edge-secret` 이 지금 읽는 이름(Cloudflare 앞단을 가정)이다. 백엔드에서 이 이름을 바꾸는 설정은 kotlin-skeleton 의 별도 PR 로 들어온다 — 이름을 바꾸면 양쪽을 같이 바꾼다.

| 이 이미지(환경변수)     | 백엔드 설정(kotlin-skeleton)                | 기본값             |
| ----------------------- | ------------------------------------------- | ------------------ |
| `EDGE_SECRET_HEADER`    | `skeleton.web.client-ip.origin-auth-header` | `X-Origin-Auth`    |
| `CLIENT_IP_HEADER`      | `skeleton.web.client-ip.client-ip-header`   | `CF-Connecting-IP` |
| `CLIENT_COUNTRY_HEADER` | `skeleton.web.client-ip.country-header`     | `CF-IPCountry`     |

백엔드가 Cloudflare 뒤에 있으면 Cloudflare 가 들어온 `CF-Connecting-IP` 를 403 으로 막으므로 이름을 바꿔야 한다.

## 무엇을 하나

- **SPA**: 없는 경로는 `index.html`(깊은 주소). `/assets/`(이름에 내용 해시)는 `Cache-Control: public, max-age=31536000, immutable`, 없는 파일은 404. 그 밖(`index.html` · `public/` 파일)은 `no-cache`. 모든 응답에 `X-Content-Type-Options: nosniff`.
- **SPA 캐시**: 긴 캐시 헤더는 성공 응답에만 붙는다 — 없는 `/assets/` 파일의 404 는 캐시되지 않는다.
- **`/api/v1/` · `/ws/notifications` 프록시**(같은 처리): REST · SSE 는 `/api/v1/…`, STOMP WebSocket 은 `/ws/notifications`(realtime 패키지가 API 주소의 출처에 붙인다). 전달 헤더는 이 nginx 가 다시 쓴다 — `X-Forwarded-For`(클라이언트 주소), `X-Forwarded-Host`(이 nginx 가 받은 `Host` = 공개 호스트), `X-Forwarded-Proto`(`FORWARDED_PROTO`), `X-Forwarded-Port`(https 면 443 · http 면 80). 백엔드는 이것으로 공개 주소를 안다(여러 프로젝트 모드의 프로젝트 고르기 · 메일 링크). 브라우저가 보낸 같은 이름의 값은 덮어쓰고, `Forwarded` · `X-Forwarded-Prefix` · `X-Real-IP` 는 지운다. 백엔드로 가는 `Host` 는 백엔드 호스트. WebSocket 업그레이드(`Upgrade` · `Connection`)를 넘기고, SSE 를 위해 버퍼링을 끄고 읽기 제한을 1시간으로 둔다. https 백엔드는 이미지의 CA 묶음(`/etc/ssl/certs/ca-certificates.crt`)으로 인증서와 이름을 확인한다(자체 서명 · 만료 · 이름 불일치는 502). `API_UPSTREAM` 의 이름은 nginx 가 직접 찾으므로(`/etc/hosts` · 검색 도메인을 보지 않는다) 전체 이름이나 IP 로 준다. 그 밖의 경로(`/api/v1/` 밖의 내부 API · 다른 `/ws/…`)는 넘기지 않는다 — 엣지와 같은 범위.
- **엣지 헤더**: 브라우저가 보낸 `EDGE_SECRET_HEADER` · `CLIENT_IP_HEADER` · `CLIENT_COUNTRY_HEADER` 는 모두 덮어쓴다. 백엔드를 `edge-secret` 방식으로 두면 이 nginx 를 거친(비밀이 맞는) 요청만 받고 그 요청의 클라이언트 주소 헤더를 믿는다 — 백엔드 주소로 바로 오거나 헤더를 꾸민 요청은 통하지 않는다.

### 클라이언트 주소

`CLIENT_IP_HEADER` 와 `X-Forwarded-For` 에는 들어온 `X-Forwarded-For` 의 **끝** 값을 넣는다(없으면 접속 상대 주소). 이 컨테이너 바로 앞의 앞단 한 겹(예: Cloud Run)이 자기가 본 접속 주소를 끝에 붙이는 배포에서만 맞다. 앞단이 여러 겹이면(예: 외부 로드 밸런서 → Cloud Run) 끝 값은 이 컨테이너 바로 앞 앞단이 본 주소 — 대개 바깥 앞단의 주소라 사용자 주소가 아니다. 그때는 그 배포의 X-Forwarded-For 규칙을 확인해 끝에서 몇 번째가 사용자인지에 맞춰 `map` 을 고친다. 이 컨테이너를 앞단 없이 바로 열면 끝 값도 브라우저가 쓴 것이라 믿을 수 없다 — 그때는 템플릿의 `map $http_x_forwarded_for` 를 `$remote_addr` 로 바꾼다.

## 확인

```bash
curl -sI localhost:8080/ | grep -i cache-control              # no-cache
curl -s localhost:8080/some/deep/link | grep -c '<div id="root">'   # 1 (index.html)
curl -sI localhost:8080/assets/<해시 파일>.js | grep -i cache-control   # max-age=31536000, immutable
curl -s localhost:8080/api/v1/hello                           # 백엔드 응답
```
