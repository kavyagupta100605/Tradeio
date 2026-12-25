import { redirect } from 'next/navigation';
import { AdminAccessDenied } from '@/components/common/admin-access-denied';
import { requireAdminPermission } from '@/server/services/auth.service';
import AdminProductsClient from './products-client';

export const dynamic = 'force-dynamic';

export default async function AdminProductsPage() {
  const guard = await requireAdminPermission('PRODUCTS');
  if (!guard.ok) {
    if (guard.error === 'PASSWORD_CHANGE_REQUIRED') redirect('/admin/change-password');
    if (guard.status === 401) redirect('/admin/login');
    return <AdminAccessDenied moduleName="Products" />;
  }

  return <AdminProductsClient />;
}
