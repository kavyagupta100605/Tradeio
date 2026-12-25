import Link from 'next/link';
import { ShieldAlert } from 'lucide-react';
import { Card, CardContent } from '@/components/ui';

export function AdminAccessDenied({ moduleName }: { moduleName: string }) {
  return (
    <Card className="mx-auto mt-10 max-w-lg">
      <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-status-danger-soft text-status-danger">
          <ShieldAlert className="h-6 w-6" />
        </span>
        <h1 className="text-xl font-bold text-foreground">Access Denied</h1>
        <p className="max-w-sm text-sm text-foreground-muted">
          Your account does not have permission to access the{' '}
          <span className="font-semibold text-foreground">{moduleName}</span> module. Contact a
          Super Admin to request access.
        </p>
        <Link
          href="/admin"
          className="mt-2 inline-flex h-9 items-center rounded-md bg-brand-primary px-4 text-sm font-medium text-white hover:bg-brand-primary-hover"
        >
          Back to Admin Home
        </Link>
      </CardContent>
    </Card>
  );
}
