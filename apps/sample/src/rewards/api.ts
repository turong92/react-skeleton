import { createRewardsApi } from '@skeleton/rewards'
import { apiClient } from '../api/client'

/**
 * 보상 사용자 호출 - 백엔드 `campaign` · `coupon` · `point` 모듈이 여는 `/api/v1/campaigns` · `/referrals` · `/coupons` · `/points`.
 * 붙인 모듈만 열린다(안 붙인 갈래는 그 카드만 「불러오지 못했어요」)
 */
export const rewardsApi = createRewardsApi(apiClient)
