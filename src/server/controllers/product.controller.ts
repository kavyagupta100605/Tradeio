import { NextResponse } from 'next/server';
import { isAppError, toAppError } from '@/lib/errors/app-error';
import { createServerRepositories } from '@/server/repositories';
import { getSessionUserFromCookies } from '@/server/services/auth.service';
import { ProductService } from '@/server/services/product.service';
import { catalogQuerySchema } from '@/server/validators/catalog.validator';

function toErrorResponse(error: unknown) {
  const appError = isAppError(error) ? error : toAppError(error);
  return NextResponse.json(
    {
      code: appError.code,
      message: appError.message,
      statusCode: appError.statusCode,
      details: appError.details,
    },
    { status: appError.statusCode || 500 }
  );
}

/**
 * GET /api/products
 */
export async function handleListProducts(searchParams: URLSearchParams) {
  try {
    const rawParams = Object.fromEntries(searchParams.entries());
    const parsed = catalogQuerySchema.safeParse(rawParams);

    if (!parsed.success) {
      return NextResponse.json(
        {
          code: 'VALIDATION_ERROR',
          message: 'Invalid catalog query parameters.',
          statusCode: 400,
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const repos = createServerRepositories();
    const service = new ProductService(repos.products, repos.providerMode);
    const sessionUser =
      repos.providerMode === 'backend' ? await getSessionUserFromCookies() : null;
    const isAuthorizedRetailer = sessionUser?.kycStatus === 'APPROVED';
    const result = await service.getAvailableListings(parsed.data, isAuthorizedRetailer);

    const facets =
      repos.providerMode === 'demo' && repos.demoInventory
        ? repos.demoInventory.getFacets()
        : undefined;

    return NextResponse.json(
      {
        ...result,
        availableBrands: facets?.brands,
        facets,
      },
      { status: 200 }
    );
  } catch (error) {
    return toErrorResponse(error);
  }
}

/**
 * GET /api/products/[slug]
 */
export async function handleGetProductBySlug(slug: string) {
  try {
    const repos = createServerRepositories();
    const service = new ProductService(repos.products, repos.providerMode);
    const sessionUser =
      repos.providerMode === 'backend' ? await getSessionUserFromCookies() : null;
    const isAuthorizedRetailer = sessionUser?.kycStatus === 'APPROVED';
    const result = await service.getProductDetail(slug, isAuthorizedRetailer);

    if (!result.product) {
      return NextResponse.json(
        { code: 'NOT_FOUND', message: 'Product not found.', statusCode: 404 },
        { status: 404 }
      );
    }

    return NextResponse.json(
      {
        data: result.product,
        sourceStatus: result.sourceStatus,
        dataProvider: result.dataProvider,
        timestamp: new Date().toISOString(),
      },
      { status: 200 }
    );
  } catch (error) {
    return toErrorResponse(error);
  }
}

/**
 * GET /api/products/[slug]/variants
 */
export async function handleGetProductVariants(slug: string) {
  try {
    const repos = createServerRepositories();
    const service = new ProductService(repos.products, repos.providerMode);
    const sessionUser =
      repos.providerMode === 'backend' ? await getSessionUserFromCookies() : null;
    const isAuthorizedRetailer = sessionUser?.kycStatus === 'APPROVED';
    const result = await service.getProductDetail(slug, isAuthorizedRetailer);

    if (!result.product) {
      return NextResponse.json(
        { code: 'NOT_FOUND', message: 'Product not found.', statusCode: 404 },
        { status: 404 }
      );
    }

    return NextResponse.json(
      {
        data: result.product.variants,
        productSlug: result.product.slug,
        sourceStatus: result.sourceStatus,
        dataProvider: result.dataProvider,
        timestamp: new Date().toISOString(),
      },
      { status: 200 }
    );
  } catch (error) {
    return toErrorResponse(error);
  }
}

/**
 * GET /api/products/brands
 */
export async function handleListBrands() {
  try {
    const repos = createServerRepositories();
    const brands = await repos.brands.listBrands();
    return NextResponse.json(
      {
        data: brands,
        dataProvider: repos.providerMode,
        timestamp: new Date().toISOString(),
      },
      { status: 200 }
    );
  } catch (error) {
    return toErrorResponse(error);
  }
}

/**
 * GET /api/products/categories
 */
export async function handleListCategories() {
  try {
    const repos = createServerRepositories();
    const categories = await repos.categories.listCategories();
    return NextResponse.json(
      {
        data: categories,
        dataProvider: repos.providerMode,
        timestamp: new Date().toISOString(),
      },
      { status: 200 }
    );
  } catch (error) {
    return toErrorResponse(error);
  }
}

/**
 * GET /api/products/search?q=
 */
export async function handleSearchProducts(searchParams: URLSearchParams) {
  const q = searchParams.get('q')?.trim() ?? '';
  if (!q) {
    return NextResponse.json(
      {
        code: 'VALIDATION_ERROR',
        message: 'Query parameter "q" is required for search.',
        statusCode: 400,
      },
      { status: 400 }
    );
  }
  return handleListProducts(searchParams);
}
