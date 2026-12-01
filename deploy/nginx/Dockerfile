# syntax=docker/dockerfile:1
# SPA 앱 한 개를 nginx 컨테이너로 — 빌드한 정적 번들 + 같은 출처 /api/ 프록시(선택: 엣지 비밀 헤더). 자세히는 deploy/nginx/README.md
# 빌드 컨텍스트는 레포 루트(워크스페이스 전체가 필요하다), APP 은 pnpm 필터 이름(apps/<APP>):
#   docker build -f deploy/nginx/Dockerfile --build-arg APP=<앱> -t web .
#   docker run --rm -p 8080:8080 -e API_UPSTREAM=http://<백엔드 호스트>:8080 web
# 서버 렌더 앱은 이것이 아니라 앱 폴더의 Dockerfile 을 쓴다.

FROM node:24-slim AS build
ARG APP
RUN test -n "$APP" || { echo '--build-arg APP=<앱 이름> 이 필요하다 (apps/<앱 이름>)' >&2; exit 1; }
RUN corepack enable && corepack prepare pnpm@10 --activate
WORKDIR /repo
COPY . .
RUN pnpm install --frozen-lockfile
# VITE_API_BASE_URL 은 주지 않는다 — 같은 출처의 상대 주소 /api/v1 (nginx 가 백엔드로 보낸다)
RUN pnpm --filter "$APP" build && test -f "apps/$APP/dist/index.html"
RUN mkdir /out && cp -R "apps/$APP/dist/." /out/

# 비루트(uid 101) nginx — 시작할 때 /etc/nginx/templates/*.template 의 ${…} 를 환경변수로 채운다
FROM nginxinc/nginx-unprivileged:1.29-alpine
# 템플릿의 ${…} 는 모두 값이 있어야 한다(정의 안 된 변수는 채우지 않는다) — PORT 는 여기, 비밀 · 헤더 이름의 기본값과 검사는 env.envsh
ENV PORT=8080 NGINX_ENTRYPOINT_LOCAL_RESOLVERS=1
USER root
RUN rm -f /etc/nginx/conf.d/default.conf
COPY --chmod=755 deploy/nginx/env.envsh /docker-entrypoint.d/05-env.envsh
COPY deploy/nginx/nginx.conf.template /etc/nginx/templates/default.conf.template
COPY --from=build /out /usr/share/nginx/html
USER 101
EXPOSE 8080
