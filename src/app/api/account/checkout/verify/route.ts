import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getPrisma, isDatabaseConfigured } from '@/server/infrastructure/prisma';
import { checkRateLimit, recordRateLimitHit } from '@/server/infrastructure/rate-limit';
import { isRazorpayTestConfigured } from '@/lib/env';
import { completeCapturedPayment } from '@/server/payments/payment-service';
import { createRazorpayTestProvider } from '@/server/payments/razorpay-provider';
import { getSessionUserFromCookies } from '@/server/services/auth.service';

const verifySchema = z
  .object({
    orderId: z.string().min(1),
    paymentAttemptId: z.string().min(1),
    razorpay_order_id: z.string().min(1),
    razorpay_payment_id: z.string().min(1),
    razorpay_signature: z.string().min(1),
  })
  .strict();

export async function POST(request: NextRequest) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { code: 'DATABASE_NOT_CONFIGURED', message: 'DATABASE_URL not configured.' },
      { status: 503 }
    );
  }

  const user = await getSessionUserFromCookies();
  if (!user) {
    return NextResponse.json({ code: 'UNAUTHENTICATED', message: 'Login required.' }, { status: 401 });
  }

  const rateKey = `checkout-verify:${user.id}`;
  const limit = checkRateLimit(rateKey, 20);
  if (!limit.allowed) {
    return NextResponse.json(
      { code: 'RATE_LIMITED', message: 'Too many verification attempts. Please wait.' },
      { status: 429, headers: { 'Retry-After': String(limit.retryAfterSeconds) } }
    );
  }
  recordRateLimitHit(rateKey, 15 * 60 * 1000);

  const body: unknown = await request.json().catch(() => null);
  const parsed = verifySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { code: 'VALIDATION_ERROR', message: 'Invalid payment verification payload.' },
      { status: 400 }
    );
  }

  if (!isRazorpayTestConfigured()) {
    return NextResponse.json(
      { code: 'PAYMENT_PROVIDER_UNAVAILABLE', message: 'Razorpay Test Mode is not configured.' },
      { status: 503 }
    );
  }

  const prisma = getPrisma();
  const attempt = await prisma.paymentAttempt.findUnique({
    where: { id: parsed.data.paymentAttemptId },
    include: { order: { select: { id: true, userId: true, orderNumber: true } } },
  });

  if (!attempt || attempt.orderId !== parsed.data.orderId || attempt.order.userId !== user.id) {
    return NextResponse.json(
      { code: 'NOT_FOUND', message: 'Payment attempt not found for this user.' },
      { status: 404 }
    );
  }

  if (attempt.gatewayOrderId !== parsed.data.razorpay_order_id) {
    return NextResponse.json(
      { code: 'PAYMENT_VERIFICATION_FAILED', message: 'Gateway order ID does not match.' },
      { status: 400 }
    );
  }

  const provider = createRazorpayTestProvider();
  const signatureOk = provider.verifyCheckoutSignature({
    gatewayOrderId: parsed.data.razorpay_order_id,
    gatewayPaymentId: parsed.data.razorpay_payment_id,
    signature: parsed.data.razorpay_signature,
  });

  if (!signatureOk) {
    return NextResponse.json(
      { code: 'PAYMENT_VERIFICATION_FAILED', message: 'Invalid Razorpay signature.' },
      { status: 400 }
    );
  }

  // Authoritative server-side fetch to confirm CAPTURED status, amount, and currency.
  let fetched;
  try {
    fetched = await provider.fetchPayment(parsed.data.razorpay_payment_id);
  } catch {
    return NextResponse.json(
      { code: 'PAYMENT_PROVIDER_UNAVAILABLE', message: 'Unable to verify payment status right now.' },
      { status: 502 }
    );
  }

  if (!fetched.captured) {
    return NextResponse.json(
      {
        code: 'PAYMENT_NOT_CAPTURED',
        message: `Payment is currently "${fetched.status}" and has not been captured yet.`,
      },
      { status: 409 }
    );
  }

  const result = await completeCapturedPayment({
    paymentAttemptId: attempt.id,
    gatewayOrderId: fetched.gatewayOrderId,
    gatewayPaymentId: fetched.paymentId,
    verifiedAmountInPaise: fetched.amountInPaise,
    verifiedCurrency: fetched.currency,
    source: 'VERIFY_API',
  });

  if (!result.ok) {
    return NextResponse.json({ code: result.code, message: result.message }, { status: 400 });
  }

  return NextResponse.json(
    {
      data: {
        orderId: result.orderId,
        orderNumber: result.orderNumber,
        paymentStatus: 'CAPTURED',
        alreadyCaptured: result.alreadyCaptured,
        mode: 'test',
      },
    },
    { status: 200, headers: { 'Cache-Control': 'private, no-store' } }
  );
}
