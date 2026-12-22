import { redirect } from 'next/navigation';
import { getSessionUserFromCookies } from '@/server/services/auth.service';

export const dynamic = 'force-dynamic';

/**
 * Server guard ensuring only authenticated users can access /account/kyc.
 */
export default async function KycLayout({ children }: { children: React.ReactNode }) {
  const user = await getSessionUserFromCookies();
  if (!user) {
    redirect('/login');
  }

  return children;
}
