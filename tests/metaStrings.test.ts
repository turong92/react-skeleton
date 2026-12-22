/// <reference types="node" />
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { describe, expect, it } from 'vitest'
import { REPO } from './support/loadWorkspaces'

/*
 * 어드민 화면의 기본 문구는 값 여럿을 가운뎃점(·)으로 이어 붙이지 않는다 — 쉼표나 문장으로 적는다.
 * 낱말 나열(「스팸 · 광고」)과 낭독 이름은 대상이 아니다. 찍힌 프로젝트에 없는 패키지는 건너뛴다.
 */
const JOINED: Array<[string, string]> = [
  ['app-control/src/admin/adminLabels.ts', 'updatedBy'],
  ['dashboard/src/labels.ts', 'daily'],
  ['payment/src/labels.catalogAdmin.ts', 'which'],
  ['rewards/src/admin/labels.admin.en.ts', 'awardedResult'],
  ['rewards/src/admin/labels.admin.ko.ts', 'awardedResult'],
]

const sources = (dir: string): string[] =>
  existsSync(dir)
    ? readdirSync(dir, { recursive: true, encoding: 'utf8' })
        .filter((f) => /\.tsx?$/.test(f) && !/\.(test|stories)\./.test(f))
        .map((f) => join(dir, f))
    : []

/** 주석을 뺀 코드 줄 가운데 `pattern` 에 걸리는 것 */
const offending = (file: string, pattern: RegExp): string[] =>
  readFileSync(file, 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .split('\n')
    .map((line) => line.replace(/(^|\s)\/\/.*$/, ''))
    .filter((line) => pattern.test(line))
    .map((line) => `${relative(REPO, file)}: ${line.trim()}`)

const packageDirs = readdirSync(join(REPO, 'packages'))

describe('admin component code', () => {
  const files = [
    ...packageDirs.flatMap((name) =>
      sources(join(REPO, 'packages', name, 'src/admin')).filter((f) => f.endsWith('.tsx')),
    ),
    join(REPO, 'packages/payment/src/format.ts'),
  ].filter((f) => existsSync(f))

  it('does not join values with a middle dot (the card number mask ···· is not a join)', () => {
    expect(files.flatMap((f) => offending(f, /(?<!·)·(?!·)/))).toEqual([])
  })

  it('does not name a row menu with the ⋯ glyph', () => {
    expect(files.flatMap((f) => offending(f, /⋯/))).toEqual([])
  })
})

describe('app screens', () => {
  const files = readdirSync(join(REPO, 'apps')).flatMap((app) =>
    ['routes', 'components'].flatMap((dir) => sources(join(REPO, 'apps', app, 'src', dir))),
  )

  it('does not draw back or forward arrows as text (use an icon)', () => {
    expect(files.flatMap((f) => offending(f, /(>|^\s*)←|←\s*\{|\}\s*→|^\s*→\s*$/))).toEqual([])
  })
})

describe.each(JOINED.filter(([file]) => existsSync(join(REPO, 'packages', file))))(
  '%s %s',
  (file, key) => {
    it('does not join values with a middle dot', () => {
      const text = readFileSync(join(REPO, 'packages', file), 'utf8')
      const lines = text.split('\n').filter((l) => new RegExp(`^\\s*${key}: \\(`).test(l))
      expect(lines.length).toBeGreaterThan(0)
      for (const line of lines) expect(line).not.toContain('·')
    })
  },
)
