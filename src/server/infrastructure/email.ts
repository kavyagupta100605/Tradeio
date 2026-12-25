import crypto from 'crypto';

const UPPER = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const LOWER = 'abcdefghijkmnopqrstuvwxyz';
const DIGITS = '23456789';
const SYMBOLS = '!@#$%&*';
const ALL_CHARS = UPPER + LOWER + DIGITS + SYMBOLS;

/**
 * Generates a cryptographically secure random password containing uppercase,
 * lowercase, digits, and safe symbols (omitting ambiguous chars like 0/O, 1/l).
 */
export function generateSecurePassword(length = 12): string {
  const safeLength = Math.max(10, length);
  const chars = [
    UPPER[crypto.randomInt(UPPER.length)]!,
    LOWER[crypto.randomInt(LOWER.length)]!,
    DIGITS[crypto.randomInt(DIGITS.length)]!,
    SYMBOLS[crypto.randomInt(SYMBOLS.length)]!,
  ];

  while (chars.length < safeLength) {
    chars.push(ALL_CHARS[crypto.randomInt(ALL_CHARS.length)]!);
  }

  // Fisher-Yates shuffle using crypto.randomInt
  for (let i = chars.length - 1; i > 0; i--) {
    const j = crypto.randomInt(i + 1);
    const tmp = chars[i]!;
    chars[i] = chars[j]!;
    chars[j] = tmp;
  }

  return chars.join('');
}

export interface EmailSendResult {
  sent: boolean;
  reason?: string;
}

/**
 * Sends worker login credentials using Resend HTTP API when RESEND_API_KEY is set.
 * In local dev without an API key, returns { sent: false, reason } cleanly so the
 * Super Admin can still view and copy the one-time generated password.
 */

export async function sendWorkerCredentialsEmail(params: {
  to: string;
  displayName: string;
  password: string;
  isReset?: boolean;
}): Promise<EmailSendResult> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) {
    return { sent: false, reason: 'EMAIL_NOT_CONFIGURED' };
  }

  const from = process.env.EMAIL_FROM?.trim() || 'MarketBridge <onboarding@resend.dev>';
  const testTo = process.env.EMAIL_TEST_RECIPIENT?.trim();
  const appUrl = process.env.NEXT_PUBLIC_APP_URL?.trim() || 'http://localhost:3000';

  const subject = params.isReset
    ? 'Your MarketBridge Admin Password Has Been Updated'
    : 'Your MarketBridge Admin Worker Account Credentials';
  const text = [
    `Hi ${params.displayName},`,
    '',
    params.isReset
      ? 'A Super Admin has updated your MarketBridge Admin Panel password.'
      : 'A Super Admin has created your MarketBridge Admin Panel worker account.',
    '',
    `Login URL: ${appUrl.replace(/\/$/, '')}/admin/login`,
    `Email: ${params.to}`,
    `Password: ${params.password}`,
    '',
    'Please keep these credentials private.',
  ].join('\n');

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to: [testTo || params.to],
        subject: testTo ? `[Test for ${params.to}] ${subject}` : subject,
        text,
      }),
    });

    if (!res.ok) {
      console.error('Resend error:', res.status, await res.text());
      return { sent: false, reason: `EMAIL_PROVIDER_ERROR_${res.status}` };
    }
    return { sent: true };
  } catch (err) {
    console.error('Email network error:', err);
    return { sent: false, reason: 'EMAIL_NETWORK_ERROR' };
  }
}

/**
 * Sends a one-time password reset link to a retailer user (30-minute expiry).
 */
export async function sendPasswordResetEmail(params: {
  to: string;
  displayName: string;
  resetToken: string;
}): Promise<EmailSendResult> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) {
    return { sent: false, reason: 'EMAIL_NOT_CONFIGURED' };
  }

  const from = process.env.EMAIL_FROM?.trim() || 'MarketBridge <onboarding@resend.dev>';
  const testTo = process.env.EMAIL_TEST_RECIPIENT?.trim();
  const appUrl = (process.env.NEXT_PUBLIC_APP_URL?.trim() || 'http://localhost:3000').replace(/\/$/, '');
  const resetUrl = `${appUrl}/reset-password?token=${encodeURIComponent(params.resetToken)}`;

  const subject = 'Reset Your MarketBridge Password';
  const text = [
    `Hi ${params.displayName},`,
    '',
    'We received a request to reset your MarketBridge password.',
    'This link expires in 30 minutes and can only be used once:',
    '',
    resetUrl,
    '',
    'If you did not request this, you can safely ignore this email.',
  ].join('\n');

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to: [testTo || params.to],
        subject: testTo ? `[Test for ${params.to}] ${subject}` : subject,
        text,
      }),
    });

    if (!res.ok) {
      console.error('Resend reset error:', res.status, await res.text());
      return { sent: false, reason: `EMAIL_PROVIDER_ERROR_${res.status}` };
    }
    return { sent: true };
  } catch (err) {
    console.error('Reset email network error:', err);
    return { sent: false, reason: 'EMAIL_NETWORK_ERROR' };
  }
}