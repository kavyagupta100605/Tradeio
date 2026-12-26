import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { getPrisma, isDatabaseConfigured } from '@/server/infrastructure/prisma';
import { isRazorpayTestConfigured } from '@/lib/env';
import {
  completeCapturedPayment,
  markAttemptFailedOrCancelled,
} from '@/server/payments/payment-service';
import { createRazorpayTestProvider } from '@/server/payments/razorpay-provider';

export async function POST(request: NextRequest) {
  if (!isDatabaseConfigured() || !isRazorpayTestConfigured()) {
    return NextResponse.json(
      { code: 'WEBHOOK_NOT_CONFIGURED', message: 'Webhook endpoint is not configured.' },
      { status: 503 }
    );
  }

  // MUST read exact raw body bytes before JSON parsing for HMAC verification.
  const rawBody = Buffer.from(await request.arrayBuffer());
  const signature = request.headers.get('x-razorpay-signature') ?? '';
  const eventId =
    request.headers.get('x-razorpay-event-id')?.trim() ||
    crypto.createHash('sha256').update(rawBody).digest('hex');

  const provider = createRazorpayTestProvider();
  if (!provider.verifyWebhookSignature(rawBody, signature)) {
    return NextResponse.json(
      { code: 'INVALID_WEBHOOK_SIGNATURE', message: 'Invalid webhook signature.' },
      { status: 400 }
    );
  }

  let parsed: {
    event?: string;
    payload?: {
      payment?: {
        entity?: {
          id?: string;
          order_id?: string;
          amount?: number;
          currency?: string;
          error_description?: string;
        };
      };
    };
  };

  try {
    parsed = JSON.parse(rawBody.toString('utf8'));
  } catch {
    return NextResponse.json({ code: 'INVALID_JSON', message: 'Malformed payload.' }, { status: 400 });
  }

  const eventType = String(parsed.event ?? 'unknown');
  const payloadHash = crypto.createHash('sha256').update(rawBody).digest('hex');
  const prisma = getPrisma();

  // Deduplicate repeated deliveries durably before processing.
  try {
    await prisma.paymentWebhookEvent.create({
      data: {
        provider: 'razorpay',
        eventId,
        eventType,
        payloadHash,
        status: 'RECEIVED',
      },
    });
  } catch (error) {
    const code =
      typeof error === 'object' && error !== null && 'code' in error
        ? String((error as { code?: unknown }).code)
        : '';
    if (code === 'P2002') {
      return NextResponse.json({ status: 'duplicate_ignored' }, { status: 200 });
    }
    throw error;
  }

  try {
    const entity = parsed.payload?.payment?.entity;
    if (eventType === 'payment.captured' && entity?.id && entity.order_id && typeof entity.amount === 'number' && entity.currency) {
      const attempt = await prisma.paymentAttempt.findUnique({
        where: { gatewayOrderId: entity.order_id },
        select: { id: true },
      });
      if (attempt) {
        await completeCapturedPayment({
          paymentAttemptId: attempt.id,
          gatewayOrderId: entity.order_id,
          gatewayPaymentId: entity.id,
          verifiedAmountInPaise: entity.amount,
          verifiedCurrency: entity.currency,
          source: 'WEBHOOK',
        });
      }
    } else if (eventType === 'payment.failed' && entity?.order_id) {
      await markAttemptFailedOrCancelled({
        gatewayOrderId: entity.order_id,
        targetStatus: 'FAILED',
        reason: entity.error_description || 'Payment failed at gateway.',
      });
    }

    await prisma.paymentWebhookEvent.update({
      where: { provider_eventId: { provider: 'razorpay', eventId } },
      data: { status: 'PROCESSED', processedAt: new Date() },
    });

    return NextResponse.json({ status: 'processed' }, { status: 200 });
  } catch {
    await prisma.paymentWebhookEvent.update({
      where: { provider_eventId: { provider: 'razorpay', eventId } },
      data: { status: 'FAILED', errorCode: 'PROCESSING_ERROR' },
    });
    return NextResponse.json({ code: 'PROCESSING_ERROR' }, { status: 500 });
  }
}
