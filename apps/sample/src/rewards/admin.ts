import {
  createRewardsAdminApi,
  defaultRewardsAdminLabels,
  koRewardsAdminLabels,
  type RewardsAdminLabels,
} from '@skeleton/rewards/admin'
import { apiClient } from '../api/client'

/** 운영 호출 - 각 모듈의 `skeleton.<module>.admin.enabled=true`(이 앱은 켠다) + 권한 `campaign.manage` · `coupon.manage` · `point.manage` · `reward.operate`, 경로 `/api/v1/admin/...`. 운영자 화면만 부른다 */
export const rewardsAdminApi = createRewardsAdminApi(apiClient)

export const rewardsAdminLabelsFor = (language: 'ko' | 'en'): RewardsAdminLabels =>
  language === 'ko' ? koRewardsAdminLabels : defaultRewardsAdminLabels
