import crypto from 'crypto';
import { describe, expect, it } from 'vitest';
import { createRazorpayTestProvider } from '@/server/payments/razorpay-provider';
import {
  canTransitionPaymentStatus,
  isTerminalCapturedState,
} from '@/server/payments/payment-state-machine';

const TEST_CONFIG = {
  provider: 'razorpay' as const,
  mode: 'test' as const,
  keyId: 'rzp_test_unit_key',
  keySecret: 'unit_test_key_secret_12345',
  webhookSecret: 'unit_test_webhook_secret_67890',
};

describe('Razorpay Test Mode provider signature verification', () => {
  const provider = createRazorpayTestProvider(TEST_CONFIG);

  it('accepts valid Checkout HMAC-SHA256 signature and rejects tampered or wrong-length ones', () => {
    const gatewayOrderId = 'order_test_123';
    const gatewayPaymentId = 'pay_test_456';
    const validSig = crypto
      .createHmac('sha256', TEST_CONFIG.keySecret)
      .update(`${gatewayOrderId}|${gatewayPaymentId}`, 'utf8')
      .digest('hex');

    expect(
      provider.verifyCheckoutSignature({ gatewayOrderId, gatewayPaymentId, signature: validSig })
    ).toBe(true);

    expect(
      provider.verifyCheckoutSignature({
        gatewayOrderId,
        gatewayPaymentId,
        signature: `${validSig.slice(0, -1)}${validSig.endsWith('0') ? '1' : '0'}`,
      })
    ).toBe(false);

    expect(
      provider.verifyCheckoutSignature({
        gatewayOrderId,
        gatewayPaymentId,
        signature: 'short',
      })
    ).toBe(false);

    expect(
      provider.verifyCheckoutSignature({
        gatewayOrderId,
        gatewayPaymentId,
        signature: 'not-hex!!!',
      })
    ).toBe(false);
  });

  it('verifies webhook signatures against exact raw body bytes', () => {
    const rawBody = Buffer.from('{"event":"payment.captured","payload":{}}', 'utf8');
    const validWebhookSig = crypto
      .createHmac('sha256', TEST_CONFIG.webhookSecret)
      .update(rawBody)
      .digest('hex');

    expect(provider.verifyWebhookSignature(rawBody, validWebhookSig)).toBe(true);

    const modifiedBody = Buffer.from('{ "event": "payment.captured", "payload": {} }', 'utf8');
    expect(provider.verifyWebhookSignature(modifiedBody, validWebhookSig)).toBe(false);
    expect(provider.verifyWebhookSignature(rawBody, '')).toBe(false);
  });
});

describe('Payment state machine', () => {
  it('allows valid forward transitions and blocks backward/stale transitions', () => {
    expect(canTransitionPaymentStatus('PENDING', 'AUTHORIZED')).toBe(true);
    expect(canTransitionPaymentStatus('PENDING', 'CAPTURED')).toBe(true);
    expect(canTransitionPaymentStatus('AUTHORIZED', 'CAPTURED')).toBe(true);
    expect(canTransitionPaymentStatus('PENDING', 'FAILED')).toBe(true);

    // Stale failure or cancel MUST NOT downgrade CAPTURED
    expect(canTransitionPaymentStatus('CAPTURED', 'FAILED')).toBe(false);
    expect(canTransitionPaymentStatus('CAPTURED', 'CANCELLED')).toBe(false);
    expect(canTransitionPaymentStatus('FAILED', 'CAPTURED')).toBe(false);
    expect(isTerminalCapturedState('CAPTURED')).toBe(true);
    expect(isTerminalCapturedState('PENDING')).toBe(false);
  });
});
