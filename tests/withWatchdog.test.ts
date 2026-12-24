/// <reference types="node" />
import { spawn, type ChildProcess } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, describe, it, vi } from 'vitest'
import { REPO } from './support/loadWorkspaces'

/*
 * scripts/with-watchdog.mjs — rolldown(rc) 교착처럼 "0% CPU 로 영원히 멈추는" 빌드·테스트를 시간으로 끊고 다시 돈다.
 * 진짜 자식 프로세스로 검증한다(모킹 없음): 멈춤 → 죽임 → 재시도 → 종료 코드 전달, 진짜 실패 → 재시도 없이 그대로.
 *
 * 거의 다 기다리는 시간이라 나란히 돈다(`it.concurrent`). 판정은 걸린 시간이 아니라 워치독이 남긴 말(몇 번째 시도를 왜 끊었나)로 한다 —
 * 바쁜 기계에서는 자식 node 가 뜨는 데만 몇 초가 걸려, 자식이 떴는지나 몇 초 만에 끝났는지에 기대면 어쩌다 실패한다.
 */
const SCRIPT = join(REPO, 'scripts', 'with-watchdog.mjs')
/** 한 시험의 상한 — 설정 파일 없이 이 파일만 돌려도(기본 5초) 같다. 보통 몇 초면 끝나고, 넘으면 정말 멈춘 것이다 */
const LIMIT = 60_000

let dir: string
beforeAll(() => {
  dir = mkdtempSync(join(tmpdir(), 'watchdog-test-'))
})
afterAll(() => {
  running.forEach((child) => child.kill())
  rmSync(dir, { recursive: true, force: true })
})

type Result = { status: number | null; stdout: string; stderr: string }

/** 아직 도는 워치독 — 시험이 시간 초과로 끝나도 남기지 않는다(워치독은 SIGTERM 을 받으면 자식 묶음을 죽인다) */
const running = new Set<ChildProcess>()

function runScript(args: string[]): Promise<Result> {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [SCRIPT, ...args], { stdio: ['ignore', 'pipe', 'pipe'] })
    running.add(child)
    let stdout = ''
    let stderr = ''
    child.stdout.on('data', (chunk) => (stdout += String(chunk)))
    child.stderr.on('data', (chunk) => (stderr += String(chunk)))
    child.once('error', reject)
    child.once('close', (status) => {
      running.delete(child)
      resolve({ status, stdout, stderr })
    })
  })
}

/** 워치독으로 `node -e <code>` 를 돌린다 */
const run = (flags: string[], code: string) =>
  runScript(['--poll', '100', ...flags, '--', process.execPath, '-e', code])

/** 워치독이 끊었다고 적은 시도들 — `['1/3', '2/3', …]` */
const killed = (r: Result) => [...r.stderr.matchAll(/attempt (\d+\/\d+) killed/g)].map((m) => m[1])

const HANG = `setInterval(() => {}, 1000);` // 0% CPU · 출력 없음 — 교착과 같은 모양

