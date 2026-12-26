export interface PaginationParams {
  page: number;
  pageSize: number;
  skip: number;
  take: number;
}

export interface PaginationMeta {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

/**
 * Parses ?page=&pageSize= safely with bounded defaults so admin list endpoints
 * never return unbounded rows.
 */
export function parsePaginationParams(
  searchParams: URLSearchParams,
  defaultPageSize = 25,
  maxPageSize = 100
): PaginationParams {
  const rawPage = Number(searchParams.get('page') ?? '1');
  const rawSize = Number(searchParams.get('pageSize') ?? String(defaultPageSize));
  const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1;
  const pageSize =
    Number.isFinite(rawSize) && rawSize >= 1
      ? Math.min(maxPageSize, Math.floor(rawSize))
      : defaultPageSize;

  return {
    page,
    pageSize,
    skip: (page - 1) * pageSize,
    take: pageSize,
  };
}

export function buildPaginationMeta(
  total: number,
  page: number,
  pageSize: number
): PaginationMeta {
  return {
    page,
    pageSize,
    total,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}
