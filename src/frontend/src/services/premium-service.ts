import { apiRequest } from "@/lib/api-client";
import type { PremiumCheckout, PremiumStatus } from "@/types/premium";

export async function getPremiumStatus(): Promise<PremiumStatus> {
  const response = await apiRequest<PremiumStatus>("/premium", {
    method: "GET",
    includeAuth: true,
  });

  return response.data;
}

export async function checkoutPremium(): Promise<PremiumCheckout> {
  const response = await apiRequest<PremiumCheckout>("/premium/checkout", {
    method: "POST",
    includeAuth: true,
  });

  return response.data;
}

export const createPremiumCheckout = checkoutPremium;

export async function addFavoriteDesign(
  designId: number
): Promise<PremiumStatus> {
  const response = await apiRequest<PremiumStatus>(
    `/premium/favorites/${designId}`,
    {
      method: "PUT",
      includeAuth: true,
    }
  );

  return response.data;
}

export async function removeFavoriteDesign(
  designId: number
): Promise<PremiumStatus> {
  const response = await apiRequest<PremiumStatus>(
    `/premium/favorites/${designId}`,
    {
      method: "DELETE",
      includeAuth: true,
    }
  );

  return response.data;
}

export const premiumService = {
  getPremiumStatus,
  checkoutPremium,
  createPremiumCheckout,
  addFavoriteDesign,
  removeFavoriteDesign,
};