import { redirect } from 'next/navigation';
import { AdminAccessDenied } from '@/components/common/admin-access-denied';
import { requireSuperAdmin } from '@/server/services/auth.service';
import AdminTeamClient from './team-client';

export const dynamic = 'force-dynamic';

export default async function AdminTeamPage() {
  const guard = await requireSuperAdmin();
  if (!guard.ok) {
    if (guard.error === 'PASSWORD_CHANGE_REQUIRED') redirect('/admin/change-password');
    if (guard.status === 401) redirect('/admin/login');
    return <AdminAccessDenied moduleName="Team Management" />;
  }

  return <AdminTeamClient currentUserId={guard.user.id} />;
}
