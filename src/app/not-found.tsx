import Link from 'next/link';
import { EmptyState } from '@/components/ui';

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-[70vh] max-w-3xl items-center justify-center px-4 py-12">
      <EmptyState
        title="Page not found (404)"
        description="The page, product, or policy you are looking for does not exist or has no active inventory."
        action={
          <Link
            href="/"
            className="inline-flex h-10 items-center justify-center rounded-md bg-brand-primary px-5 text-sm font-medium text-white hover:bg-brand-primary-hover"
          >
            Back to Home
          </Link>
        }
      />
    </main>
  );
}
