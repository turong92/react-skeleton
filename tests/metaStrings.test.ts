/// <reference types="node" />
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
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
