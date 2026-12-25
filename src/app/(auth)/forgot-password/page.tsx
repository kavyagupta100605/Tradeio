'use client';

import * as React from 'react';
import Link from 'next/link';
import { CheckCircle2, Mail } from 'lucide-react';
import { Button, Input } from '@/components/ui';

export default function ForgotPasswordPage() {
  const [email, setEmail] = React.useState('');
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [sentMessage, setSentMessage] = React.useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSentMessage(null);
    setSubmitting(true);

    const res = await fetch('/api/auth/forgot-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    });
    setSubmitting(false);

    const payload = (await res.json().catch(() => null)) as { message?: string } | null;
    if (!res.ok) {
      setError(payload?.message ?? 'Unable to request password reset.');
      return;
    }

    setSentMessage(
      payload?.message ??
        'If a retailer account exists for that email, a password reset link has been sent.'
    );
  };

  return (
    <div className="space-y-6">
      <div className="space-y-1.5 text-center md:text-left">
        <h1 className="text-2xl font-bold tracking-tight text-foreground">Forgot Password</h1>
        <p className="text-sm text-foreground-muted">
          Enter your registered business email to receive a one-time reset link (expires in 30
          minutes).
        </p>
      </div>

      {sentMessage ? (
        <div className="flex items-start gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
          <div className="space-y-1">
            <p className="font-medium">{sentMessage}</p>
            <p className="text-xs text-emerald-800">
              Admin worker accounts cannot self-reset — contact your Super Admin if needed.
            </p>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Registered Email"
            type="email"
            placeholder="name@company.com"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          {error ? (
            <p className="rounded-md border border-status-danger/30 bg-status-danger-soft/50 px-3 py-2 text-xs font-medium text-status-danger">
              {error}
            </p>
          ) : null}
          <Button type="submit" size="lg" fullWidth disabled={submitting}>
            <Mail className="h-4 w-4" />
            <span>{submitting ? 'Sending Reset Link…' : 'Send Reset Link'}</span>
          </Button>
        </form>
      )}

      <p className="text-center text-sm text-foreground-muted">
        <Link href="/login" className="font-medium text-brand-primary hover:underline">
          ← Back to Sign In
        </Link>
      </p>
    </div>
  );
}
