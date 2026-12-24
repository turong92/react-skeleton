import {
  createBookingAdminApi,
  defaultBookingAdminLabels,
  koBookingAdminLabels,
  type BookingAdminLabels,
} from '@skeleton/booking/admin'
import { apiClient } from '../api/client'

/** 운영 호출 - `skeleton.booking.admin.enabled=true`(로컬 프로필이 켠다) + 권한 `booking.read` · `booking.manage`, 경로 `/api/v1/admin/booking/pools`. 운영자 화면만 부른다 */
export const bookingAdminApi = createBookingAdminApi(apiClient)

export const bookingAdminLabelsFor = (language: 'ko' | 'en'): BookingAdminLabels =>
  language === 'ko' ? koBookingAdminLabels : defaultBookingAdminLabels
