import { handleListCategories } from '@/server/controllers/product.controller';

export async function GET() {
  return handleListCategories();
}
