import { defaultBookingLabels, koBookingLabels, type BookingLabels } from '@skeleton/booking'
import { defaultWaitingRoomLabels, koWaitingRoomLabels } from '@skeleton/waiting-room'

export const bookingLabelsFor = (language: 'ko' | 'en'): BookingLabels =>
  language === 'ko' ? koBookingLabels : defaultBookingLabels

export const waitingRoomLabelsFor = (language: 'ko' | 'en') =>
  language === 'ko' ? koWaitingRoomLabels : defaultWaitingRoomLabels
