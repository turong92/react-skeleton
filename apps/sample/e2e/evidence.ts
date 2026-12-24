import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Browser, BrowserContext, Request } from 'playwright'
import { afterEach } from 'vitest'

/*
 * 실패한 시험의 증거 - 화면 사진 · HTML · 콘솔 · 요청 목록을 `logs/e2e/` 에 남긴다(git 밖. 야간 CI 가 실패 때 올린다. `vite.log` 도 여기 있다).
 * 「단추가 없다」 같은 실패는 앱이 안 그려진 것인지, 그려졌는데 막힌 것인지가 로그만으로는 갈리지 않는다:
 * 모듈 하나가 504 로 오거나 요청이 취소돼도 Playwright 의 `requestfailed` 에는 안 보이거나 `ERR_ABORTED` 로 섞인다. 그래서 상태 코드와 끝나지 않은 요청까지 적는다.
 * `launch()` 를 쓰는 파일은 저절로 따라온다(`helpers.ts` 가 이 파일을 부른다). 요청 본문은 적지 않는다.
 * 주소와 HTML 은 그대로 남아 공개 artifact 로 올라간다 — 이 e2e 에 진짜 키 · 외부 서버(`E2E_API_URL`)를 붙이려면 먼저 가린다.
 */
const EVIDENCE_DIR = join(import.meta.dirname, '..', 'logs', 'e2e')
const KEEP_LINES = 3000

type Watched = { browser: Browser; lines: string[]; pending: Map<Request, string> }
const watched: Watched[] = []

export function watch(browser: Browser, context: BrowserContext) {
  const entry: Watched = { browser, lines: [], pending: new Map() }
  watched.push(entry)
  const now = () => new Date().toISOString().slice(11, 23)
  const note = (line: string) => {
    entry.lines.push(`${now()} ${line}`)
    if (entry.lines.length > KEEP_LINES) entry.lines.shift()
  }
  const label = (request: Request) => `${request.method()} ${request.url()}`
  context.on('request', (request) => entry.pending.set(request, `${now()} ${label(request)}`))
  context.on('requestfinished', (request) => entry.pending.delete(request))
  context.on('response', (response) => note(`${response.status()} ${label(response.request())}`))
  context.on('requestfailed', (request) => {
    entry.pending.delete(request)
    note(`FAILED ${label(request)} ${request.failure()?.errorText ?? ''}`)
  })
  context.on('console', (message) => note(`console.${message.type()} ${message.text()}`))
  context.on('weberror', (webError) => note(`page error ${webError.error().stack ?? ''}`))
}

async function save(name: string) {
  mkdirSync(EVIDENCE_DIR, { recursive: true })
  const base = join(
    EVIDENCE_DIR,
    `${Date.now()}-${name.replace(/[^\p{L}\p{N}]+/gu, '-').slice(0, 80)}`,
  )
  for (const [b, { browser, lines, pending }] of watched.entries()) {
    if (!browser.isConnected()) continue
    const pages = browser.contexts().flatMap((context) => context.pages())
    writeFileSync(
      `${base}-${b}.log`,
      [
        ...pages.map((page) => `page ${page.url()}`),
        ...lines,
        '-- not finished',
        ...pending.values(),
      ].join('\n'),
    )
    for (const [p, page] of pages.entries()) {
      // 멈춘 화면에서는 이것도 멈춘다 - 증거를 남기다 시험을 더 붙잡지 않는다
      await page
        .screenshot({ path: `${base}-${b}-${p}.png`, timeout: 10_000 })
        .catch((error: Error) => console.log(`[evidence] no screenshot: ${error.message}`))
      const html = await Promise.race([
        page.content().catch((error: Error) => error.message),
        new Promise<string>((done) => setTimeout(done, 10_000, 'page did not answer in 10s')),
      ])
      writeFileSync(`${base}-${b}-${p}.html`, html)
    }
  }
  console.log(`[evidence] ${base}-*`)
}

afterEach(async ({ task }) => {
  if (task.result?.state !== 'fail') return
  // 증거를 못 남긴 것이 원래 실패를 가리지 않게 한다
  await save(task.name).catch((error: Error) => console.log(`[evidence] ${error.message}`))
})
