import {
  apiGetWithMeta,
  apiRequest,
  getAccessToken,
} from "@/lib/api-client";
import {
  RECIPIENT_GROUP_LABELS,
  type CategoryResponse,
  type GiftRecommendation,
  type GiftRecommendationParams,
  type PaginationMeta,
  type ProductDetailResponse,
  type ProductListResponse,
  type ProductPageResult,
  type ProductQueryParams,
  type RecipientGroup,
} from "@/types/catalog";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isValidRecipientGroup(value: string): value is RecipientGroup {
  return Object.prototype.hasOwnProperty.call(RECIPIENT_GROUP_LABELS, value);
}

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
  if (isRecord(data)) {
    if (Array.isArray(data.items)) {
      return data.items as ProductListResponse["items"];
    }
    if (isRecord(data.data) && Array.isArray(data.data.items)) {
      return data.data.items as ProductListResponse["items"];
    }
  }
  return [];
}

function extractGiftRecommendations(data: unknown): GiftRecommendation[] {
  if (Array.isArray(data)) {
    return data as GiftRecommendation[];
  }
  if (isRecord(data)) {
    if (Array.isArray(data.items)) {
      return data.items as GiftRecommendation[];
    }
    if (isRecord(data.data) && Array.isArray(data.data.items)) {
      return data.data.items as GiftRecommendation[];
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

export async function getGiftRecommendations(
  params: GiftRecommendationParams
): Promise<{ items: GiftRecommendation[]; message: string }> {
  const searchParams = new URLSearchParams();

  if (Number.isFinite(params.soLuong) && params.soLuong > 0) {
    searchParams.set("soLuong", String(Math.floor(params.soLuong)));
  }

  if (Number.isFinite(params.nganSach) && params.nganSach > 0) {
    searchParams.set("nganSach", String(Math.floor(params.nganSach)));
  }

  const normalizedDipLe = params.dipLe?.trim();
  if (
    normalizedDipLe &&
    normalizedDipLe.length > 0 &&
    normalizedDipLe.toLowerCase() !== "tất cả" &&
    normalizedDipLe.toUpperCase() !== "ALL"
  ) {
    searchParams.set("dipLe", normalizedDipLe);
  }

  if (typeof params.canLogo === "boolean") {
    searchParams.set("canLogo", String(params.canLogo));
  }

  const normalizedRecipient = params.doiTuongNhan?.trim();
  if (normalizedRecipient && isValidRecipientGroup(normalizedRecipient)) {
    searchParams.set("doiTuongNhan", normalizedRecipient);
  }

  const query = searchParams.toString();
  const endpoint = query
    ? `/products/recommendations?${query}`
    : "/products/recommendations";

  const response = await apiRequest<
    GiftRecommendation[] | { items: GiftRecommendation[] }
  >(endpoint, {
    method: "GET",
    optionalAuth: true,
  });

  return {
    items: extractGiftRecommendations(response.data),
    message: response.message,
  };
}

export async function getSimilarProducts(
  slug: string
): Promise<ProductListResponse> {
  const encodedSlug = encodeURIComponent(slug.trim());
  const response = await apiRequest<ProductListResponse>(
    `/products/${encodedSlug}/similar`,
    {
      method: "GET",
      includeAuth: false,
    }
  );

  return { items: extractProductItems(response.data) };
}

export async function getBestSellerProducts(): Promise<ProductListResponse> {
  const response = await apiRequest<ProductListResponse>(
    "/products/recommendations/best-sellers",
    {
      method: "GET",
      includeAuth: false,
    }
  );

  return { items: extractProductItems(response.data) };
}

export async function getPersonalRecommendations(): Promise<ProductListResponse> {
  if (!getAccessToken()) {
    return { items: [] };
  }

  const response = await apiRequest<ProductListResponse>(
    "/me/recommendations",
    {
      method: "GET",
      includeAuth: true,
    }
  );

  return { items: extractProductItems(response.data) };
}

export async function getRecentlyViewedProducts(): Promise<ProductListResponse> {
  if (!getAccessToken()) {
    return { items: [] };
  }

  const response = await apiRequest<ProductListResponse>(
    "/me/recently-viewed",
    {
      method: "GET",
      includeAuth: true,
    }
  );

  return { items: extractProductItems(response.data) };
}

export const catalogService = {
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
    return list.slice().sort((a, b) => {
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
    const query = buildProductsQueryString({
      ...params,
      page,
      limit,
    });

    const result = await apiGetWithMeta<
      ProductListResponse,
      Partial<PaginationMeta>
    >(`/products${query}`, { includeAuth: false });

    const items = extractProductItems(result.data);
    const meta = normalizePaginationMeta(result.meta, page, limit, items.length);

    return { items, meta };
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

  getGiftRecommendations,
  getSimilarProducts,
  getBestSellerProducts,
  getPersonalRecommendations,
  getRecentlyViewedProducts,
};