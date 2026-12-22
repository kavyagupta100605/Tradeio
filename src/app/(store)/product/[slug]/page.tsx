import { notFound } from 'next/navigation';
import { ProductDetailView } from '@/modules/catalog';
import { createServerRepositories } from '@/server/repositories';
import { ProductService } from '@/server/services/product.service';

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const repos = createServerRepositories();
  const service = new ProductService(repos.products, repos.providerMode);
  const { product } = await service.getProductDetail(slug, false);

  if (!product) {
    notFound();
  }

  return <ProductDetailView product={product} />;
}
