import { NextResponse } from 'next/server';
import { isAppError, toAppError } from '@/lib/errors/app-error';
import { createServerRepositories } from '@/server/repositories';
import { ProductService } from '@/server/services/product.service';
import { catalogQuerySchema } from '@/server/validators/catalog.validator';

/**
 * Controller for MarketBridge product listing queries.
 * Handles input validation, calls the Service layer, and formats HTTP responses.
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
    const service = new ProductService(repos.products, repos.isConfigured);
    // Until real session auth is wired in Phase 2, always treat callers as guests
    // so restricted wholesale pricing is never leaked.
    const isAuthorizedRetailer = false;

    const result = await service.getAvailableListings(parsed.data, isAuthorizedRetailer);

    return NextResponse.json(result, { status: 200 });
  } catch (error) {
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
}
