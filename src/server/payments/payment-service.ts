import { getPrisma } from '@/server/infrastructure/prisma';
import {
  canTransitionPaymentStatus,
  isTerminalCapturedState,
  type PaymentAttemptState,
} from './payment-state-machine';

export interface CompleteCapturedPaymentInput {
  paymentAttemptId: string;
  gatewayOrderId: string;
  gatewayPaymentId: string;
  verifiedAmountInPaise: number;
  verifiedCurrency: string;
  source: 'VERIFY_API' | 'WEBHOOK';
}

export type CompletePaymentResult =
  | { ok: true; alreadyCaptured: boolean; orderId: string; orderNumber: string }
  | {
      ok: false;
      code:
        | 'NOT_FOUND'
        | 'ORDER_MISMATCH'
        | 'AMOUNT_MISMATCH'
        | 'CURRENCY_MISMATCH'
        | 'PAYMENT_ID_REUSED'
        | 'INVALID_STATE';
      message: string;
    };

/**
 * Shared, idempotent payment completion service used by BOTH:
 * - POST /api/account/checkout/verify
 * - POST /api/webhooks/razorpay
 *
 * Guarantees stock reservation commit, order confirmation, and cart line clearing
 * happen AT MOST ONCE even under concurrent verify + webhook delivery.
 */
export async function completeCapturedPayment(
  input: CompleteCapturedPaymentInput
): Promise<CompletePaymentResult> {
  const prisma = getPrisma();

  return prisma.$transaction(async (tx) => {
    const attempt = await tx.paymentAttempt.findUnique({
      where: { id: input.paymentAttemptId },
      include: {
        order: {
          include: {
            items: true,
          },
        },
      },
    });

    if (!attempt) {
      return { ok: false, code: 'NOT_FOUND', message: 'Payment attempt not found.' };
    }

    if (attempt.gatewayOrderId !== input.gatewayOrderId) {
      return { ok: false, code: 'ORDER_MISMATCH', message: 'Gateway order ID mismatch.' };
    }

    if (attempt.amountInPaise !== input.verifiedAmountInPaise) {
      return { ok: false, code: 'AMOUNT_MISMATCH', message: 'Payment amount mismatch.' };
    }

    if (attempt.currency !== input.verifiedCurrency) {
      return { ok: false, code: 'CURRENCY_MISMATCH', message: 'Payment currency mismatch.' };
    }

    // Check idempotency: already captured with the same payment ID -> return success immediately.
    if (attempt.status === 'CAPTURED') {
      if (attempt.gatewayPaymentId === input.gatewayPaymentId) {
        return {
          ok: true,
          alreadyCaptured: true,
          orderId: attempt.orderId,
          orderNumber: attempt.order.orderNumber,
        };
      }
      return {
        ok: false,
        code: 'PAYMENT_ID_REUSED',
        message: 'A different payment ID was already recorded for this attempt.',
      };
    }

    if (!canTransitionPaymentStatus(attempt.status as PaymentAttemptState, 'CAPTURED')) {
      return {
        ok: false,
        code: 'INVALID_STATE',
        message: `Cannot capture payment from status ${attempt.status}.`,
      };
    }

    // Prevent reusing the same Razorpay payment ID across two different orders/attempts.
    const existingPaymentUse = await tx.paymentAttempt.findUnique({
      where: { gatewayPaymentId: input.gatewayPaymentId },
      select: { id: true },
    });
    if (existingPaymentUse && existingPaymentUse.id !== attempt.id) {
      return {
        ok: false,
        code: 'PAYMENT_ID_REUSED',
        message: 'This payment ID is already associated with another order.',
      };
    }

    // Conditional update protects against race between browser verify and webhook.
    const updated = await tx.paymentAttempt.updateMany({
      where: {
        id: attempt.id,
        status: { in: ['PENDING', 'AUTHORIZED'] },
      },
      data: {
        status: 'CAPTURED',
        gatewayPaymentId: input.gatewayPaymentId,
        capturedAt: new Date(),
        failureReason: null,
      },
    });

    if (updated.count === 0) {
      return {
        ok: true,
        alreadyCaptured: true,
        orderId: attempt.orderId,
        orderNumber: attempt.order.orderNumber,
      };
    }

    // Commit active stock reservations exactly once (stock was atomically decremented on reserve).
    await tx.stockReservation.updateMany({
      where: { orderId: attempt.orderId, status: 'ACTIVE' },
      data: { status: 'COMMITTED' },
    });

    await tx.order.update({
      where: { id: attempt.orderId },
      data: {
        paymentStatus: 'CAPTURED',
        status: attempt.order.status === 'PLACED' ? 'CONFIRMED' : attempt.order.status,
        statusEvents: {
          create: {
            status: 'CONFIRMED',
            note: `Payment confirmed in Razorpay Test Mode via ${input.source}.`,
          },
        },
      },
    });

    // Clear ONLY the purchased SKUs from this user's cart (preserve items added later).
    const purchasedSkus = attempt.order.items.map((item) => item.sku);
    if (purchasedSkus.length > 0) {
      await tx.cartItem.deleteMany({
        where: {
          userId: attempt.order.userId,
          sku: { in: purchasedSkus },
        },
      });
    }

    return {
      ok: true,
      alreadyCaptured: false,
      orderId: attempt.orderId,
      orderNumber: attempt.order.orderNumber,
    };
  });
}

/**
 * Safely marks a pending/authorized payment attempt FAILED or CANCELLED.
 * NEVER downgrades an already CAPTURED/REFUNDED payment.
 */
export async function markAttemptFailedOrCancelled(params: {
  gatewayOrderId: string;
  targetStatus: 'FAILED' | 'CANCELLED';
  reason: string;
}): Promise<{ updated: boolean }> {
  const prisma = getPrisma();

  return prisma.$transaction(async (tx) => {
    const attempt = await tx.paymentAttempt.findUnique({
      where: { gatewayOrderId: params.gatewayOrderId },
      select: { id: true, orderId: true, status: true },
    });

    if (!attempt || isTerminalCapturedState(attempt.status as PaymentAttemptState)) {
      return { updated: false };
    }

    if (!canTransitionPaymentStatus(attempt.status as PaymentAttemptState, params.targetStatus)) {
      return { updated: false };
    }

    const res = await tx.paymentAttempt.updateMany({
      where: { id: attempt.id, status: { in: ['PENDING', 'AUTHORIZED'] } },
      data: {
        status: params.targetStatus,
        failureReason: params.reason.slice(0, 240),
        failedAt: new Date(),
      },
    });

    if (res.count === 0) {
      return { updated: false };
    }

    // Release active reservations and restore stock quantity exactly once.
    const activeReservations = await tx.stockReservation.findMany({
      where: { orderId: attempt.orderId, status: 'ACTIVE' },
    });
    for (const r of activeReservations) {
      await tx.stockReservation.update({
        where: { id: r.id },
        data: { status: 'RELEASED' },
      });
      await tx.productVariant.update({
        where: { id: r.variantId },
        data: { stockQuantity: { increment: r.quantity } },
      });
    }

    await tx.order.update({
      where: { id: attempt.orderId },
      data: {
        paymentStatus: params.targetStatus,
      },
    });

    return { updated: true };
  });
}