describe('with-watchdog', { timeout: LIMIT }, () => {
  it.concurrent('passes through output and exit code 0', async ({ expect }) => {
    const r = await run(['--wall', '50'], `console.log('hello')`)
    expect(r.status).toBe(0)
    expect(r.stdout).toContain('hello')
  })

  it.concurrent(
    'does not retry a real failure — exits with the same code after one attempt',
    async ({ expect }) => {
      const r = await run(
        ['--wall', '50', '--retries', '5'],
        `console.log('started'); process.exitCode = 7`,
      )
      expect(r.status).toBe(7)
      expect(r.stdout.match(/started/g)).toHaveLength(1)
      expect(killed(r)).toEqual([])
    },
  )

  it.concurrent(
    'kills a hang on the wall-clock limit and retries until retries are used up (exit 124)',
    async ({ expect }) => {
      // 자식이 뜨기 전에 끊겨도 결과가 같다 — 세는 것은 워치독이 끊은 시도다
      const r = await run(['--wall', '0.5', '--retries', '2'], HANG)
      expect(r.status).toBe(124)
      expect(killed(r)).toEqual(['1/3', '2/3', '3/3'])
      expect(r.stderr).toMatch(/wall-clock/)
    },
  )

  it.concurrent('succeeds when a retry gets through after a hang', async ({ expect }) => {
    // 첫 시도는 표시를 남기고 멈추고, 표시를 본 시도는 바로 끝난다. 제한이 짧아 자식이 뜨기 전에 끊긴 시도가 있어도 다음 시도가 이어받는다
    const marker = JSON.stringify(join(dir, 'seen'))
    const r = await run(
      ['--wall', '2', '--retries', '20'],
      `const fs = require('fs');
       if (!fs.existsSync(${marker})) { fs.writeFileSync(${marker}, ''); ${HANG} } else { console.log('second try ok') }`,
    )
    expect(r.status).toBe(0)
    expect(killed(r).length).toBeGreaterThanOrEqual(1)
    expect(r.stdout.match(/second try ok/g)).toHaveLength(1)
  })

  it.concurrent(
    'kills a silent process that makes no CPU progress after --idle seconds, not on the wall limit',
    async ({ expect }) => {
      const r = await run(['--wall', '50', '--idle', '1', '--retries', '0'], HANG)
      expect(r.status).toBe(124)
      expect(r.stderr).toMatch(/no output and no CPU/)
      expect(r.stderr).not.toMatch(/wall-clock/)
    },
  )

  it.concurrent('does not kill a silent process that is busy on the CPU', async ({ expect }) => {
    // Linux 의 ps 는 CPU 시간을 1초 단위로 보여 준다 — 창(8초)을 그 눈금보다 넉넉히 두고, 창보다 오래 조용히 CPU 를 쓴다
    const r = await run(
      ['--wall', '50', '--idle', '8', '--poll', '500', '--retries', '0'],
      `const end = Date.now() + 10000; while (Date.now() < end) {} console.log('busy done')`,
    )
    expect(r.status).toBe(0)
    expect(r.stdout).toContain('busy done')
  })

  it.concurrent('does not kill an idle process that keeps printing', async ({ expect }) => {
    // 출력 간격(0.5초)은 창(4초)의 1/8, 출력하는 시간(6초)은 창보다 길다
    const r = await run(
      ['--wall', '50', '--idle', '4', '--retries', '0'],
      `let n = 0; const t = setInterval(() => { console.log('tick'); if (++n === 12) { clearInterval(t) } }, 500)`,
    )
    expect(r.status).toBe(0)
  })

  it.concurrent('kills the whole process tree, not just the direct child', async ({ expect }) => {
    // 손자의 pid 가 적힌 시도가 끊길 때까지 다시 돈다 — 자식이 늦게 떠 pid 를 못 적은 시도는 세지 않는다
    const pidFile = join(dir, 'grandchild.pid')
    const r = await run(
      ['--wall', '2', '--retries', '20'],
      `const fs = require('fs'); const file = ${JSON.stringify(pidFile)};
         if (!fs.existsSync(file)) {
           const g = require('child_process').spawn(process.execPath, ['-e', 'setInterval(() => {}, 1000)'], { stdio: 'ignore' });
           fs.writeFileSync(file, String(g.pid)); ${HANG}
         }`,
    )
    expect(r.status).toBe(0)
    expect(existsSync(pidFile)).toBe(true)
    const pid = Number(readFileSync(pidFile, 'utf8'))
    expect(pid).toBeGreaterThan(1) // 빈 파일이면 0 — `kill(0)` 은 시험 러너의 묶음을 죽인다
    try {
      // 신호를 받은 프로세스가 표에서 사라지기를 기다린다
      await vi.waitFor(() => expect(() => process.kill(pid, 0)).toThrow(/ESRCH/), {
        timeout: 20_000,
        interval: 50,
      })
    } catch (error) {
      process.kill(pid, 'SIGKILL') // 시험이 실패해도 손자를 남기지 않는다
      throw error
    }
  })

  it.concurrent('rejects a missing command with exit 2', async ({ expect }) => {
    const r = await runScript(['--wall', '5'])
    expect(r.status).toBe(2)
    expect(r.stderr).toMatch(/usage/)
  })
})
