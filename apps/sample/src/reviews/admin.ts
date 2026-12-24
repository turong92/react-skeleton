import {
  createReviewsAdminApi,
  defaultReviewsAdminLabels,
  koReviewsAdminLabels,
  type ReviewsAdminLabels,
} from '@skeleton/reviews/admin'
import { apiClient } from '../api/client'

/** 운영 호출 - `skeleton.review.admin.enabled=true`(이 앱은 켠다) + 권한 `review.moderate` · `review.reply`, 경로 `/api/v1/admin/reviews`. 운영자 화면만 부른다 */
export const reviewsAdminApi = createReviewsAdminApi(apiClient)

export const reviewsAdminLabelsFor = (language: 'ko' | 'en'): ReviewsAdminLabels =>
  language === 'ko' ? koReviewsAdminLabels : defaultReviewsAdminLabels
