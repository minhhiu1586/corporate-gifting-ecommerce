import { apiRequest } from "@/lib/api-client";
import type { PremiumCheckout, PremiumStatus } from "@/types/premium";

export async function getPremiumStatus(): Promise<PremiumStatus> {
  const response = await apiRequest<PremiumStatus>("/premium", {
    method: "GET",
    includeAuth: true,
  });

  return response.data;
}

export async function createPremiumCheckout(): Promise<PremiumCheckout> {
  const response = await apiRequest<PremiumCheckout>("/premium/checkout", {
    method: "POST",
    includeAuth: true,
  });

  return response.data;
}

export async function addFavoriteDesign(id: number): Promise<PremiumStatus> {
  const response = await apiRequest<PremiumStatus>(
    `/premium/favorites/${encodeURIComponent(String(id))}`,
    {
      method: "PUT",
      includeAuth: true,
    }
  );

  return response.data;
}

export async function removeFavoriteDesign(id: number): Promise<PremiumStatus> {
  const response = await apiRequest<PremiumStatus>(
    `/premium/favorites/${encodeURIComponent(String(id))}`,
    {
      method: "DELETE",
      includeAuth: true,
    }
  );

  return response.data;
}