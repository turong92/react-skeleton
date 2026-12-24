import { createReviewsApi } from '@skeleton/reviews'
import { apiClient } from '../api/client'

/** 리뷰 호출 - 백엔드 `review` · `review-jdbc` 가 여는 `/api/v1/reviews`. 요약 · 목록 읽기는 서버 `allow-anonymous-read: true` 라 로그인 없이도 열린다 */
export const reviewsApi = createReviewsApi(apiClient)
