import Link from 'next/link';
import { DatabaseZap } from 'lucide-react';
import { EmptyState } from '@/components/ui';

export function InventoryUnconfiguredState() {
  return (
    <EmptyState
      icon={<DatabaseZap className="h-6 w-6 text-brand-primary" />}
      title="No backend inventory connected yet"
      description="MarketBridge is strictly inventory-driven and does not display fake products or invented stock. Connect a backend API URL via NEXT_PUBLIC_API_BASE_URL / API_SERVER_URL in .env.local to load live sellable inventory."
      action={
        <Link
          href="/about"
          className="inline-flex h-10 items-center justify-center rounded-md border border-border-strong bg-surface px-4 text-sm font-medium text-foreground hover:bg-surface-muted"
        >
          Learn how MarketBridge works
        </Link>
      }
    />
  );
}
