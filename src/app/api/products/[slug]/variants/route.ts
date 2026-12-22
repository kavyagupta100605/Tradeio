import type { NextRequest } from 'next/server';
import { handleGetProductVariants } from '@/server/controllers/product.controller';

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  return handleGetProductVariants(slug);
}
