'use client';

import * as React from 'react';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import { z } from 'zod';
import { MobileBottomNav, SiteFooter, SiteHeader } from '@/components/layout';
import { Badge, Button, Card, CardContent, CardHeader, Input } from '@/components/ui';
import { kycSubmissionSchema } from '@/server/validators/auth.validator';

type KycValues = z.infer<typeof kycSubmissionSchema>;

export default function KycSubmissionPage() {
  const [serverError, setServerError] = React.useState<string | null>(null);
  const [submitted, setSubmitted] = React.useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<KycValues>({
    resolver: zodResolver(kycSubmissionSchema),
  });

  const onSubmit = async (values: KycValues) => {
    setServerError(null);
    const res = await fetch('/api/account/kyc', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(values),
    });

    if (res.ok) {
      setSubmitted(true);
      return;
    }

    const payload = (await res.json().catch(() => null)) as { message?: string } | null;
    setServerError(payload?.message ?? 'Unable to submit KYC details.');
  };

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="mobile-nav-safe-bottom mx-auto w-full max-w-2xl flex-1 space-y-6 px-4 py-10">
        <Link
          href="/account"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-foreground-muted hover:text-brand-primary"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Account
        </Link>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <div>
              <h1 className="text-lg font-semibold text-foreground">
                Business GST &amp; KYC Verification
              </h1>
              <p className="text-xs text-foreground-muted">
                Required to unlock verified B2B wholesale pricing and ordering.
              </p>
            </div>
            <Badge variant="info">Phase 2</Badge>
          </CardHeader>

          <CardContent>
            {submitted ? (
              <div className="space-y-3 py-6 text-center">
                <CheckCircle2 className="mx-auto h-10 w-10 text-status-success" />
                <h2 className="text-base font-semibold text-foreground">
                  KYC Submitted — Under Review
                </h2>
                <p className="text-sm text-foreground-muted">
                  Your GST verification details have been saved with status{' '}
                  <strong>UNDER_REVIEW</strong>.
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
                <Input
                  label="Registered Business Name"
                  placeholder="Legal entity or store name"
                  error={errors.businessName?.message}
                  {...register('businessName')}
                />
                <Input
                  label="15-Character GSTIN"
                  placeholder="27AABCU9603R1ZM"
                  error={errors.gstNumber?.message}
                  {...register('gstNumber')}
                />
                <Input
                  label="Registered Business Address"
                  placeholder="Street, city, state, pincode"
                  error={errors.businessAddress?.message}
                  {...register('businessAddress')}
                />
                <Input
                  label="Document Reference / Note (optional)"
                  placeholder="File upload storage connects in next step"
                  error={errors.documentNote?.message}
                  {...register('documentNote')}
                />
                {serverError ? <p className="text-xs text-status-danger">{serverError}</p> : null}
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting ? 'Submitting…' : 'Submit for KYC Review'}
                </Button>
              </form>
            )}
          </CardContent>
        </Card>
      </main>
      <SiteFooter />
      <MobileBottomNav />
    </div>
  );
}
