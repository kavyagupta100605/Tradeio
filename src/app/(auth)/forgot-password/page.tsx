import Link from 'next/link';
import { Badge, Card, CardContent, CardHeader } from '@/components/ui';

export default function ForgotPasswordPage() {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <h1 className="text-lg font-semibold text-foreground">Forgot Password</h1>
          <Badge variant="info">Phase 2</Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4 text-sm text-foreground-muted">
        <p>
          Password reset and verification flows will be enabled once the backend authentication
          service is connected.
        </p>
        <Link href="/login" className="inline-block font-medium text-brand-primary hover:underline">
          Back to Sign In
        </Link>
      </CardContent>
    </Card>
  );
}
