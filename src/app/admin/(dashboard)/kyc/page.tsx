import { redirect } from 'next/navigation';
import { AdminAccessDenied } from '@/components/common/admin-access-denied';
import { requireAdminPermission } from '@/server/services/auth.service';
import AdminKycClient from './kyc-client';

export const dynamic = 'force-dynamic';

export default async function AdminKycPage() {
  const guard = await requireAdminPermission('KYC');
  if (!guard.ok) {
    if (guard.error === 'PASSWORD_CHANGE_REQUIRED') redirect('/admin/change-password');
    if (guard.status === 401) redirect('/admin/login');
    return <AdminAccessDenied moduleName="KYC Review" />;
  }

  return <AdminKycClient />;
}
