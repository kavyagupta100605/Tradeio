import { Card, CardContent } from '@/components/ui';
import { SITE_CONFIG } from '@/lib/config/site';

export default function SupportPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-10">
      <h1 className="text-2xl font-bold text-foreground">Help &amp; Support</h1>
      <Card>
        <CardContent className="space-y-2 text-sm text-foreground-muted">
          <p>
            <strong className="text-foreground">Hours:</strong> {SITE_CONFIG.supportHours}
          </p>
          <p>
            <strong className="text-foreground">Email:</strong> {SITE_CONFIG.supportEmail}
          </p>
          <p>
            <strong className="text-foreground">Phone:</strong> {SITE_CONFIG.supportPhone}
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
