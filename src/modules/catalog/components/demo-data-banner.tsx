import { AlertTriangle } from 'lucide-react';

export function DemoDataBanner() {
  return (
    <div
      role="status"
      className="flex items-start gap-2.5 rounded-lg border border-status-warning/40 bg-status-warning-soft px-4 py-3 text-sm text-status-warning"
    >
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <p className="font-medium">
        DEMO DATA — Products and prices are provided for development preview only. Not actual
        MarketBridge inventory.
      </p>
    </div>
  );
}
