import {
  API_BASE_URL,
  ApiClientError,
  apiRequest,
  apiUpload,
} from "@/lib/api-client";
import type {
  CardTemplateResponse,
  DesignCreateRequest,
  DesignCreateResponse,
  DesignSummaryResponse,
  GreetingDetailResponse,
  MediaUploadFolder,
  MediaUploadResponse,
  QrScanRequest,
  QrScanResponse,
} from "@/types/design";

export interface GetCardTemplatesParams {
  dipLe?: string;
  goiPremium?: boolean;
}

function toNullableString(value: unknown): string | null {
  return typeof value === "string" ? value : null;
}

function parseGreetingDetail(value: unknown): GreetingDetailResponse | null {
  if (typeof value !== "object" || value === null) {
    return null;
  }

  const record = value as Record<string, unknown>;
  if (
    typeof record.maDuyNhat !== "string" ||
    typeof record.daKichHoat !== "boolean"
  ) {
    return null;
  }

  return {
    maDuyNhat: record.maDuyNhat,
    tenNguoiGui: toNullableString(record.tenNguoiGui),
    tenNguoiNhan: toNullableString(record.tenNguoiNhan),
    loiChuc: toNullableString(record.loiChuc),
    duongDanVideo: toNullableString(record.duongDanVideo),
    nhacNenUrl: toNullableString(record.nhacNenUrl),
    anhThiepUrl: toNullableString(record.anhThiepUrl),
    daKichHoat: record.daKichHoat,
  };
}

export async function getCardTemplates(
  params?: GetCardTemplatesParams
): Promise<CardTemplateResponse[]> {
  const searchParams = new URLSearchParams();

  if (params?.dipLe !== undefined && params.dipLe.trim().length > 0) {
    searchParams.set("dipLe", params.dipLe.trim());
  }

  if (params?.goiPremium !== undefined) {
    searchParams.set("goiPremium", String(params.goiPremium));
  }

  const query = searchParams.toString();
  const endpoint = query.length > 0 ? `/templates?${query}` : "/templates";

  const response = await apiRequest<CardTemplateResponse[]>(endpoint, {
    method: "GET",
    includeAuth: false,
  });

  return response.data;
}

export async function uploadDesignMedia(
  file: File,
  folder: MediaUploadFolder
): Promise<MediaUploadResponse> {
  const formData = new FormData();
  formData.append("file", file);

  return apiUpload<MediaUploadResponse>(
    `/uploads/media?folder=${encodeURIComponent(folder)}`,
    formData
  );
}

export async function getMyDesigns(): Promise<DesignSummaryResponse[]> {
  const response = await apiRequest<DesignSummaryResponse[]>("/designs", {
    method: "GET",
    includeAuth: true,
  });

  return response.data;
}

export async function createDesign(
  payload: DesignCreateRequest
): Promise<DesignCreateResponse> {
  const response = await apiRequest<DesignCreateResponse>("/designs", {
    method: "POST",
    body: payload,
    includeAuth: true,
  });

  return response.data;
}

export async function getGreetingByCode(
  code: string
): Promise<GreetingDetailResponse | null> {
  const trimmedCode = code.trim();
  if (trimmedCode.length === 0) {
    return null;
  }

  try {
    const response = await apiRequest<GreetingDetailResponse>(
      `/greetings/${encodeURIComponent(trimmedCode)}`,
      {
        method: "GET",
        includeAuth: false,
      }
    );
    return response.data;
  } catch (error: unknown) {
    if (error instanceof ApiClientError && error.status === 404) {
      return null;
    }
    throw error;
  }
}

export async function getGreetingByCodeServer(
  code: string
): Promise<GreetingDetailResponse | null> {
  const trimmedCode = code.trim();
  if (trimmedCode.length === 0) {
    return null;
  }

  try {
    const response = await fetch(
      `${API_BASE_URL}/greetings/${encodeURIComponent(trimmedCode)}`,
      {
        method: "GET",
        cache: "no-store",
        signal: AbortSignal.timeout(4000),
      }
    );

    if (!response.ok) {
      return null;
    }

    const payload = (await response.json()) as unknown;
    if (
      typeof payload !== "object" ||
      payload === null ||
      !("success" in payload) ||
      (payload as Record<string, unknown>).success !== true ||
      !("data" in payload)
    ) {
      return null;
    }

    return parseGreetingDetail((payload as Record<string, unknown>).data);
  } catch {
    return null;
  }
}

export async function recordGreetingScan(
  code: string,
  payload?: QrScanRequest
): Promise<QrScanResponse | null> {
  const trimmedCode = code.trim();
  if (trimmedCode.length === 0) {
    return null;
  }

  try {
    const response = await apiRequest<QrScanResponse>(
      `/greetings/${encodeURIComponent(trimmedCode)}/scan`,
      {
        method: "POST",
        body: payload ?? {},
        includeAuth: false,
      }
    );
    return response.data;
  } catch {
    return null;
  }
}