import Link from 'next/link';
import { Badge, Card, CardContent, CardHeader } from '@/components/ui';

export default function RegisterPage() {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <h1 className="text-lg font-semibold text-foreground">Business Registration</h1>
          <Badge variant="info">Phase 2</Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4 text-sm text-foreground-muted">
        <p>
          Full business onboarding and GST/KYC verification will connect in Phase 2 when backend
          authentication is available.
        </p>
        <Link href="/login" className="inline-block font-medium text-brand-primary hover:underline">
          Back to Demo Sign In
        </Link>
      </CardContent>
    </Card>
  );
}
