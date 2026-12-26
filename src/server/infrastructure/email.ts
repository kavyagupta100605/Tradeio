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
 * Resolves the effective email recipient and subject.
 * EMAIL_TEST_RECIPIENT is strictly ignored when NODE_ENV === 'production' so
 * real customer/worker emails are never misrouted in production.
 */
export function resolveEmailRecipient(
  to: string,
  subject: string
): { to: string; subject: string } {
  const isProd = process.env.NODE_ENV === 'production';
  const testTo = isProd ? undefined : process.env.EMAIL_TEST_RECIPIENT?.trim();
  if (testTo) {
    return {
      to: testTo,
      subject: `[Test for ${to}] ${subject}`,
    };
  }
  return { to, subject };
}

/**
 * Sends a single-use, expiring set-password link (24-hour expiry) to an admin worker.
 * Never emails plaintext passwords.
 */
export async function sendWorkerSetPasswordEmail(params: {
  to: string;
  displayName: string;
  token: string;
  isReset?: boolean;
}): Promise<EmailSendResult> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) {
    return { sent: false, reason: 'EMAIL_NOT_CONFIGURED' };
  }

  const from = process.env.EMAIL_FROM?.trim() || 'MarketBridge <onboarding@resend.dev>';
  const appUrl = (process.env.NEXT_PUBLIC_APP_URL?.trim() || 'http://localhost:3000').replace(
    /\/$/,
    ''
  );
  const setPasswordUrl = `${appUrl}/set-password?token=${encodeURIComponent(params.token)}`;

  const rawSubject = params.isReset
    ? 'Reset Your MarketBridge Admin Password'
    : 'Set Your MarketBridge Admin Worker Password';
  const target = resolveEmailRecipient(params.to, rawSubject);

  const text = [
    `Hi ${params.displayName},`,
    '',
    params.isReset
      ? 'A Super Admin has sent you a link to set a new MarketBridge Admin Panel password.'
      : 'A Super Admin has created your MarketBridge Admin Panel worker account.',
    '',
    'Use this single-use link to set your password (expires in 24 hours):',
    '',
    setPasswordUrl,
    '',
    `Login URL after setting your password: ${appUrl}/admin/login`,
    `Work Email: ${params.to}`,
    '',
    'If you did not expect this email, please contact your Super Admin.',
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
        to: [target.to],
        subject: target.subject,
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
  const appUrl = (process.env.NEXT_PUBLIC_APP_URL?.trim() || 'http://localhost:3000').replace(
    /\/$/,
    ''
  );
  const resetUrl = `${appUrl}/reset-password?token=${encodeURIComponent(params.resetToken)}`;

  const target = resolveEmailRecipient(params.to, 'Reset Your MarketBridge Password');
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
        to: [target.to],
        subject: target.subject,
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