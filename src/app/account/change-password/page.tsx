import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ArrowLeft, ShieldAlert } from 'lucide-react';
import { MobileBottomNav, SiteFooter, SiteHeader } from '@/components/layout';
import { Card, CardContent } from '@/components/ui';
import { getSessionUserFromCookies } from '@/server/services/auth.service';
import AccountChangePasswordClient from './change-password-client';

export const dynamic = 'force-dynamic';

export default async function AccountChangePasswordPage() {
  const user = await getSessionUserFromCookies();
  if (!user) {
    redirect('/login');
  }

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="mobile-nav-safe-bottom mx-auto w-full max-w-xl flex-1 space-y-6 px-4 py-10">
        <Link
          href="/account"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-foreground-muted hover:text-brand-primary"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Dashboard
        </Link>

        {user.role === 'ADMIN' ? (
          <Card>
            <CardContent className="flex flex-col items-center gap-3 py-8 text-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-amber-100 text-amber-600">
                <ShieldAlert className="h-6 w-6" />
              </span>
              <h1 className="text-lg font-bold text-foreground">Managed by Super Admin</h1>
              <p className="text-sm text-foreground-muted">
                Admin worker accounts cannot change or reset their own password. Please contact your
                Super Admin if you need updated credentials.
              </p>
            </CardContent>
          </Card>
        ) : (
          <AccountChangePasswordClient />
        )}
      </main>
      <SiteFooter />
      <MobileBottomNav />
    </div>
  );
}
