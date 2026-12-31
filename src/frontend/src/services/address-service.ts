import { apiRequest } from "@/lib/api-client";
import type {
  AddressRequest,
  AddressResponse,
  ProvinceResponse,
  WardResponse,
} from "@/types/address";

export async function getProvinces(): Promise<ProvinceResponse[]> {
  const response = await apiRequest<ProvinceResponse[]>(
    "/locations/provinces",
    {
      method: "GET",
      includeAuth: false,
    }
  );

  return response.data;
}

export async function getWardsByProvince(
  provinceCode: string
): Promise<WardResponse[]> {
  const response = await apiRequest<WardResponse[]>(
    `/locations/provinces/${encodeURIComponent(provinceCode)}/wards`,
    {
      method: "GET",
      includeAuth: false,
    }
  );

  return response.data;
}

export async function getAddresses(): Promise<AddressResponse[]> {
  const response = await apiRequest<AddressResponse[]>("/addresses", {
    method: "GET",
    includeAuth: true,
  });

  return response.data;
}

export async function createAddress(
  payload: AddressRequest
): Promise<AddressResponse> {
  const response = await apiRequest<AddressResponse>("/addresses", {
    method: "POST",
    body: payload,
    includeAuth: true,
  });

  return response.data;
}

export async function updateAddress(
  id: number,
  payload: AddressRequest
): Promise<AddressResponse> {
  const response = await apiRequest<AddressResponse>(`/addresses/${id}`, {
    method: "PUT",
    body: payload,
    includeAuth: true,
  });

  return response.data;
}

export async function setDefaultAddress(id: number): Promise<AddressResponse> {
  const response = await apiRequest<AddressResponse>(
    `/addresses/${id}/default`,
    {
      method: "PATCH",
      includeAuth: true,
    }
  );

  return response.data;
}

export async function deleteAddress(id: number): Promise<void> {
  await apiRequest<unknown>(`/addresses/${id}`, {
    method: "DELETE",
    includeAuth: true,
  });
}