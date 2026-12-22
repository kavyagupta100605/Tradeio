import type { NextRequest } from 'next/server';
import { handleGetProductBySlug } from '@/server/controllers/product.controller';

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  return handleGetProductBySlug(slug);
}
