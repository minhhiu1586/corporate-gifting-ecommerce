import { waitForPayment } from "@/lib/tracker";
import {
  apiDownloadBlob,
  apiGetWithMeta,
  apiRequest,
  type ApiResultWithMeta,
} from "@/lib/api-client";
import type {
  DraftResponse,
  OrderCancelRequest,
  OrderCancelResponse,
  OrderCreateRequest,
  OrderCreateResponse,
  OrderDetailResponse,
  OrderListPaginationMeta,
  OrderListQueryParams,
  OrderListResponse,
  PayOsCreateRequest,
  PayOsCreateResponse,
  SaveDraftRequest,
  ShippingQuoteRequest,
  ShippingQuoteResponse,
} from "@/types/order";

export async function quoteShipping(
  payload: ShippingQuoteRequest
): Promise<ShippingQuoteResponse> {
  const response = await apiRequest<ShippingQuoteResponse>("/shipping/quote", {
    method: "POST",
    body: payload,
    includeAuth: true,
  });

  return response.data;
}

export async function getCheckoutDraft(): Promise<DraftResponse> {
  const response = await apiRequest<DraftResponse>("/checkout/draft", {
    method: "GET",
    includeAuth: true,
  });

  return response.data;
}

export async function saveCheckoutDraft(
  payload: SaveDraftRequest
): Promise<DraftResponse> {
  const response = await apiRequest<DraftResponse>("/checkout/draft", {
    method: "PUT",
    body: payload,
    includeAuth: true,
  });

  return response.data;
}

export async function discardCheckoutDraft(phienBan: string): Promise<void> {
  await apiRequest<unknown>(
    `/checkout/draft?phienBan=${encodeURIComponent(phienBan)}`,
    {
      method: "DELETE",
      includeAuth: true,
    }
  );
}

export async function createOrder(
  payload: OrderCreateRequest
): Promise<OrderCreateResponse> {
  const response = await apiRequest<OrderCreateResponse>("/orders", {
    method: "POST",
    body: payload,
    includeAuth: true,
  });
  waitForPayment(response.data.maDonHang);

  return response.data;
}

export async function getMyOrders(
  params?: OrderListQueryParams
): Promise<ApiResultWithMeta<OrderListResponse, OrderListPaginationMeta>> {
  const searchParams = new URLSearchParams();

  if (params?.status && params.status.trim().length > 0) {
    searchParams.set("status", params.status.trim());
  }

  if (typeof params?.page === "number") {
    searchParams.set("page", String(params.page));
  }

  if (typeof params?.limit === "number") {
    searchParams.set("limit", String(params.limit));
  }

  const query = searchParams.toString();
  const endpoint = query.length > 0 ? `/orders?${query}` : "/orders";

  return apiGetWithMeta<OrderListResponse, OrderListPaginationMeta>(endpoint, {
    includeAuth: true,
  });
}

export async function getOrderDetail(
  code: string
): Promise<OrderDetailResponse> {
  const response = await apiRequest<OrderDetailResponse>(
    `/orders/${encodeURIComponent(code)}`,
    {
      method: "GET",
      includeAuth: true,
    }
  );

  return response.data;
}

export async function cancelOrder(
  code: string,
  payload: OrderCancelRequest
): Promise<OrderCancelResponse> {
  const response = await apiRequest<OrderCancelResponse>(
    `/orders/${encodeURIComponent(code)}/cancel`,
    {
      method: "POST",
      body: payload,
      includeAuth: true,
    }
  );

  return response.data;
}

export async function downloadOrderInvoicePdf(code: string): Promise<Blob> {
  return apiDownloadBlob(`/orders/${encodeURIComponent(code)}/invoice`);
}

export async function checkPayOsPayment(soDonHang: string): Promise<boolean> {
  const response = await apiRequest<boolean>("/payments/payos/check", {
    method: "POST",
    body: { soDonHang },
    includeAuth: true,
  });
  return response.data;
}

export async function createPayOsPayment(
  soDonHang: string
): Promise<PayOsCreateResponse> {
  const payload: PayOsCreateRequest = { soDonHang };
  const response = await apiRequest<PayOsCreateResponse>(
    "/payments/payos/create",
    {
      method: "POST",
      body: payload,
      includeAuth: true,
    }
  );

  return response.data;
}