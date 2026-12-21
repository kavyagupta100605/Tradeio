'use client';

import { useQuery } from '@tanstack/react-query';
import axios from 'axios';
import type { CatalogQueryParams, ProductListingResult } from '@/modules/products/types';

async function fetchProducts(params: CatalogQueryParams): Promise<ProductListingResult> {
  const response = await axios.get<ProductListingResult>('/api/products', { params });
  return response.data;
}

export function useProductsQuery(params: CatalogQueryParams = {}) {
  return useQuery({
    queryKey: ['products', params],
    queryFn: () => fetchProducts(params),
  });
}
