/**
 * Vite 플러그인 꼴(vite 를 import 하지 않는다) — vite.config.ts 의 `plugins` 에 `appBuild()`.
 * 빌드 번호를 `__APP_BUILD__` 로 넣고 같은 값을 `version.json` 으로 낸다(`useNewBuild` 가 견준다). dev 서버에서는 `'dev'`.
 */
export function appBuild(build: string = String(Date.now())) {
  let current = 'dev'
  return {
    name: 'skeleton-app-build',
    config(_config: unknown, env: { command: string }) {
      current = env.command === 'build' ? build : 'dev'
      return { define: { __APP_BUILD__: JSON.stringify(current) } }
    },
    generateBundle(this: {
      emitFile: (file: { type: 'asset'; fileName: string; source: string }) => void
    }) {
      this.emitFile({
        type: 'asset',
        fileName: 'version.json',
        source: JSON.stringify({ build: current }),
      })
    },
  }
}
