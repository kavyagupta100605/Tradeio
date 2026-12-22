import { Suspense } from 'react';
import { LoadingState } from '@/components/ui';
import { CatalogBrowser } from '@/modules/catalog';

export default function CatalogPage() {
  return (
    <Suspense fallback={<LoadingState label="Loading catalog..." />}>
      <CatalogBrowser />
    </Suspense>
  );
}
