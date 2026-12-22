'use client';

import Link from 'next/link';
import { MobileBottomNav, SiteFooter, SiteHeader } from '@/components/layout';
import { Badge, Button, Card, CardContent, CardHeader } from '@/components/ui';
import { useAuthStore } from '@/store';
import type { KycStatus } from '@/types';

const KYC_OPTIONS: Array<{ status: KycStatus; label: string }> = [
  { status: 'not_submitted', label: 'Not Submitted' },
  { status: 'under_review', label: 'Under Review' },
  { status: 'approved', label: 'Approved' },
  { status: 'rejected', label: 'Rejected' },
];

export default function AccountPage() {
  const { isAuthenticated, displayName, businessName, kycStatus, signInDemo, signOutDemo, setDemoKycStatus } =
    useAuthStore();

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="mobile-nav-safe-bottom mx-auto w-full max-w-4xl flex-1 space-y-6 px-4 py-10">
        <div className="flex items-center justify-between gap-4">
          <h1 className="text-2xl font-bold text-foreground">Retailer Account</h1>
          <Badge variant={isAuthenticated ? 'success' : 'default'}>
            {isAuthenticated ? 'Demo Signed In' : 'Guest Mode'}
          </Badge>
        </div>

        <Card>
          <CardHeader>
            <h2 className="text-base font-semibold text-foreground">Session &amp; Pricing Access</h2>
          </CardHeader>
          <CardContent className="space-y-4">
            {isAuthenticated ? (
              <>
                <div className="text-sm text-foreground-muted">
                  <p>
                    <strong className="text-foreground">Name:</strong> {displayName}
                  </p>
                  <p>
                    <strong className="text-foreground">Business:</strong> {businessName}
                  </p>
                </div>
                <Button variant="outline" onClick={signOutDemo}>
                  Sign Out Demo
                </Button>
              </>
            ) : (
              <div className="space-y-3">
                <p className="text-sm text-foreground-muted">
                  You are browsing as a guest. All restricted wholesale prices remain locked until
                  an authorized retailer session is active.
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button onClick={signInDemo}>Continue as Demo Retailer</Button>
                  <Link
                    href="/login"
                    className="inline-flex h-10 items-center rounded-md border border-border-strong bg-surface px-4 text-sm font-medium text-foreground hover:bg-surface-muted"
                  >
                    Open Login Page
                  </Link>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <h2 className="text-base font-semibold text-foreground">Demo KYC Status Preview</h2>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-foreground-muted">
              Current status: <strong className="text-foreground">{kycStatus}</strong>
            </p>
            <div className="flex flex-wrap gap-2">
              {KYC_OPTIONS.map((option) => (
                <Button
                  key={option.status}
                  size="sm"
                  variant={kycStatus === option.status ? 'primary' : 'outline'}
                  onClick={() => setDemoKycStatus(option.status)}
                >
                  {option.label}
                </Button>
              ))}
            </div>
            <div className="border-t border-border pt-3">
              <Link
                href="/account/kyc"
                className="text-sm font-medium text-brand-primary hover:underline"
              >
                Open Phase 2 GST &amp; KYC Submission Form →
              </Link>
            </div>
          </CardContent>
        </Card>
      </main>
      <SiteFooter />
      <MobileBottomNav />
    </div>
  );
}
