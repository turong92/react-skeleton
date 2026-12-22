import { describe, expect, it } from 'vitest'
import {
  defaultAdminApiKeysLabels,
  koAdminApiKeysLabels,
} from '../packages/auth/src/admin/adminApiKeysLabels'
import { defaultAuthLabels } from '../packages/auth/src/screens/labels'
import { koAuthLabels } from '../packages/auth/src/screens/labels.ko'
import { defaultInquiryAdminLabels } from '../packages/inquiry/src/admin/labels.en'
import { koInquiryAdminLabels } from '../packages/inquiry/src/admin/labels.ko'
import { defaultJobQueueLabels } from '../packages/job-queue/src/admin/labels.en'
import { koJobQueueLabels } from '../packages/job-queue/src/admin/labels.ko'
import { defaultModerationLabels } from '../packages/moderation/src/admin/labels.en'
import { koModerationLabels } from '../packages/moderation/src/admin/labels.ko'
import { defaultBroadcastAdminLabels } from '../packages/notifications/src/admin/labels.en'
import { koBroadcastAdminLabels } from '../packages/notifications/src/admin/labels.ko'
import { defaultPaymentAdminLabels } from '../packages/payment/src/labels.admin.en'
import { koPaymentAdminLabels } from '../packages/payment/src/labels.admin.ko'
import { defaultReviewsAdminLabels } from '../packages/reviews/src/admin/labels.en'
import { koReviewsAdminLabels } from '../packages/reviews/src/admin/labels.ko'
import { defaultScreeningLabels } from '../packages/screening/src/admin/labels.en'
import { koScreeningLabels } from '../packages/screening/src/admin/labels.ko'

/** 필터 줄의 select 는 이름을 화면에서 숨긴다 — 「전체」 만 보이면 무엇을 거르는 칸인지 모른다 */
const BARE = ['All', '전체', '모두']

describe('filter "all" options name what they filter', () => {
  it.each([
    ['accounts', defaultAuthLabels.adminStatusAll, koAuthLabels.adminStatusAll],
    ['api keys', defaultAdminApiKeysLabels.allStatuses, koAdminApiKeysLabels.allStatuses],
    [
      'inquiries',
      defaultInquiryAdminLabels.list.allStatuses,
      koInquiryAdminLabels.list.allStatuses,
    ],
    ['jobs', defaultJobQueueLabels.list.allStatuses, koJobQueueLabels.list.allStatuses],
    [
      'moderation',
      defaultModerationLabels.targets.allStatuses,
      koModerationLabels.targets.allStatuses,
    ],
    [
      'broadcasts',
      defaultBroadcastAdminLabels.list.allStatuses,
      koBroadcastAdminLabels.list.allStatuses,
    ],
    [
      'order status',
      defaultPaymentAdminLabels.orders.statusAll,
      koPaymentAdminLabels.orders.statusAll,
    ],
    [
      'settlement',
      defaultPaymentAdminLabels.orders.settlementAll,
      koPaymentAdminLabels.orders.settlementAll,
    ],
    [
      'review queue',
      defaultReviewsAdminLabels.queue.queues.all,
      koReviewsAdminLabels.queue.queues.all,
    ],
    ['term kinds', defaultScreeningLabels.terms.allKinds, koScreeningLabels.terms.allKinds],
  ])('%s', (_name, en, ko) => {
    expect(BARE).not.toContain(en)
    expect(BARE).not.toContain(ko)
  })
})
