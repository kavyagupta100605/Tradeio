import { notFound } from 'next/navigation';
import { createServerRepositories } from '@/server/repositories';
import { ProductService } from '@/server/services/product.service';

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const repos = createServerRepositories();
  const service = new ProductService(repos.products, repos.isConfigured);
  const { product } = await service.getProductDetail(slug, false);

  if (!product) {
    notFound();
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <h1 className="text-2xl font-bold text-foreground">{product.title}</h1>
    </div>
  );
}
