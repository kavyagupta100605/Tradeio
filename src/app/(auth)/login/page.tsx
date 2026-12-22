'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Badge, Button, Card, CardContent, CardHeader, Input } from '@/components/ui';
import { loginSchema } from '@/server/validators/auth.validator';
import { useAuthStore } from '@/store';

type LoginValues = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const router = useRouter();
  const [serverError, setServerError] = React.useState<string | null>(null);
  const signInDemo = useAuthStore((state) => state.signInDemo);
  const isDemoAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const signOutDemo = useAuthStore((state) => state.signOutDemo);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (values: LoginValues) => {
    setServerError(null);
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(values),
    });

    if (res.ok) {
      router.push('/account');
      router.refresh();
      return;
    }

    const payload = (await res.json().catch(() => null)) as { message?: string } | null;
    setServerError(payload?.message ?? 'Unable to sign in.');
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <h1 className="text-lg font-semibold text-foreground">Retailer Sign In</h1>
          <Badge variant="info">Phase 2 Auth</Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-3" noValidate>
          <Input
            label="Business Email"
            type="email"
            placeholder="retailer@company.example"
            error={errors.email?.message}
            {...register('email')}
          />
          <Input
            label="Password"
            type="password"
            placeholder="Enter password"
            error={errors.password?.message}
            {...register('password')}
          />
          {serverError ? <p className="text-xs text-status-danger">{serverError}</p> : null}
          <Button type="submit" fullWidth disabled={isSubmitting}>
            {isSubmitting ? 'Signing in…' : 'Sign In'}
          </Button>
        </form>

        <div className="space-y-2 border-t border-border pt-4">
          <p className="text-xs text-foreground-subtle">
            Previewing without PostgreSQL configured? Use the temporary demo toggle:
          </p>
          {isDemoAuthenticated ? (
            <Button variant="outline" size="sm" fullWidth onClick={signOutDemo}>
              Sign Out Demo Mode
            </Button>
          ) : (
            <Button
              variant="outline"
              size="sm"
              fullWidth
              onClick={() => {
                signInDemo();
                router.push('/account');
              }}
            >
              Continue as Demo Retailer
            </Button>
          )}
        </div>

        <div className="flex items-center justify-between pt-1 text-xs text-foreground-muted">
          <Link href="/register" className="hover:text-brand-primary">
            Register business
          </Link>
          <Link href="/forgot-password" className="hover:text-brand-primary">
            Forgot password?
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}
