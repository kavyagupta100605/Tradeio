import { redirect } from 'next/navigation';
import { MobileBottomNav, SiteFooter, SiteHeader } from '@/components/layout';
import { getSessionUserFromCookies } from '@/server/services/auth.service';
import { AccountDashboard } from './account-dashboard';

export const dynamic = 'force-dynamic';

/**
 * Server-protected My Account hub:
 * - Guest (not logged in) -> redirects to /login
 * - Any logged-in user -> renders the 10-module My Account hub
 *   (with a clear banner to complete/view KYC when not yet APPROVED)
 */
export default async function AccountPage() {
  const user = await getSessionUserFromCookies();

  if (!user) {
    redirect('/login');
  }

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="mobile-nav-safe-bottom mx-auto w-full max-w-6xl flex-1 px-4 py-10">
        <AccountDashboard user={user} />
      </main>
      <SiteFooter />
      <MobileBottomNav />
    </div>
  );
}
