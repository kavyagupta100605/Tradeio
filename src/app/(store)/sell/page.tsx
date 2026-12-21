import { Card, CardContent } from '@/components/ui';
import { SITE_CONFIG } from '@/lib/config/site';

export default function SellPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-10">
      <h1 className="text-2xl font-bold text-foreground">Sell to {SITE_CONFIG.name}</h1>
      <p className="text-sm text-foreground-muted">
        Supply electronics inventory—smartphones, tablets, laptops, and accessories. The interactive
        trade-in submission form will be implemented in the Sell module milestone.
      </p>
      <div className="grid gap-4 sm:grid-cols-3">
        {['Transparent Valuation', 'Fast Verification', 'Scheduled Pickup'].map((title) => (
          <Card key={title}>
            <CardContent className="text-sm font-semibold text-foreground">{title}</CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
