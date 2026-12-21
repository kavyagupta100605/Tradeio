'use client';

import { Button, ErrorState } from '@/components/ui';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="mx-auto flex min-h-[70vh] max-w-3xl items-center justify-center px-4 py-12">
      <ErrorState
        title="Something went wrong"
        description={error.message || 'An unexpected error occurred while loading this page.'}
        action={<Button onClick={reset}>Try again</Button>}
      />
    </main>
  );
}
