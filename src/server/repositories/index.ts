import { createServerApiClient } from '@/lib/api/client';
import { resolveDataProviderMode } from '@/lib/env';
import { MarketBridgeDemoInventoryRepository } from '@/modules/demo-inventory/repositories/demo-inventory.repository';
import type { DataProviderMode } from '@/types';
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
  providerMode: DataProviderMode;
  isConfigured: boolean;
  products: ProductRepository;
  demoInventory?: MarketBridgeDemoInventoryRepository;
  inventory: InventoryRepository;
  categories: CategoryRepository;
  brands: BrandRepository;
}

/**
 * Selects repository implementations strictly based on MARKETBRIDGE_DATA_PROVIDER:
 * - demo: MarketBridge 15-phone demo inventory repository (forbidden in production)
 * - unconfigured: empty inventory adapters (default)
 * - backend: real HTTP API repositories (never falls back silently to demo)
 */
export function createServerRepositories(): ServerRepositories {
  const providerMode = resolveDataProviderMode();

  if (providerMode === 'demo') {
    const demoInventory = new MarketBridgeDemoInventoryRepository();
    return {
      providerMode: 'demo',
      isConfigured: false,
      products: demoInventory,
      demoInventory,
      inventory: new UnconfiguredDevInventoryRepository(),
      categories: demoInventory,
      brands: demoInventory,
    };
  }

  if (providerMode === 'unconfigured') {
    return {
      providerMode: 'unconfigured',
      isConfigured: false,
      products: new UnconfiguredDevProductRepository(),
      inventory: new UnconfiguredDevInventoryRepository(),
      categories: new UnconfiguredDevCategoryRepository(),
      brands: new UnconfiguredDevBrandRepository(),
    };
  }

  const http = createServerApiClient();
  return {
    providerMode: 'backend',
    isConfigured: true,
    products: new ApiProductRepository(http),
    inventory: new ApiInventoryRepository(http),
    categories: new ApiCategoryRepository(http),
    brands: new ApiBrandRepository(http),
  };
}

export * from './interfaces';
export * from './api.repository';
export * from './demo-product.repository';
export * from './unconfigured-dev.repository';
