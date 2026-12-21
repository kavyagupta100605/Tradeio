import { Card, CardContent } from '@/components/ui';
import { SITE_CONFIG } from '@/lib/config/site';

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-10">
      <h1 className="text-2xl font-bold text-foreground">About {SITE_CONFIG.name}</h1>
      <Card>
        <CardContent className="space-y-3 text-sm leading-relaxed text-foreground-muted">
          <p>
            {SITE_CONFIG.name} is an independent B2B wholesale electronics marketplace foundation
            designed for verified retail buyers across Smartphones, Tablets, Laptops, and
            Accessories.
          </p>
          <p>
            Unlike static product showcases, {SITE_CONFIG.name} is built around an
            inventory-driven architecture where every product, SKU variant, availability status, and
            authorized wholesale price originates from backend API data.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
