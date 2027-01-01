import {
  apiGetWithMeta,
  apiRequest,
  apiUploadMultipart,
  type ApiResultWithMeta,
} from "@/lib/api-client";
import type { PaginationMeta } from "@/types/catalog";
import type {
  ManagedReview,
  ProductReviews,
  ProductReviewsQueryParams,
  ReviewPhoto,
  ReviewRequest,
} from "@/types/review";

function buildPaginationQuery(params?: ProductReviewsQueryParams): string {
  if (!params) {
    return "";
  }

  const searchParams = new URLSearchParams();

  if (typeof params.page === "number" && Number.isFinite(params.page)) {
    searchParams.set("page", String(params.page));
  }

  if (typeof params.limit === "number" && Number.isFinite(params.limit)) {
    searchParams.set("limit", String(params.limit));
  }

  const query = searchParams.toString();
  return query.length > 0 ? `?${query}` : "";
}

export async function getProductReviews(
  slug: string,
  params?: ProductReviewsQueryParams
): Promise<ApiResultWithMeta<ProductReviews, PaginationMeta>> {
  const query = buildPaginationQuery(params);
  return apiGetWithMeta<ProductReviews, PaginationMeta>(
    `/products/${encodeURIComponent(slug)}/reviews${query}`,
    { includeAuth: false }
  );
}

export async function getMyOrderReviews(
  orderCode: string
): Promise<ManagedReview[]> {
  const response = await apiRequest<ManagedReview[]>(
    `/orders/${encodeURIComponent(orderCode)}/reviews`,
    {
      method: "GET",
      includeAuth: true,
    }
  );
  return response.data;
}

export async function createOrderReview(
  orderCode: string,
  productId: number,
  payload: ReviewRequest
): Promise<ManagedReview> {
  const response = await apiRequest<ManagedReview>(
    `/orders/${encodeURIComponent(orderCode)}/reviews/${productId}`,
    {
      method: "POST",
      body: payload,
      includeAuth: true,
    }
  );
  return response.data;
}

export async function updateOrderReview(
  orderCode: string,
  productId: number,
  payload: ReviewRequest
): Promise<ManagedReview> {
  const response = await apiRequest<ManagedReview>(
    `/orders/${encodeURIComponent(orderCode)}/reviews/${productId}`,
    {
      method: "PUT",
      body: payload,
      includeAuth: true,
    }
  );
  return response.data;
}

export async function uploadReviewPhoto(
  orderCode: string,
  productId: number,
  file: File
): Promise<ReviewPhoto> {
  const formData = new FormData();
  formData.append("file", file);

  return apiUploadMultipart<ReviewPhoto>(
    `/orders/${encodeURIComponent(orderCode)}/reviews/${productId}/photos`,
    formData,
    "POST"
  );
}

export async function replaceReviewPhoto(
  orderCode: string,
  productId: number,
  photoId: number,
  file: File
): Promise<ReviewPhoto> {
  const formData = new FormData();
  formData.append("file", file);

  return apiUploadMultipart<ReviewPhoto>(
    `/orders/${encodeURIComponent(orderCode)}/reviews/${productId}/photos/${photoId}`,
    formData,
    "PUT"
  );
}

export async function deleteReviewPhoto(
  orderCode: string,
  productId: number,
  photoId: number
): Promise<boolean> {
  const response = await apiRequest<boolean>(
    `/orders/${encodeURIComponent(orderCode)}/reviews/${productId}/photos/${photoId}`,
    {
      method: "DELETE",
      includeAuth: true,
    }
  );
  return response.data;
}