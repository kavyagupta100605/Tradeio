import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ShieldAlert } from 'lucide-react';
import { BrandLogo } from '@/components/common/brand-logo';
import { Card, CardContent } from '@/components/ui';
import { requireAdminSession } from '@/server/services/auth.service';
import AdminChangePasswordClient from './change-password-client';

export const dynamic = 'force-dynamic';

export default async function AdminChangePasswordPage() {
  const user = await requireAdminSession();
  if (!user) {
    redirect('/admin/login');
  }

  // Workers are not allowed to change or reset their own password.
  if (user.role !== 'SUPER_ADMIN') {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center bg-brand-charcoal-deep px-4 py-12">
        <div className="mb-6">
          <BrandLogo inverted />
        </div>
        <Card className="w-full max-w-md">
          <CardContent className="flex flex-col items-center gap-3 py-8 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-amber-100 text-amber-600">
              <ShieldAlert className="h-6 w-6" />
            </span>
            <h1 className="text-lg font-bold text-foreground">Managed by Super Admin</h1>
            <p className="text-sm text-foreground-muted">
              Worker accounts cannot change or reset their own password. Please contact your Super
              Admin if you need updated login credentials.
            </p>
            <Link
              href="/admin"
              className="mt-2 inline-flex h-9 items-center rounded-md bg-brand-primary px-4 text-sm font-medium text-white hover:bg-brand-primary-hover"
            >
              Back to Admin Panel
            </Link>
          </CardContent>
        </Card>
      </main>
    );
  }

  return <AdminChangePasswordClient />;
}
