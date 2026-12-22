/// <reference types="node" />
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { REPO } from './support/loadWorkspaces'

/** 필터 줄의 select 는 이름을 화면에서 숨긴다 — 「전체」 만 보이면 무엇을 거르는 칸인지 모른다 */
const BARE = ['All', '전체', '모두']

/*
 * 이 레포에서 찍은 프로젝트는 패키지를 골라 가므로 정적으로 import 하지 않고, 패키지 폴더가 없는 줄은 건너뛴다
 * (폴더가 있는데 파일 · 문구가 없으면 실패 — 이름을 바꾸면 알려야 한다). 필터를 더하면 아래 표에 한 줄 더한다.
 */
type Source = [file: string, exportName: string]
type Row = { name: string; pkg: string; en: Source; ko: Source; key: string }

const row = (
  name: string,
  pkg: string,
  [enFile, enName]: Source,
  [koFile, koName]: Source,
  key: string,
): Row => ({
  name,
  pkg,
  en: [`packages/${pkg}/src/${enFile}`, enName],
  ko: [`packages/${pkg}/src/${koFile}`, koName],
  key,
})

/** `admin/labels.en.ts` · `admin/labels.ko.ts` 를 가진 패키지의 줄 */
const admin = (name: string, pkg: string, exportStem: string, key: string): Row =>
  row(
    name,
    pkg,
    ['admin/labels.en.ts', `default${exportStem}`],
    ['admin/labels.ko.ts', `ko${exportStem}`],
    key,
  )

/** 결제는 운영자 문구 파일 이름이 다르다 */
const payment = (name: string, key: string): Row =>
  row(
    name,
    'payment',
    ['labels.admin.en.ts', 'defaultPaymentAdminLabels'],
    ['labels.admin.ko.ts', 'koPaymentAdminLabels'],
    key,
  )

const ROWS: Row[] = [
  row(
    'accounts',
    'auth',
    ['screens/labels.ts', 'defaultAuthLabels'],
    ['screens/labels.ko.ts', 'koAuthLabels'],
    'adminStatusAll',
  ),
  row(
    'api keys',
    'auth',
    ['admin/adminApiKeysLabels.ts', 'defaultAdminApiKeysLabels'],
    ['admin/adminApiKeysLabels.ts', 'koAdminApiKeysLabels'],
    'allStatuses',
  ),
  admin('inquiries', 'inquiry', 'InquiryAdminLabels', 'list.allStatuses'),
  admin('jobs', 'job-queue', 'JobQueueLabels', 'list.allStatuses'),
  admin('moderation', 'moderation', 'ModerationLabels', 'targets.allStatuses'),
  admin('broadcasts', 'notifications', 'BroadcastAdminLabels', 'list.allStatuses'),
  payment('order status', 'orders.statusAll'),
  payment('settlement', 'orders.settlementAll'),
  admin('review queue', 'reviews', 'ReviewsAdminLabels', 'queue.queues.all'),
  admin('term kinds', 'screening', 'ScreeningLabels', 'terms.allKinds'),
]

async function text([file, exportName]: Source, key: string): Promise<unknown> {
  const mod = (await import(/* @vite-ignore */ join(REPO, file))) as Record<string, unknown>
  return key
    .split('.')
    .reduce<unknown>(
      (value, part) => (value as Record<string, unknown> | undefined)?.[part],
      mod[exportName],
    )
}

describe('filter "all" options name what they filter', () => {
  it.each(ROWS.filter(({ pkg }) => existsSync(join(REPO, 'packages', pkg))))(
    '$name',
    async ({ en, ko, key }) => {
      for (const source of [en, ko]) {
        const label = await text(source, key)
        expect(label, `${source[1]}.${key}`).toEqual(expect.any(String))
        expect(BARE).not.toContain(label)
      }
    },
  )
})
