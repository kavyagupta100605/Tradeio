export type PaymentAttemptState =
  | 'PENDING'
  | 'AUTHORIZED'
  | 'CAPTURED'
  | 'FAILED'
  | 'CANCELLED'
  | 'REFUNDED';

const ALLOWED_PAYMENT_TRANSITIONS: Readonly<Record<PaymentAttemptState, readonly PaymentAttemptState[]>> = {
  PENDING: ['AUTHORIZED', 'CAPTURED', 'FAILED', 'CANCELLED'],
  AUTHORIZED: ['CAPTURED', 'FAILED'],
  CAPTURED: ['REFUNDED'],
  FAILED: [],
  CANCELLED: [],
  REFUNDED: [],
};

export function canTransitionPaymentStatus(
  from: PaymentAttemptState,
  to: PaymentAttemptState
): boolean {
  if (from === to) return false;
  return ALLOWED_PAYMENT_TRANSITIONS[from].includes(to);
}

/**
 * Ensures stale failure/cancel events can never downgrade an already captured or refunded payment.
 */
export function isTerminalCapturedState(status: PaymentAttemptState): boolean {
  return status === 'CAPTURED' || status === 'REFUNDED';
}
