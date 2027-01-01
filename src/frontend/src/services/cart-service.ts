import { apiRequest } from "@/lib/api-client";
import { dispatchCartUpdated } from "@/lib/cart-events";
import { trackAddToCart } from "@/lib/tracker";
import type {
  CartItemAddRequest,
  CartItemMutationResponse,
  CartItemUpdateRequest,
  CartItemUpdateResponse,
  CartResponse,
  DeleteResponse,
  VoucherValidateRequest,
  VoucherValidateResponse,
} from "@/types/cart";

export async function getCart(): Promise<CartResponse> {
  const response = await apiRequest<CartResponse>("/cart", {
    method: "GET",
    includeAuth: true,
  });

  return response.data;
}

export async function addCartItem(
  payload: CartItemAddRequest
): Promise<CartItemMutationResponse> {
  const response = await apiRequest<CartItemMutationResponse>("/cart/items", {
    method: "POST",
    body: payload,
    includeAuth: true,
  });

  dispatchCartUpdated(response.data.tongSoLuongGio);
  void trackAddToCart(payload.maHopQua);
  return response.data;
}

export async function updateCartItem(
  id: number,
  payload: CartItemUpdateRequest
): Promise<CartItemUpdateResponse> {
  const response = await apiRequest<CartItemUpdateResponse>(
    `/cart/items/${id}`,
    {
      method: "PATCH",
      body: payload,
      includeAuth: true,
    }
  );

  dispatchCartUpdated();
  return response.data;
}

export async function deleteCartItem(id: number): Promise<DeleteResponse> {
  const response = await apiRequest<DeleteResponse>(`/cart/items/${id}`, {
    method: "DELETE",
    includeAuth: true,
  });

  dispatchCartUpdated();
  return response.data;
}

export async function validateVoucher(
  payload: VoucherValidateRequest
): Promise<VoucherValidateResponse> {
  const response = await apiRequest<VoucherValidateResponse>(
    "/vouchers/validate",
    {
      method: "POST",
      body: payload,
      includeAuth: true,
    }
  );

  return response.data;
}