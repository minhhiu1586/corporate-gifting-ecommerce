import { addCartItem } from "@/services/cart-service";
import type {
  CartItemAddRequest,
  CartItemMutationResponse,
} from "@/types/cart";

export type { CartItemAddRequest, CartItemMutationResponse };

export async function addItemToCart(
  payload: CartItemAddRequest
): Promise<CartItemMutationResponse> {
  return addCartItem(payload);
}