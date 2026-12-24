import { mergeLabels } from '@skeleton/ui'
import type { PaymentLabels, PaymentLabelsInput } from './labelTypes'
import { defaultPaymentLabels } from './labels.en'

export type {
  DeclineCategory,
  PaymentLabels,
  PaymentLabelsInput,
  RefundReasonCode,
  SubscriptionLabels,
} from './labelTypes'
export { defaultPaymentLabels } from './labels.en'
export { koPaymentLabels } from './labels.ko'

/** 앱이 준 일부 문구를 기본 문구 위에 덮는다(안쪽도 일부만 가능) */
export function resolvePaymentLabels(input: PaymentLabelsInput = {}): PaymentLabels {
  return mergeLabels(defaultPaymentLabels, input)
}
