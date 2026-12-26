'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ShieldAlert } from 'lucide-react';
import { z } from 'zod';
import { BrandLogo } from '@/components/common/brand-logo';
import { Button, Card, CardContent, CardHeader, Input } from '@/components/ui';
import { isAdminRole } from '@/server/services/rbac';
import { loginSchema } from '@/server/validators/auth.validator';

type LoginValues = z.infer<typeof loginSchema>;

export default function AdminLoginPage() {
  const router = useRouter();
  const [error, setError] = React.useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({ resolver: zodResolver(loginSchema) });

  const onSubmit = async (values: LoginValues) => {
    setError(null);
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(values),
    });

    const payload = (await res.json().catch(() => null)) as {
      message?: string;
      data?: { role?: string; mustChangePassword?: boolean };
    } | null;

    if (!res.ok) {
      setError(payload?.message ?? 'Invalid credentials.');
      return;
    }

    if (!isAdminRole(payload?.data?.role)) {
      await fetch('/api/auth/logout', { method: 'POST' });
      setError('Admin access required. This account does not have an admin role.');
      return;
    }

    const needsChange =
      payload?.data?.role === 'SUPER_ADMIN' && Boolean(payload?.data?.mustChangePassword);
    router.push(needsChange ? '/admin/change-password' : '/admin');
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
            <ShieldAlert className="h-5 w-5" />
            <span className="text-xs font-semibold uppercase tracking-wide">Restricted</span>
          </div>
          <h1 className="text-xl font-bold text-foreground">Admin Panel Login</h1>
          <p className="text-xs text-foreground-muted">
            Sign in with an <code className="font-mono">ADMIN</code> or{' '}
            <code className="font-mono">SUPER_ADMIN</code> account.
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-3" noValidate>
            <Input
              label="Admin Email"
              type="email"
              error={errors.email?.message}
              {...register('email')}
            />
            <Input
              label="Password"
              type="password"
              error={errors.password?.message}
              {...register('password')}
            />
            {error ? <p className="text-xs font-medium text-status-danger">{error}</p> : null}
            <Button type="submit" fullWidth disabled={isSubmitting}>
              {isSubmitting ? 'Verifying…' : 'Sign In to Admin'}
            </Button>
          </form>

          <p className="text-center text-xs text-foreground-muted">
            <Link href="/" className="hover:text-brand-primary hover:underline">
              ← Back to Storefront
            </Link>
          </p>
        </CardContent>
      </Card>
    </main>
  );
}
