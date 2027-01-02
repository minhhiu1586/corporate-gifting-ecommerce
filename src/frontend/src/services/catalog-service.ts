import { apiGetWithMeta, apiRequest } from "@/lib/api-client";
import type {
  CategoryResponse,
  PaginationMeta,
  ProductDetailResponse,
  ProductListResponse,
  ProductPageResult,
  ProductQueryParams,
} from "@/types/catalog";

function buildProductsQueryString(params: ProductQueryParams): string {
  const searchParams = new URLSearchParams();

  if (params.q && params.q.trim().length > 0) {
    searchParams.set("q", params.q.trim());
  }

  if (params.category && params.category.trim().length > 0) {
    searchParams.set("category", params.category.trim());
  }

  if (params.dipLe && params.dipLe.trim().length > 0) {
    searchParams.set("dipLe", params.dipLe.trim());
  }

  if (
    typeof params.minPrice === "number" &&
    Number.isFinite(params.minPrice) &&
    params.minPrice >= 0
  ) {
    searchParams.set("minPrice", String(Math.floor(params.minPrice)));
  }

  if (
    typeof params.maxPrice === "number" &&
    Number.isFinite(params.maxPrice) &&
    params.maxPrice > 0
  ) {
    searchParams.set("maxPrice", String(Math.floor(params.maxPrice)));
  }

  if (params.customizable === true) {
    searchParams.set("customizable", "true");
  }

  if (params.onSale === true) {
    searchParams.set("onSale", "true");
  }

  if (params.sort) {
    searchParams.set("sort", params.sort);
  }

  if (
    typeof params.page === "number" &&
    Number.isFinite(params.page) &&
    params.page >= 1
  ) {
    searchParams.set("page", String(Math.floor(params.page)));
  }

  if (
    typeof params.limit === "number" &&
    Number.isFinite(params.limit) &&
    params.limit >= 1
  ) {
    searchParams.set("limit", String(Math.floor(params.limit)));
  }

  const query = searchParams.toString();
  return query ? `?${query}` : "";
}

function extractProductItems(data: unknown): ProductListResponse["items"] {
  if (Array.isArray(data)) {
    return data as ProductListResponse["items"];
  }
  if (typeof data === "object" && data !== null) {
    const record = data as Record<string, unknown>;
    if (Array.isArray(record.items)) {
      return record.items as ProductListResponse["items"];
    }
    if (
      typeof record.data === "object" &&
      record.data !== null &&
      Array.isArray((record.data as Record<string, unknown>).items)
    ) {
      return (record.data as Record<string, unknown>)
        .items as ProductListResponse["items"];
    }
  }
  return [];
}

function normalizePaginationMeta(
  rawMeta: Partial<PaginationMeta> | null,
  fallbackPage: number,
  fallbackLimit: number,
  itemCount: number
): PaginationMeta {
  const page =
    typeof rawMeta?.page === "number" && rawMeta.page >= 1
      ? rawMeta.page
      : fallbackPage;
  const limit =
    typeof rawMeta?.limit === "number" && rawMeta.limit >= 1
      ? rawMeta.limit
      : fallbackLimit;
  const total =
    typeof rawMeta?.total === "number" && rawMeta.total >= 0
      ? rawMeta.total
      : itemCount;
  const computedTotalPages = Math.max(1, Math.ceil(total / limit));
  const totalPages =
    typeof rawMeta?.totalPages === "number" && rawMeta.totalPages >= 1
      ? rawMeta.totalPages
      : computedTotalPages;

  return {
    page,
    limit,
    total,
    totalPages,
  };
}

export const catalogService = {
  async discover(path: string): Promise<ProductListResponse> {
    return (await apiRequest<ProductListResponse>(path)).data;
  },
  async getCategories(dipLe?: string): Promise<CategoryResponse[]> {
    const query =
      dipLe && dipLe.trim().length > 0
        ? `?dipLe=${encodeURIComponent(dipLe.trim())}`
        : "";

    const response = await apiRequest<CategoryResponse[]>(
      `/categories${query}`,
      {
        method: "GET",
        includeAuth: false,
      }
    );

    const list = Array.isArray(response.data) ? response.data : [];
    return list.sort((a, b) => {
      const orderA = a.thuTuHienThi ?? Number.MAX_SAFE_INTEGER;
      const orderB = b.thuTuHienThi ?? Number.MAX_SAFE_INTEGER;
      return orderA - orderB;
    });
  },

  async getProducts(
    params: ProductQueryParams = {}
  ): Promise<ProductPageResult> {
    const page = params.page && params.page >= 1 ? params.page : 1;
    const limit = params.limit && params.limit >= 1 ? params.limit : 12;
    async function loadPage(index: number, size: number) {
      const query = buildProductsQueryString({ ...params, page: index, limit: size });
      const result = await apiGetWithMeta<ProductListResponse, Partial<PaginationMeta>>(
        "/products" + query, { includeAuth: false }
      );
      const items = extractProductItems(result.data);
      return { items, meta: normalizePaginationMeta(result.meta, index, size, items.length) };
    }

    return loadPage(page, limit);
  },

  async getProductBySlug(slug: string): Promise<ProductDetailResponse> {
    const encodedSlug = encodeURIComponent(slug.trim());
    const response = await apiRequest<ProductDetailResponse>(
      `/products/${encodedSlug}`,
      {
        method: "GET",
        includeAuth: false,
      }
    );
    return response.data;
  },
};