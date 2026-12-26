'use client';

import * as React from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { CheckCircle2, KeyRound } from 'lucide-react';
import { BrandLogo } from '@/components/common/brand-logo';
import { Button, Card, CardContent, CardHeader, Input } from '@/components/ui';

function SetPasswordForm() {
  const searchParams = useSearchParams();
  const token = searchParams.get('token')?.trim() ?? '';

  const [newPassword, setNewPassword] = React.useState('');
  const [confirmPassword, setConfirmPassword] = React.useState('');
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [done, setDone] = React.useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!token) {
      setError('Missing set-password token. Please open the full link from your email.');
      return;
    }
    if (newPassword.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    const res = await fetch('/api/auth/reset-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token, newPassword }),
    });
    setSubmitting(false);

    const payload = (await res.json().catch(() => null)) as { message?: string } | null;
    if (!res.ok) {
      setError(payload?.message ?? 'Unable to set password. The link may be invalid or expired.');
      return;
    }
    setDone(true);
  };

  if (done) {
    return (
      <div className="space-y-4 text-center">
        <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" />
        <div className="space-y-1">
          <h2 className="text-lg font-semibold text-foreground">Password Set</h2>
          <p className="text-xs text-foreground-muted">
            Your password has been saved and any previous sessions have been signed out.
          </p>
        </div>
        <Link href="/admin/login" className="block">
          <Button fullWidth>Go to Admin Login</Button>
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3" noValidate>
      <Input
        label="New Password (min 8 characters)"
        type="password"
        value={newPassword}
        onChange={(e) => setNewPassword(e.target.value)}
        autoComplete="new-password"
        required
      />
      <Input
        label="Confirm Password"
        type="password"
        value={confirmPassword}
        onChange={(e) => setConfirmPassword(e.target.value)}
        autoComplete="new-password"
        required
      />
      {error ? <p className="text-xs font-medium text-status-danger">{error}</p> : null}
      <Button type="submit" fullWidth disabled={submitting || !token}>
        {submitting ? 'Saving…' : 'Set Password'}
      </Button>
      {!token ? (
        <p className="text-center text-xs text-status-danger">
          This link is missing a valid token. Ask your Super Admin to send a new link.
        </p>
      ) : null}
    </form>
  );
}

export default function SetPasswordPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-brand-charcoal-deep px-4 py-12">
      <div className="mb-6">
        <BrandLogo inverted />
      </div>
      <Card className="w-full max-w-md">
        <CardHeader className="space-y-1">
          <div className="flex items-center gap-2 text-brand-primary">
            <KeyRound className="h-5 w-5" />
            <span className="text-xs font-semibold uppercase tracking-wide">Account Setup</span>
          </div>
          <h1 className="text-xl font-bold text-foreground">Set Your Password</h1>
          <p className="text-xs text-foreground-muted">
            Use the single-use link sent by your Super Admin to create your password.
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          <React.Suspense fallback={<p className="text-xs text-foreground-muted">Loading…</p>}>
            <SetPasswordForm />
          </React.Suspense>
          <p className="text-center text-xs text-foreground-muted">
            <Link href="/admin/login" className="hover:text-brand-primary hover:underline">
              ← Back to Admin Login
            </Link>
          </p>
        </CardContent>
      </Card>
    </main>
  );
}
