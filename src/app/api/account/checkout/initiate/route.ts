import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getPrisma, isDatabaseConfigured } from '@/server/infrastructure/prisma';
import { checkRateLimit, recordRateLimitHit } from '@/server/infrastructure/rate-limit';
import { isRazorpayTestConfigured } from '@/lib/env';
import { calculateCheckoutTotals } from '@/server/checkout/pricing-service';
import { createRazorpayTestProvider } from '@/server/payments/razorpay-provider';
import { getSessionUserFromCookies } from '@/server/services/auth.service';

// .strict() rejects any unexpected client-supplied fields (price, total, userId, status, etc.)
const initiateSchema = z
  .object({
    shippingAddress: z.string().trim().min(10, 'Enter full shipping address.').max(400),
    idempotencyKey: z.string().trim().min(12, 'Valid idempotencyKey is required.').max(120),
  })
  .strict();

const MAX_ATTEMPTS = 10;
const WINDOW_MS = 15 * 60 * 1000;
const RESERVATION_TTL_MS = 15 * 60 * 1000; // 15 minutes

function buildOrderNumber(): string {
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
  const year = new Date().getFullYear();
  return `MB-${year}-${rand}`;
}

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
  if (user.role !== 'RETAILER') {
    return NextResponse.json(
      { code: 'FORBIDDEN', message: 'Only retailer accounts can place orders.' },
      { status: 403 }
    );
  }
  if (user.kycStatus !== 'APPROVED') {
    return NextResponse.json(
      { code: 'KYC_NOT_APPROVED', message: 'Approved KYC is required before checkout.' },
      { status: 403 }
    );
  }

  const rateKey = `checkout-init:${user.id}`;
  const limit = checkRateLimit(rateKey, MAX_ATTEMPTS);
  if (!limit.allowed) {
    return NextResponse.json(
      { code: 'RATE_LIMITED', message: 'Too many checkout attempts. Please wait and try again.' },
      { status: 429, headers: { 'Retry-After': String(limit.retryAfterSeconds) } }
    );
  }
  recordRateLimitHit(rateKey, WINDOW_MS);

  const body: unknown = await request.json().catch(() => null);
  const parsed = initiateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        code: 'VALIDATION_ERROR',
        message: parsed.error.issues[0]?.message ?? 'Invalid checkout request.',
      },
      { status: 400 }
    );
  }

  if (!isRazorpayTestConfigured()) {
    return NextResponse.json(
      {
        code: 'PAYMENT_PROVIDER_UNAVAILABLE',
        message:
          'Razorpay Test Mode credentials are not configured on the server (RAZORPAY_MODE=test, rzp_test_* key, secrets).',
      },
      { status: 503 }
    );
  }

  const prisma = getPrisma();
  const requestHash = crypto
    .createHash('sha256')
    .update(JSON.stringify({ shippingAddress: parsed.data.shippingAddress }))
    .digest('hex');

  // Idempotency check
  const existingKey = await prisma.checkoutIdempotency.findUnique({
    where: {
      userId_operation_idempotencyKey: {
        userId: user.id,
        operation: 'CHECKOUT_INITIATE',
        idempotencyKey: parsed.data.idempotencyKey,
      },
    },
  });

  if (existingKey) {
    if (existingKey.requestHash !== requestHash) {
      return NextResponse.json(
        {
          code: 'IDEMPOTENCY_CONFLICT',
          message: 'Idempotency key already used with a different checkout payload.',
        },
        { status: 409 }
      );
    }
    if (existingKey.orderId && existingKey.paymentAttemptId) {
      const [order, attempt] = await Promise.all([
        prisma.order.findUnique({ where: { id: existingKey.orderId } }),
        prisma.paymentAttempt.findUnique({ where: { id: existingKey.paymentAttemptId } }),
      ]);
      if (order && attempt) {
        const providerCfg = createRazorpayTestProvider();
        void providerCfg;
        return NextResponse.json(
          {
            data: {
              orderId: order.id,
              orderNumber: order.orderNumber,
              paymentAttemptId: attempt.id,
              gatewayOrderId: attempt.gatewayOrderId,
              publicKeyId: process.env.RAZORPAY_KEY_ID?.trim(),
              amountInPaise: attempt.amountInPaise,
              currency: 'INR',
              mode: 'test',
            },
          },
          { status: 200 }
        );
      }
    }
    return NextResponse.json(
      { code: 'CHECKOUT_ALREADY_IN_PROGRESS', message: 'Checkout is already being processed.' },
      { status: 409 }
    );
  }

  // Load user's DB cart and re-fetch authoritative ProductVariant rows.
  const cartItems = await prisma.cartItem.findMany({ where: { userId: user.id } });
  if (cartItems.length === 0) {
    return NextResponse.json({ code: 'EMPTY_CART', message: 'Your cart is empty.' }, { status: 400 });
  }

  const skus = cartItems.map((c) => c.sku);
  const dbVariants = await prisma.productVariant.findMany({
    where: { sku: { in: skus } },
    include: { product: { select: { title: true } } },
  });
  const variantBySku = new Map(dbVariants.map((v) => [v.sku, v]));

  const pricedInputs = [];
  const reservationsInput: Array<{ variantId: string; sku: string; quantity: number }> = [];
  for (const item of cartItems) {
    const variant = variantBySku.get(item.sku);
    if (!variant) {
      return NextResponse.json(
        {
          code: 'PRODUCT_UNAVAILABLE',
          message: `SKU ${item.sku} is not available in live database inventory for checkout.`,
        },
        { status: 422 }
      );
    }
    if (item.quantity < variant.moq) {
      return NextResponse.json(
        {
          code: 'MOQ_NOT_MET',
          message: `Minimum order quantity for ${variant.sku} is ${variant.moq}.`,
        },
        { status: 400 }
      );
    }
    if (variant.stockQuantity < item.quantity) {
      return NextResponse.json(
        {
          code: 'INSUFFICIENT_STOCK',
          message: `Insufficient stock for ${variant.sku}. Available: ${variant.stockQuantity}.`,
        },
        { status: 409 }
      );
    }

    const label = [variant.ram, variant.storage, variant.colorName].filter(Boolean).join(' • ') || null;
    pricedInputs.push({
      sku: variant.sku,
      title: variant.product.title,
      variantLabel: label,
      quantity: item.quantity,
      unitPriceRupees: variant.wholesalePrice,
    });
    reservationsInput.push({
      variantId: variant.id,
      sku: variant.sku,
      quantity: item.quantity,
    });
  }

  const totals = calculateCheckoutTotals(pricedInputs);
  const orderNumber = buildOrderNumber();
  const expiresAt = new Date(Date.now() + RESERVATION_TTL_MS);

  // Short DB transaction: reserve stock + create Order + OrderItems + Idempotency record.
  // External Razorpay API call happens OUTSIDE the transaction.
  let createdOrder: { id: string; orderNumber: string };
  try {
    createdOrder = await prisma.$transaction(async (tx) => {
      await tx.checkoutIdempotency.create({
        data: {
          userId: user.id,
          operation: 'CHECKOUT_INITIATE',
          idempotencyKey: parsed.data.idempotencyKey,
          requestHash,
          status: 'PROCESSING',
        },
      });

      for (const r of reservationsInput) {
        const decremented = await tx.productVariant.updateMany({
          where: { id: r.variantId, stockQuantity: { gte: r.quantity } },
          data: { stockQuantity: { decrement: r.quantity } },
        });
        if (decremented.count === 0) {
          throw new Error(`INSUFFICIENT_STOCK:${r.sku}`);
        }
      }

      const order = await tx.order.create({
        data: {
          orderNumber,
          userId: user.id,
          status: 'PLACED',
          totalAmount: totals.totalRupees,
          currency: 'INR',
          subtotalInPaise: totals.subtotalInPaise,
          taxInPaise: totals.taxInPaise,
          shippingInPaise: totals.shippingInPaise,
          discountInPaise: totals.discountInPaise,
          totalInPaise: totals.totalInPaise,
          shippingAddress: parsed.data.shippingAddress,
          paymentStatus: 'PENDING',
          items: {
            create: totals.lines.map((line) => ({
              sku: line.sku,
              title: line.title,
              variantLabel: line.variantLabel,
              quantity: line.quantity,
              unitPrice: line.unitPriceRupees,
              unitPriceInPaise: line.unitPriceInPaise,
              lineTotalInPaise: line.lineTotalInPaise,
            })),
          },
          statusEvents: {
            create: {
              status: 'PLACED',
              note: 'Order created — awaiting Razorpay Test Mode payment.',
            },
          },
          stockReservations: {
            create: reservationsInput.map((r) => ({
              variantId: r.variantId,
              sku: r.sku,
              quantity: r.quantity,
              status: 'ACTIVE',
              expiresAt,
            })),
          },
        },
        select: { id: true, orderNumber: true },
      });

      return order;
    });
  } catch (error) {
    const msg = error instanceof Error ? error.message : '';
    if (msg.startsWith('INSUFFICIENT_STOCK:')) {
      return NextResponse.json(
        { code: 'INSUFFICIENT_STOCK', message: 'Requested stock is no longer available.' },
        { status: 409 }
      );
    }
    return NextResponse.json(
      { code: 'INTERNAL_ERROR', message: 'Unable to initiate checkout right now.' },
      { status: 500 }
    );
  }

  // Call Razorpay Orders API OUTSIDE the DB transaction.
  try {
    const provider = createRazorpayTestProvider();
    const gatewayOrder = await provider.createOrder({
      localOrderId: createdOrder.id,
      localOrderNumber: createdOrder.orderNumber,
      amountInPaise: totals.totalInPaise,
      currency: 'INR',
      receipt: createdOrder.orderNumber,
    });

    const attempt = await prisma.$transaction(async (tx) => {
      const createdAttempt = await tx.paymentAttempt.create({
        data: {
          orderId: createdOrder.id,
          provider: 'razorpay',
          gatewayOrderId: gatewayOrder.gatewayOrderId,
          amountInPaise: gatewayOrder.amountInPaise,
          currency: 'INR',
          status: 'PENDING',
        },
      });
      await tx.checkoutIdempotency.update({
        where: {
          userId_operation_idempotencyKey: {
            userId: user.id,
            operation: 'CHECKOUT_INITIATE',
            idempotencyKey: parsed.data.idempotencyKey,
          },
        },
        data: {
          status: 'COMPLETED',
          orderId: createdOrder.id,
          paymentAttemptId: createdAttempt.id,
        },
      });
      return createdAttempt;
    });

    return NextResponse.json(
      {
        data: {
          orderId: createdOrder.id,
          orderNumber: createdOrder.orderNumber,
          paymentAttemptId: attempt.id,
          gatewayOrderId: gatewayOrder.gatewayOrderId,
          publicKeyId: gatewayOrder.publicKeyId,
          amountInPaise: gatewayOrder.amountInPaise,
          currency: 'INR',
          mode: 'test',
        },
      },
      { status: 201 }
    );
  } catch {
    // Release stock reservation cleanly if Razorpay order creation failed.
    await prisma.$transaction(async (tx) => {
      const active = await tx.stockReservation.findMany({
        where: { orderId: createdOrder.id, status: 'ACTIVE' },
      });
      for (const r of active) {
        await tx.stockReservation.update({ where: { id: r.id }, data: { status: 'RELEASED' } });
        await tx.productVariant.update({
          where: { id: r.variantId },
          data: { stockQuantity: { increment: r.quantity } },
        });
      }
      await tx.order.update({
        where: { id: createdOrder.id },
        data: { status: 'CANCELLED', paymentStatus: 'FAILED' },
      });
      await tx.checkoutIdempotency.deleteMany({
        where: {
          userId: user.id,
          operation: 'CHECKOUT_INITIATE',
          idempotencyKey: parsed.data.idempotencyKey,
        },
      });
    });

    return NextResponse.json(
      {
        code: 'PAYMENT_PROVIDER_UNAVAILABLE',
        message: 'Unable to create Razorpay Test Mode order. Please try again.',
      },
      { status: 502 }
    );
  }
}
