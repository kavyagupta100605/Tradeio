import { createServerApiClient } from '@/lib/api/client';
import { isServerApiConfigured } from '@/lib/env';
import type {
  BrandRepository,
  CategoryRepository,
  InventoryRepository,
  ProductRepository,
} from './interfaces';
import {
  ApiBrandRepository,
  ApiCategoryRepository,
  ApiInventoryRepository,
  ApiProductRepository,
} from './api.repository';
import {
  UnconfiguredDevBrandRepository,
  UnconfiguredDevCategoryRepository,
  UnconfiguredDevInventoryRepository,
  UnconfiguredDevProductRepository,
} from './unconfigured-dev.repository';

export interface ServerRepositories {
  isConfigured: boolean;
  products: ProductRepository;
  inventory: InventoryRepository;
  categories: CategoryRepository;
  brands: BrandRepository;
}

/**
 * Selects real API repositories when a backend URL is configured,
 * or explicitly named unconfigured development-only adapters returning empty inventory.
 */
export function createServerRepositories(): ServerRepositories {
  if (!isServerApiConfigured()) {
    return {
      isConfigured: false,
      products: new UnconfiguredDevProductRepository(),
      inventory: new UnconfiguredDevInventoryRepository(),
      categories: new UnconfiguredDevCategoryRepository(),
      brands: new UnconfiguredDevBrandRepository(),
    };
  }

  const http = createServerApiClient();
  return {
    isConfigured: true,
    products: new ApiProductRepository(http),
    inventory: new ApiInventoryRepository(http),
    categories: new ApiCategoryRepository(http),
    brands: new ApiBrandRepository(http),
  };
}

export * from './interfaces';
export * from './api.repository';
export * from './unconfigured-dev.repository';
