'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { KeyRound } from 'lucide-react';
import { BrandLogo } from '@/components/common/brand-logo';
import { Button, Card, CardContent, CardHeader, Input } from '@/components/ui';

export default function AdminChangePasswordClient() {
  const router = useRouter();
  const [currentPassword, setCurrentPassword] = React.useState('');
  const [newPassword, setNewPassword] = React.useState('');
  const [confirmPassword, setConfirmPassword] = React.useState('');
  const [error, setError] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (newPassword.length < 8) {
      setError('New password must be at least 8 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('New password and confirmation do not match.');
      return;
    }

    setSubmitting(true);
    const res = await fetch('/api/admin/change-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ currentPassword, newPassword }),
    });
    setSubmitting(false);

    const payload = (await res.json().catch(() => null)) as { message?: string } | null;
    if (!res.ok) {
      setError(payload?.message ?? 'Unable to update password.');
      return;
    }

    router.push('/admin');
    router.refresh();
  };

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-brand-charcoal-deep px-4 py-12">
      <div className="mb-6">
        <BrandLogo inverted />
      </div>
      <Card className="w-full max-w-md">
        <CardHeader className="space-y-1">
          <div className="flex items-center gap-2 text-brand-primary">
            <KeyRound className="h-5 w-5" />
            <span className="text-xs font-semibold uppercase tracking-wide">Security</span>
          </div>
          <h1 className="text-xl font-bold text-foreground">Change Your Password</h1>
          <p className="text-xs text-foreground-muted">
            Update your Super Admin password. Other active sessions will be signed out
            automatically.
          </p>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-3">
            <Input
              label="Current Password"
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              required
            />
            <Input
              label="New Password (min 8 chars)"
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
            />
            <Input
              label="Confirm New Password"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
            />
            {error ? <p className="text-xs font-medium text-status-danger">{error}</p> : null}
            <Button type="submit" fullWidth disabled={submitting}>
              {submitting ? 'Updating…' : 'Save New Password'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </main>
  );
}
