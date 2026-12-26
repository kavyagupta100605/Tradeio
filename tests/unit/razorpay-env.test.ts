import { describe, expect, it } from 'vitest';
import {
  isRazorpayTestConfigured,
  resolveRazorpayTestConfig,
} from '@/lib/env';

const VALID_TEST_ENV = {
  PAYMENT_PROVIDER: 'razorpay',
  RAZORPAY_MODE: 'test',
  RAZORPAY_KEY_ID: 'rzp_test_1234567890abcd',
  RAZORPAY_KEY_SECRET: 'test_secret_value_placeholder',
  RAZORPAY_WEBHOOK_SECRET: 'test_webhook_secret_placeholder',
};

describe('Razorpay Test Mode environment guard', () => {
  it('accepts valid explicit test-mode configuration', () => {
    const cfg = resolveRazorpayTestConfig(VALID_TEST_ENV);
    expect(cfg.mode).toBe('test');
    expect(cfg.provider).toBe('razorpay');
    expect(isRazorpayTestConfigured(VALID_TEST_ENV)).toBe(true);
  });

  it('rejects live mode explicitly', () => {
    expect(() =>
      resolveRazorpayTestConfig({ ...VALID_TEST_ENV, RAZORPAY_MODE: 'live' })
    ).toThrow(/RAZORPAY_MODE/);
  });

  it('rejects missing RAZORPAY_MODE', () => {
    expect(() =>
      resolveRazorpayTestConfig({ ...VALID_TEST_ENV, RAZORPAY_MODE: undefined })
    ).toThrow(/RAZORPAY_MODE/);
  });

  it('rejects live-looking key IDs even if RAZORPAY_MODE=test', () => {
    expect(() =>
      resolveRazorpayTestConfig({
        ...VALID_TEST_ENV,
        RAZORPAY_KEY_ID: 'rzp_live_1234567890abcd',
      })
    ).toThrow(/rzp_test_/);
  });

  it('rejects missing secrets', () => {
    expect(() =>
      resolveRazorpayTestConfig({ ...VALID_TEST_ENV, RAZORPAY_KEY_SECRET: '' })
    ).toThrow(/incomplete/);
    expect(() =>
      resolveRazorpayTestConfig({ ...VALID_TEST_ENV, RAZORPAY_WEBHOOK_SECRET: '' })
    ).toThrow(/incomplete/);
  });
});
