import { apiRequest } from "@/lib/api-client";

export interface CartItemAddRequest {
  maHopQua: number;
  maThietKe?: number | null;
  soLuong: number;
}

export async function addItemToCart(
  payload: CartItemAddRequest
): Promise<unknown> {
  const response = await apiRequest<unknown>("/cart", {
    method: "POST",
    body: payload,
    includeAuth: true,
  });

  return response.data;
}