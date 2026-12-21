import type { NextRequest } from 'next/server';
import { handleListProducts } from '@/server/controllers/product.controller';

export async function GET(request: NextRequest) {
  return handleListProducts(request.nextUrl.searchParams);
}
