'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Badge, Button, Card, CardContent, CardHeader, Input } from '@/components/ui';
import { registerSchema } from '@/server/validators/auth.validator';
import { useAuthStore } from '@/store';

type RegisterValues = z.infer<typeof registerSchema>;

export default function RegisterPage() {
  const router = useRouter();
  const setSessionUser = useAuthStore((state) => state.setSessionUser);
  const [serverError, setServerError] = React.useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
  });

  const onSubmit = async (values: RegisterValues) => {
    setServerError(null);
    const res = await fetch('/api/auth/register', {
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
      };
    } | null;

    if (res.ok && payload?.data) {
      setSessionUser({
        id: payload.data.id,
        email: payload.data.email,
        displayName: payload.data.displayName,
        businessName: payload.data.businessName,
        kycStatus: 'not_submitted',
      });
      router.push('/account/kyc');
      router.refresh();
      return;
    }

    setServerError(payload?.message ?? 'Unable to create account.');
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <h1 className="text-lg font-semibold text-foreground">Business Registration</h1>
          <Badge variant="info">Phase 2 Auth</Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-3" noValidate>
          <Input
            label="Full Name"
            placeholder="Your name"
            error={errors.displayName?.message}
            {...register('displayName')}
          />
          <Input
            label="Registered Business Name"
            placeholder="Store or company name"
            error={errors.businessName?.message}
            {...register('businessName')}
          />
          <Input
            label="Business Email"
            type="email"
            placeholder="name@company.example"
            error={errors.email?.message}
            {...register('email')}
          />
          <Input
            label="Password"
            type="password"
            placeholder="Minimum 8 characters"
            error={errors.password?.message}
            {...register('password')}
          />
          {serverError ? <p className="text-xs text-status-danger">{serverError}</p> : null}
          <Button type="submit" fullWidth disabled={isSubmitting}>
            {isSubmitting ? 'Creating account…' : 'Create Retailer Account'}
          </Button>
        </form>

        <p className="text-center text-xs text-foreground-muted">
          Already registered?{' '}
          <Link href="/login" className="font-medium text-brand-primary hover:underline">
            Sign in
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
