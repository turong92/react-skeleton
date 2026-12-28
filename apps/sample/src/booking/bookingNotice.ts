import type { StartCheerResult } from '../cheer/checkoutFlow'

export type BookingNotice = 'failed' | 'openOrder' | 'confirming'

/**
 * 창을 열지 않고 끝난 결과의 안내. 같은 보류의 열린 주문(409 `OPEN_ORDER_EXISTS`)은 실패가 아니라 하던 결제를 이어 가라는 말,
 * 이미 결제됐거나 확인 중인 주문(`settled` - 409 `ORDER_CONFIRMING` 포함)은 보류를 다시 읽고 「확인하고 있어요」 - 결제가 끝났으면 다시 읽은 보류가 확정으로 바뀌어 이 자리가 사라진다
 */
export function bookingNoticeOf(result: StartCheerResult): BookingNotice | null {
  if (result.kind === 'opened' || result.kind === 'canceled') return null
  if (result.kind === 'settled') return 'confirming'
  if (result.kind === 'open-order') return 'openOrder'
  return 'failed'
}
