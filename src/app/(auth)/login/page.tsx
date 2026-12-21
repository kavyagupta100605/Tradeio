'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Badge, Button, Card, CardContent, CardHeader } from '@/components/ui';
import { useAuthStore } from '@/store';

export default function LoginPage() {
  const router = useRouter();
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const signInDemo = useAuthStore((state) => state.signInDemo);
  const signOutDemo = useAuthStore((state) => state.signOutDemo);

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <h1 className="text-lg font-semibold text-foreground">Retailer Sign In</h1>
          <Badge variant="primary">Phase 1 Demo</Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm text-foreground-muted">
          Production authentication is scheduled for Phase 2. Use the demo toggle below to preview
          signed-in retailer state without submitting real credentials.
        </p>

        {isAuthenticated ? (
          <div className="space-y-3">
            <p className="text-sm font-medium text-status-success">
              Signed in as Demo Retailer.
            </p>
            <div className="flex gap-2">
              <Button variant="outline" fullWidth onClick={signOutDemo}>
                Sign Out Demo
              </Button>
              <Button fullWidth onClick={() => router.push('/account')}>
                Go to Account
              </Button>
            </div>
          </div>
        ) : (
          <Button
            fullWidth
            onClick={() => {
              signInDemo();
              router.push('/account');
            }}
          >
            Continue as Demo Retailer
          </Button>
        )}

        <div className="flex items-center justify-between pt-2 text-xs text-foreground-muted">
          <Link href="/register" className="hover:text-brand-primary">
            Register business
          </Link>
          <Link href="/forgot-password" className="hover:text-brand-primary">
            Forgot password?
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}
