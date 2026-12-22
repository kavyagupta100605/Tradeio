'use client';

import * as React from 'react';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, CheckCircle2, Clock, XCircle } from 'lucide-react';
import { z } from 'zod';
import { MobileBottomNav, SiteFooter, SiteHeader } from '@/components/layout';
import { Badge, Button, Card, CardContent, CardHeader, Input, LoadingState } from '@/components/ui';
import { kycSubmissionSchema } from '@/server/validators/auth.validator';
import { useAuthStore } from '@/store';

type KycValues = z.infer<typeof kycSubmissionSchema>;

interface SavedKycProfile {
  businessName: string;
  gstNumber: string;
  businessAddress: string;
  documentNote: string | null;
  status: 'NOT_SUBMITTED' | 'UNDER_REVIEW' | 'APPROVED' | 'REJECTED';
  reviewNotes: string | null;
  submittedAt: string;
}

export default function KycSubmissionPage() {
  const [loading, setLoading] = React.useState(true);
  const [savedProfile, setSavedProfile] = React.useState<SavedKycProfile | null>(null);
  const [editing, setEditing] = React.useState(false);
  const [serverError, setServerError] = React.useState<string | null>(null);

  const setDemoKycStatus = useAuthStore((state) => state.setDemoKycStatus);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<KycValues>({
    resolver: zodResolver(kycSubmissionSchema),
  });

  // Always load the user's saved KYC state from PostgreSQL on mount
  React.useEffect(() => {
    let active = true;
    fetch('/api/account/kyc', { credentials: 'include', cache: 'no-store' })
      .then((res) => (res.ok ? (res.json() as Promise<{ data: SavedKycProfile | null }>) : null))
      .then((payload) => {
        if (!active) return;
        const profile = payload?.data ?? null;
        if (profile) {
          setSavedProfile(profile);
          reset({
            businessName: profile.businessName,
            gstNumber: profile.gstNumber,
            businessAddress: profile.businessAddress,
            documentNote: profile.documentNote ?? '',
          });
          setDemoKycStatus(
            profile.status === 'APPROVED'
              ? 'approved'
              : profile.status === 'UNDER_REVIEW'
                ? 'under_review'
                : profile.status === 'REJECTED'
                  ? 'rejected'
                  : 'not_submitted'
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [reset, setDemoKycStatus]);

  const onSubmit = async (values: KycValues) => {
    setServerError(null);
    const res = await fetch('/api/account/kyc', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(values),
    });

    const payload = (await res.json().catch(() => null)) as {
      data?: SavedKycProfile;
      message?: string;
    } | null;

    if (res.ok && payload?.data) {
      setSavedProfile(payload.data);
      setEditing(false);
      setDemoKycStatus('under_review');
      return;
    }

    setServerError(payload?.message ?? 'Unable to submit KYC details.');
  };

  const showForm = !savedProfile || editing;

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="mobile-nav-safe-bottom mx-auto w-full max-w-2xl flex-1 space-y-6 px-4 py-10">
        <Link
          href="/catalog"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-foreground-muted hover:text-brand-primary"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Catalog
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
            {savedProfile ? (
              <Badge
                variant={
                  savedProfile.status === 'APPROVED'
                    ? 'success'
                    : savedProfile.status === 'REJECTED'
                      ? 'danger'
                      : 'warning'
                }
              >
                {savedProfile.status === 'UNDER_REVIEW'
                  ? 'Being Reviewed'
                  : savedProfile.status === 'APPROVED'
                    ? 'Approved'
                    : savedProfile.status === 'REJECTED'
                      ? 'Rejected'
                      : 'Not Submitted'}
              </Badge>
            ) : (
              <Badge variant="default">Not Submitted</Badge>
            )}
          </CardHeader>

          <CardContent>
            {loading ? (
              <LoadingState label="Checking your KYC status…" />
            ) : showForm ? (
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
                <div className="flex gap-2">
                  <Button type="submit" disabled={isSubmitting}>
                    {isSubmitting ? 'Submitting…' : 'Submit for KYC Review'}
                  </Button>
                  {savedProfile ? (
                    <Button variant="outline" onClick={() => setEditing(false)}>
                      Cancel
                    </Button>
                  ) : null}
                </div>
              </form>
            ) : (
              <div className="space-y-4">
                <div className="flex items-start gap-3 rounded-lg border border-border bg-surface-muted p-4">
                  {savedProfile.status === 'APPROVED' ? (
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-status-success" />
                  ) : savedProfile.status === 'REJECTED' ? (
                    <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-status-danger" />
                  ) : (
                    <Clock className="mt-0.5 h-5 w-5 shrink-0 text-status-warning" />
                  )}
                  <div className="space-y-1 text-sm">
                    <p className="font-semibold text-foreground">
                      {savedProfile.status === 'UNDER_REVIEW'
                        ? 'Your KYC is being reviewed'
                        : savedProfile.status === 'APPROVED'
                          ? 'Your business KYC is verified'
                          : 'Your KYC requires attention'}
                    </p>
                    <p className="text-xs text-foreground-muted">
                      {savedProfile.reviewNotes ||
                        (savedProfile.status === 'UNDER_REVIEW'
                          ? 'Your submitted GST details are saved securely. An admin will review and approve your account.'
                          : 'Status synced from your PostgreSQL account record.')}
                    </p>
                  </div>
                </div>

                <dl className="grid gap-3 rounded-lg border border-border p-4 text-sm sm:grid-cols-2">
                  <div>
                    <dt className="text-xs text-foreground-subtle">Business Name</dt>
                    <dd className="font-medium text-foreground">{savedProfile.businessName}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-foreground-subtle">GSTIN</dt>
                    <dd className="font-mono text-xs font-semibold text-foreground">
                      {savedProfile.gstNumber}
                    </dd>
                  </div>
                  <div className="sm:col-span-2">
                    <dt className="text-xs text-foreground-subtle">Business Address</dt>
                    <dd className="text-foreground">{savedProfile.businessAddress}</dd>
                  </div>
                </dl>

                {savedProfile.status !== 'APPROVED' ? (
                  <Button variant="outline" size="sm" onClick={() => setEditing(true)}>
                    Update Submitted Details
                  </Button>
                ) : (
                  <Link
                    href="/account"
                    className="inline-flex h-10 items-center rounded-md bg-brand-primary px-4 text-sm font-medium text-white hover:bg-brand-primary-hover"
                  >
                    Go to Account Dashboard
                  </Link>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </main>
      <SiteFooter />
      <MobileBottomNav />
    </div>
  );
}
