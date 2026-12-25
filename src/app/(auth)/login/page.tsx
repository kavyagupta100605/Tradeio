'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Eye, EyeOff } from 'lucide-react';
import { z } from 'zod';
import { Button, Checkbox } from '@/components/ui';
import { SITE_CONFIG } from '@/lib/config/site';
import { loginSchema } from '@/server/validators/auth.validator';
import { isAdminRole } from '@/server/services/rbac';
import { useAuthStore } from '@/store';
import type { KycStatus } from '@/types';

type LoginValues = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const router = useRouter();
  const setSessionUser = useAuthStore((state) => state.setSessionUser);
  const [showPassword, setShowPassword] = React.useState(false);
  const [rememberMe, setRememberMe] = React.useState(true);
  const [serverError, setServerError] = React.useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting, isValid },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    mode: 'onChange',
  });

  const onSubmit = async (values: LoginValues) => {
    setServerError(null);
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(values),
    });

    const payload = (await res.json().catch(() => null)) as {
      message?: string;
      data?: {
        id: string;
        email: string;
        displayName: string;
        businessName: string;
        role?: 'RETAILER' | 'ADMIN' | 'SUPER_ADMIN';
        mustChangePassword?: boolean;
        kycStatus?: string;
      };
    } | null;

    if (res.ok && payload?.data) {
      const rawStatus = payload.data.kycStatus;
      const mappedStatus: KycStatus =
        rawStatus === 'APPROVED'
          ? 'approved'
          : rawStatus === 'UNDER_REVIEW'
            ? 'under_review'
            : rawStatus === 'REJECTED'
              ? 'rejected'
              : 'not_submitted';

      setSessionUser({
        id: payload.data.id,
        email: payload.data.email,
        displayName: payload.data.displayName,
        businessName: payload.data.businessName,
        role: payload.data.role ?? 'RETAILER',
        kycStatus: mappedStatus,
      });

      if (isAdminRole(payload.data.role)) {
        router.push(payload.data.mustChangePassword ? '/admin/change-password' : '/admin');
      } else if (rawStatus !== 'APPROVED') {
        router.push('/account/kyc');
      } else {
        router.push('/account');
      }
      router.refresh();
      return;
    }

    setServerError(payload?.message ?? 'Invalid email or password.');
  };

  return (
    <div className="space-y-6">
      <div className="space-y-1.5 text-center md:text-left">
        <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-[28px]">
          Access Your {SITE_CONFIG.name} Account
        </h1>
        <p className="text-sm text-foreground-muted">
          Log in to Manage Orders, Unlock Deals &amp; Track Deliveries
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <div className="space-y-1.5">
          <label htmlFor="login-email" className="block text-sm font-medium text-foreground">
            Email ID
          </label>
          <input
            id="login-email"
            type="email"
            placeholder="name@company.com"
            autoComplete="email"
            className={`h-11 w-full rounded-lg border px-3.5 text-sm text-foreground placeholder:text-foreground-subtle focus:outline-none focus:ring-2 ${
              errors.email
                ? 'border-status-danger bg-white focus:border-status-danger focus:ring-status-danger/20'
                : 'border-border-strong bg-[#eef4ff]/60 focus:border-brand-primary focus:bg-white focus:ring-brand-primary/20'
            }`}
            {...register('email')}
          />
          {errors.email ? (
            <p className="text-xs text-status-danger">{errors.email.message}</p>
          ) : null}
        </div>

        <div className="space-y-1.5">
          <label htmlFor="login-password" className="block text-sm font-medium text-foreground">
            Password
          </label>
          <div className="relative">
            <input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              placeholder="Enter your Password"
              autoComplete="current-password"
              className={`h-11 w-full rounded-lg border px-3.5 pr-11 text-sm text-foreground placeholder:text-foreground-subtle focus:outline-none focus:ring-2 ${
                errors.password
                  ? 'border-status-danger bg-white focus:border-status-danger focus:ring-status-danger/20'
                  : 'border-border-strong bg-white focus:border-brand-primary focus:ring-brand-primary/20'
              }`}
              {...register('password')}
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-foreground-subtle hover:text-foreground"
            >
              {showPassword ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
            </button>
          </div>
          {errors.password ? (
            <p className="text-xs text-status-danger">{errors.password.message}</p>
          ) : null}
        </div>

        <div className="flex items-center justify-between pt-1">
          <Checkbox
            label="Remember me"
            checked={rememberMe}
            onChange={(e) => setRememberMe(e.target.checked)}
          />
          <Link
            href="/forgot-password"
            className="text-sm font-medium text-foreground-muted underline underline-offset-2 hover:text-brand-primary"
          >
            Forgot Password?
          </Link>
        </div>

        {serverError ? (
          <p className="rounded-md border border-status-danger/30 bg-status-danger-soft/50 px-3 py-2 text-xs font-medium text-status-danger">
            {serverError}
          </p>
        ) : null}

        <Button
          type="submit"
          size="lg"
          fullWidth
          disabled={isSubmitting}
          variant={isValid ? 'primary' : 'outline'}
          className={!isValid ? 'bg-gray-200 text-gray-500 hover:bg-gray-200' : undefined}
        >
          {isSubmitting ? 'Logging in…' : 'Log In'}
        </Button>
      </form>

      <p className="text-center text-sm text-foreground-muted">
        Don&apos;t have an account?{' '}
        <Link href="/register" className="font-semibold text-foreground hover:text-brand-primary">
          Sign Up here
        </Link>
      </p>
    </div>
  );
}
