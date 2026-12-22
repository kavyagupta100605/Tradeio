import { handleListBrands } from '@/server/controllers/product.controller';

export async function GET() {
  return handleListBrands();
}
