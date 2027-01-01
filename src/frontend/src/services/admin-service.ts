import {
  apiGetWithMeta,
  apiRequest,
  type ApiResultWithMeta,
} from "@/lib/api-client";
import type {
  AdminCampaignCreateRequest,
  AdminCampaignItem,
  AdminCampaignResponse,
  AdminOrderListResponse,
  AdminOrderQueryParams,
  AdminOrderStatusRequest,
  AdminOrderStatusResponse,
  AdminPingResponse,
  AdminProductCreateRequest,
  AdminProductResponse,
  AdminProductUpdateRequest,
  AdminReviewQueryParams,
  AdminVoucherCreateRequest,
  AdminVoucherResponse,
  CampaignActivationResponse,
  ReminderRunResponse,
} from "@/types/admin";
import type { PaginationMeta } from "@/types/catalog";
import type { ManagedReview, ModerationRequest } from "@/types/review";

function buildAdminOrdersQuery(params?: AdminOrderQueryParams): string {
  if (!params) {
    return "";
  }

  const searchParams = new URLSearchParams();

  if (params.status && params.status.trim().length > 0) {
    searchParams.set("status", params.status.trim());
  }

  if (params.q && params.q.trim().length > 0) {
    searchParams.set("q", params.q.trim());
  }

  if (params.from && params.from.trim().length > 0) {
    searchParams.set("from", params.from.trim());
  }

  if (params.to && params.to.trim().length > 0) {
    searchParams.set("to", params.to.trim());
  }

  if (typeof params.page === "number" && Number.isFinite(params.page)) {
    searchParams.set("page", String(params.page));
  }

  if (typeof params.limit === "number" && Number.isFinite(params.limit)) {
    searchParams.set("limit", String(params.limit));
  }

  const query = searchParams.toString();
  return query.length > 0 ? `?${query}` : "";
}

function buildAdminReviewsQuery(params?: AdminReviewQueryParams): string {
  if (!params) {
    return "";
  }

  const searchParams = new URLSearchParams();

  if (typeof params.biAn === "boolean") {
    searchParams.set("biAn", String(params.biAn));
  }

  if (typeof params.page === "number" && Number.isFinite(params.page)) {
    searchParams.set("page", String(params.page));
  }

  if (typeof params.limit === "number" && Number.isFinite(params.limit)) {
    searchParams.set("limit", String(params.limit));
  }

  const query = searchParams.toString();
  return query.length > 0 ? `?${query}` : "";
}

export async function pingAdmin(): Promise<AdminPingResponse> {
  const response = await apiRequest<AdminPingResponse>("/admin/ping", {
    method: "GET",
    includeAuth: true,
  });
  return response.data;
}

export async function getAdminOrders(
  params?: AdminOrderQueryParams
): Promise<ApiResultWithMeta<AdminOrderListResponse, PaginationMeta>> {
  const query = buildAdminOrdersQuery(params);
  return apiGetWithMeta<AdminOrderListResponse, PaginationMeta>(
    `/admin/orders${query}`,
    { includeAuth: true }
  );
}

export async function updateAdminOrderStatus(
  code: string,
  payload: AdminOrderStatusRequest
): Promise<AdminOrderStatusResponse> {
  const response = await apiRequest<AdminOrderStatusResponse>(
    `/admin/orders/${encodeURIComponent(code)}/status`,
    {
      method: "PATCH",
      body: payload,
      includeAuth: true,
    }
  );
  return response.data;
}

export async function getAdminCampaigns(): Promise<AdminCampaignItem[]> {
  const response = await apiRequest<AdminCampaignItem[]>("/admin/campaigns", {
    method: "GET",
    includeAuth: true,
  });
  return response.data;
}

export async function createAdminCampaign(
  payload: AdminCampaignCreateRequest
): Promise<AdminCampaignResponse> {
  const response = await apiRequest<AdminCampaignResponse>("/admin/campaigns", {
    method: "POST",
    body: payload,
    includeAuth: true,
  });
  return response.data;
}

export async function activateAdminCampaign(
  id: number
): Promise<CampaignActivationResponse> {
  const response = await apiRequest<CampaignActivationResponse>(
    `/admin/campaigns/${id}/activate`,
    {
      method: "PATCH",
      includeAuth: true,
    }
  );
  return response.data;
}

export async function createAdminProduct(
  payload: AdminProductCreateRequest
): Promise<AdminProductResponse> {
  const response = await apiRequest<AdminProductResponse>("/admin/products", {
    method: "POST",
    body: payload,
    includeAuth: true,
  });
  return response.data;
}

export async function updateAdminProduct(
  id: number,
  payload: AdminProductUpdateRequest
): Promise<AdminProductResponse> {
  const response = await apiRequest<AdminProductResponse>(
    `/admin/products/${id}`,
    {
      method: "PATCH",
      body: payload,
      includeAuth: true,
    }
  );
  return response.data;
}

export async function createAdminVoucher(
  payload: AdminVoucherCreateRequest
): Promise<AdminVoucherResponse> {
  const response = await apiRequest<AdminVoucherResponse>("/admin/vouchers", {
    method: "POST",
    body: payload,
    includeAuth: true,
  });
  return response.data;
}

export async function runAdminReminders(): Promise<ReminderRunResponse> {
  const response = await apiRequest<ReminderRunResponse>(
    "/admin/reminders/run",
    {
      method: "POST",
      includeAuth: true,
    }
  );
  return response.data;
}

export async function getAdminReviews(
  params?: AdminReviewQueryParams
): Promise<ApiResultWithMeta<ManagedReview[], PaginationMeta>> {
  const query = buildAdminReviewsQuery(params);
  return apiGetWithMeta<ManagedReview[], PaginationMeta>(
    `/admin/reviews${query}`,
    { includeAuth: true }
  );
}

export async function moderateAdminReview(
  id: number,
  payload: ModerationRequest
): Promise<ManagedReview> {
  const response = await apiRequest<ManagedReview>(
    `/admin/reviews/${id}/visibility`,
    {
      method: "PATCH",
      body: payload,
      includeAuth: true,
    }
  );
  return response.data;
}