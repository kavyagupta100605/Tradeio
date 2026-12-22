import { Card, CardContent } from '@/components/ui';
import { SITE_CONFIG } from '@/lib/config/site';
import { SellInquiryForm } from '@/modules/sell/components/sell-inquiry-form';

export default function SellPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-10">
      <div className="space-y-2">
        <h1 className="text-2xl font-bold text-foreground">Sell to {SITE_CONFIG.name}</h1>
        <p className="text-sm text-foreground-muted">
          Supply electronics inventory—smartphones, tablets, laptops, and accessories. Submit a
          simulated trade-in inquiry below (Phase 1 preview only; nothing leaves your browser).
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {[
          { title: 'Transparent Valuation', text: 'Market-aligned quotes for bulk device lots.' },
          { title: 'Fast Verification', text: 'Simple inspection and approval workflow.' },
          { title: 'Scheduled Pickup', text: 'Coordinated pickup once quotes are accepted.' },
        ].map((item) => (
          <Card key={item.title}>
            <CardContent className="space-y-1">
              <h2 className="text-sm font-semibold text-foreground">{item.title}</h2>
              <p className="text-xs text-foreground-muted">{item.text}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <SellInquiryForm />
    </div>
  );
}
