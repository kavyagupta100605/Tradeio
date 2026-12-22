import type { NextRequest } from 'next/server';
import { handleSearchProducts } from '@/server/controllers/product.controller';

export async function GET(request: NextRequest) {
  return handleSearchProducts(request.nextUrl.searchParams);
}
