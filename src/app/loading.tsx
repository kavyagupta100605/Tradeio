import { LoadingState } from '@/components/ui';

export default function RootLoading() {
  return (
    <main className="mx-auto flex min-h-[60vh] max-w-7xl items-center justify-center px-4">
      <LoadingState label="Loading MarketBridge…" />
    </main>
  );
}
