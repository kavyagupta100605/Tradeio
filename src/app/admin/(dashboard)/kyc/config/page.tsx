import { redirect } from 'next/navigation';
import { AdminAccessDenied } from '@/components/common/admin-access-denied';
import { requireSuperAdmin } from '@/server/services/auth.service';
import AdminKycConfigClient from './kyc-config-client';

export const dynamic = 'force-dynamic';

export default async function AdminKycConfigPage() {
  const guard = await requireSuperAdmin();
  if (!guard.ok) {
    if (guard.error === 'PASSWORD_CHANGE_REQUIRED') redirect('/admin/change-password');
    if (guard.status === 401) redirect('/admin/login');
    return <AdminAccessDenied moduleName="KYC Configuration" />;
  }

  return <AdminKycConfigClient />;
}
