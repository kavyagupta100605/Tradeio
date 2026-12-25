import { redirect } from 'next/navigation';
import { AdminAccessDenied } from '@/components/common/admin-access-denied';
import { Badge, Card, CardContent } from '@/components/ui';
import { getPrisma } from '@/server/infrastructure/prisma';
import { isAdminRole, requireAdminPermission } from '@/server/services/auth.service';

export const dynamic = 'force-dynamic';

export default async function AdminCustomersPage() {
  const guard = await requireAdminPermission('CUSTOMERS');
  if (!guard.ok) {
    if (guard.error === 'PASSWORD_CHANGE_REQUIRED') redirect('/admin/change-password');
    if (guard.status === 401) redirect('/admin/login');
    return <AdminAccessDenied moduleName="Customers" />;
  }

  const prisma = getPrisma();
  const users = await prisma.user.findMany({
    where: { role: 'RETAILER' },
    select: {
      id: true,
      displayName: true,
      businessName: true,
      email: true,
      role: true,
      createdAt: true,
      kycProfile: { select: { status: true, gstNumber: true } },
      _count: { select: { wishlistItems: true } },
    },
    orderBy: { createdAt: 'desc' },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Customers ({users.length})</h1>
        <p className="text-sm text-foreground-muted">
          Registered retailers synced from Neon PostgreSQL.
        </p>
      </div>

      <Card className="overflow-hidden">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border bg-surface-muted text-xs uppercase text-foreground-subtle">
                <tr>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Business</th>
                  <th className="px-4 py-3">Email</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">KYC Status</th>
                  <th className="px-4 py-3">Wishlist</th>
                </tr>
              </thead>
              <tbody>
                {users.map((user) => {
                  const status = user.kycProfile?.status ?? 'NOT_SUBMITTED';
                  return (
                    <tr key={user.id} className="border-b border-border last:border-b-0">
                      <td className="px-4 py-3 font-medium text-foreground">{user.displayName}</td>
                      <td className="px-4 py-3 text-foreground-muted">{user.businessName}</td>
                      <td className="px-4 py-3 text-foreground-muted">{user.email}</td>
                      <td className="px-4 py-3">
                        <Badge variant={isAdminRole(user.role) ? 'primary' : 'default'}>
                          {user.role}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <Badge
                          variant={
                            status === 'APPROVED'
                              ? 'success'
                              : status === 'UNDER_REVIEW'
                                ? 'warning'
                                : status === 'REJECTED'
                                  ? 'danger'
                                  : 'default'
                          }
                        >
                          {status === 'UNDER_REVIEW' ? 'Being Reviewed' : status}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-foreground-muted">
                        {user._count.wishlistItems}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
