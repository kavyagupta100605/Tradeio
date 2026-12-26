import crypto from 'crypto';
import { resolveRazorpayTestConfig, type RazorpayTestConfig } from '@/lib/env';
import {
  assertPositiveSafePaise,
  type CreateGatewayOrderInput,
  type CreateGatewayOrderResult,
  type FetchedGatewayPayment,
  type RazorpayProvider,
} from './payment-provider';

const RAZORPAY_API_BASE = 'https://api.razorpay.com/v1';
const GATEWAY_TIMEOUT_MS = 10_000;

function timingSafeHexEqual(expectedHex: string, actualHex: string): boolean {
  const normalizedActual = actualHex.trim().toLowerCase();
  const normalizedExpected = expectedHex.trim().toLowerCase();

  if (!normalizedExpected || !normalizedActual) return false;
  if (!/^[0-9a-f]+$/.test(normalizedActual)) return false;

  const expectedBuf = Buffer.from(normalizedExpected, 'hex');
  const actualBuf = Buffer.from(normalizedActual, 'hex');
  if (expectedBuf.length === 0 || expectedBuf.length !== actualBuf.length) {
    return false;
  }

  return crypto.timingSafeEqual(expectedBuf, actualBuf);
}

function buildBasicAuthHeader(keyId: string, keySecret: string): string {
  return `Basic ${Buffer.from(`${keyId}:${keySecret}`, 'utf8').toString('base64')}`;
}

export function createRazorpayTestProvider(
  configOverride?: RazorpayTestConfig
): RazorpayProvider {
  const config = configOverride ?? resolveRazorpayTestConfig();
  const authHeader = buildBasicAuthHeader(config.keyId, config.keySecret);

  return {
    async createOrder(input: CreateGatewayOrderInput): Promise<CreateGatewayOrderResult> {
      assertPositiveSafePaise(input.amountInPaise);
      if (input.currency !== 'INR') {
        throw new Error('Only INR currency is supported.');
      }

      const res = await fetch(`${RAZORPAY_API_BASE}/orders`, {
        method: 'POST',
        headers: {
          Authorization: authHeader,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount: input.amountInPaise,
          currency: input.currency,
          receipt: input.receipt.slice(0, 40),
          notes: {
            localOrderId: input.localOrderId,
            localOrderNumber: input.localOrderNumber,
            mode: 'test',
          },
        }),
        signal: AbortSignal.timeout(GATEWAY_TIMEOUT_MS),
      });

      if (!res.ok) {
        throw new Error(`RAZORPAY_ORDER_CREATE_FAILED_${res.status}`);
      }

      const data = (await res.json()) as {
        id?: unknown;
        amount?: unknown;
        currency?: unknown;
      };

      if (
        typeof data.id !== 'string' ||
        !data.id.startsWith('order_') ||
        data.amount !== input.amountInPaise ||
        data.currency !== 'INR'
      ) {
        throw new Error('RAZORPAY_ORDER_RESPONSE_INVALID');
      }

      return {
        provider: 'razorpay',
        gatewayOrderId: data.id,
        amountInPaise: data.amount,
        currency: 'INR',
        publicKeyId: config.keyId,
      };
    },

    verifyCheckoutSignature({ gatewayOrderId, gatewayPaymentId, signature }): boolean {
      if (!gatewayOrderId.trim() || !gatewayPaymentId.trim() || !signature.trim()) {
        return false;
      }
      const expected = crypto
        .createHmac('sha256', config.keySecret)
        .update(`${gatewayOrderId}|${gatewayPaymentId}`, 'utf8')
        .digest('hex');

      return timingSafeHexEqual(expected, signature);
    },

    async fetchPayment(gatewayPaymentId: string): Promise<FetchedGatewayPayment> {
      const cleanId = gatewayPaymentId.trim();
      if (!cleanId || !cleanId.startsWith('pay_')) {
        throw new Error('INVALID_PAYMENT_ID');
      }

      const res = await fetch(`${RAZORPAY_API_BASE}/payments/${encodeURIComponent(cleanId)}`, {
        method: 'GET',
        headers: { Authorization: authHeader },
        signal: AbortSignal.timeout(GATEWAY_TIMEOUT_MS),
      });

      if (!res.ok) {
        throw new Error(`RAZORPAY_PAYMENT_FETCH_FAILED_${res.status}`);
      }

      const data = (await res.json()) as {
        id?: unknown;
        order_id?: unknown;
        amount?: unknown;
        currency?: unknown;
        status?: unknown;
        captured?: unknown;
      };

      if (
        typeof data.id !== 'string' ||
        typeof data.order_id !== 'string' ||
        typeof data.amount !== 'number' ||
        data.currency !== 'INR' ||
        typeof data.status !== 'string'
      ) {
        throw new Error('RAZORPAY_PAYMENT_RESPONSE_INVALID');
      }

      return {
        paymentId: data.id,
        gatewayOrderId: data.order_id,
        amountInPaise: data.amount,
        currency: 'INR',
        status: data.status,
        captured: Boolean(data.captured) || data.status === 'captured',
      };
    },

    verifyWebhookSignature(rawBody: Buffer, signature: string): boolean {
      if (!rawBody || rawBody.length === 0 || !signature.trim()) {
        return false;
      }
      const expected = crypto
        .createHmac('sha256', config.webhookSecret)
        .update(rawBody)
        .digest('hex');

      return timingSafeHexEqual(expected, signature);
    },
  };
}
