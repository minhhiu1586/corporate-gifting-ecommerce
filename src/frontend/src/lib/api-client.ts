import type { ApiErrorResponse, ApiResponse } from "@/types/api";
import type { TokenResponse } from "@/types/auth";

const RAW_API_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080/api/v1";
export const API_BASE_URL = RAW_API_URL.replace(/\/+$/, "");
const API_ORIGIN = API_BASE_URL.replace(/\/api\/v1$/i, "").replace(/\/+$/, "");

const NO_REFRESH_PATHS: ReadonlyArray<string> = [
  "/auth/login",
  "/auth/register",
  "/auth/refresh",
];

const OPTIONAL_AUTH_PATHS: ReadonlyArray<string> = [
  "/events/track",
  "/chatbot",
  "/products/recommendations",
];

let accessTokenMemory: string | null = null;
let singleFlightRefreshPromise: Promise<string> | null = null;
let onUnauthorizedCallback: (() => void) | null = null;

export class ApiClientError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly fields?: Record<string, string>;

  constructor(
    status: number,
    code: string,
    message: string,
    fields?: Record<string, string>
  ) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
    this.code = code;
    this.fields = fields;
    Object.setPrototypeOf(this, ApiClientError.prototype);
  }
}

export function getAccessToken(): string | null {
  return accessTokenMemory;
}

export function setAccessToken(token: string | null): void {
  accessTokenMemory = token;
}

export function clearAccessToken(): void {
  accessTokenMemory = null;
}

export function setOnUnauthorizedCallback(
  callback: (() => void) | null
): void {
  onUnauthorizedCallback = callback;
}

function normalizePath(endpoint: string): string {
  const prefixed = endpoint.startsWith("/") ? endpoint : `/${endpoint}`;
  const queryIndex = prefixed.indexOf("?");
  return queryIndex === -1 ? prefixed : prefixed.slice(0, queryIndex);
}

function buildUrl(endpoint: string): string {
  const prefixed = endpoint.startsWith("/") ? endpoint : `/${endpoint}`;
  return `${API_BASE_URL}${prefixed}`;
}

function shouldSkipAutoRefresh(endpoint: string): boolean {
  const normalized = normalizePath(endpoint);
  return NO_REFRESH_PATHS.includes(normalized);
}

function isOptionalAuthEndpoint(endpoint: string): boolean {
  const normalized = normalizePath(endpoint);
  return OPTIONAL_AUTH_PATHS.includes(normalized);
}

function isObjectRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function extractErrorFields(
  value: unknown
): Record<string, string> | undefined {
  if (!isObjectRecord(value) || !isObjectRecord(value.fields)) {
    return undefined;
  }

  const fields: Record<string, string> = {};
  let hasEntry = false;

  for (const [key, fieldValue] of Object.entries(value.fields)) {
    if (typeof fieldValue === "string" && fieldValue.trim().length > 0) {
      fields[key] = fieldValue.trim();
      hasEntry = true;
    }
  }

  return hasEntry ? fields : undefined;
}

function isApiErrorResponse(value: unknown): value is ApiErrorResponse {
  if (!isObjectRecord(value)) {
    return false;
  }
  if (value.success !== false || !isObjectRecord(value.error)) {
    return false;
  }
  return (
    typeof value.error.code === "string" &&
    typeof value.error.message === "string"
  );
}

function isApiSuccessResponse<T>(value: unknown): value is ApiResponse<T> {
  if (!isObjectRecord(value)) {
    return false;
  }
  return value.success === true && "data" in value;
}

export function mapStatusToFriendlyMessage(
  status: number,
  code?: string,
  backendMessage?: string
): string {
  if (code === "DUPLICATE_EMAIL") {
    return (
      backendMessage ||
      "Email này đã được đăng ký. Vui lòng sử dụng email khác hoặc đăng nhập."
    );
  }
  if (code === "ACCOUNT_LOCKED" || status === 423) {
    return (
      backendMessage ||
      "Tài khoản đang bị tạm khóa 15 phút do nhập sai mật khẩu quá 5 lần. Vui lòng thử lại sau."
    );
  }
  if (code === "INVALID_CREDENTIALS") {
    return backendMessage || "Email hoặc mật khẩu không chính xác.";
  }

  switch (status) {
    case 400:
      return (
        backendMessage ||
        "Dữ liệu gửi lên chưa hợp lệ. Vui lòng kiểm tra lại các trường thông tin."
      );
    case 401:
      return (
        backendMessage ||
        "Phiên đăng nhập không hợp lệ hoặc đã hết hạn. Vui lòng đăng nhập lại."
      );
    case 403:
      return (
        backendMessage ||
        "Bạn không có quyền thực hiện thao tác hoặc truy cập tài nguyên này."
      );
    case 404:
      return backendMessage || "Không tìm thấy tài nguyên yêu cầu.";
    case 429:
      return (
        backendMessage ||
        "Bạn gửi yêu cầu quá nhanh. Vui lòng chờ giây lát rồi thử lại."
      );
    case 500:
      return "Hệ thống đang gặp sự cố tạm thời. Vui lòng thử lại sau.";
    default:
      if (status >= 500) {
        return "Máy chủ đang bận hoặc bảo trì. Vui lòng thử lại sau.";
      }
      return backendMessage || "Đã xảy ra lỗi trong quá trình xử lý yêu cầu.";
  }
}

export function getFriendlyErrorMessage(error: unknown): string {
  if (error instanceof ApiClientError) {
    return error.message;
  }
  return "Không thể kết nối tới máy chủ. Vui lòng kiểm tra mạng hoặc trạng thái Backend.";
}

async function parseJsonSafely(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text) {
    return null;
  }
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return null;
  }
}

function createErrorFromResponse(
  status: number,
  payload: unknown
): ApiClientError {
  if (isApiErrorResponse(payload)) {
    const friendlyMessage = mapStatusToFriendlyMessage(
      status,
      payload.error.code,
      payload.error.message
    );
    const fields = extractErrorFields(payload.error);
    return new ApiClientError(
      status,
      payload.error.code,
      friendlyMessage,
      fields
    );
  }

  const fallbackCode = `HTTP_${status}`;
  return new ApiClientError(
    status,
    fallbackCode,
    mapStatusToFriendlyMessage(status, fallbackCode)
  );
}

async function performRefreshTokenRequest(): Promise<string> {
  let response: Response;
  try {
    response = await fetch(buildUrl("/auth/refresh"), {
      method: "POST",
      credentials: "include",
    });
  } catch {
    throw new ApiClientError(
      0,
      "NETWORK_ERROR",
      "Không thể kết nối tới máy chủ để làm mới phiên đăng nhập."
    );
  }

  const payload = await parseJsonSafely(response);

  if (!response.ok) {
    throw createErrorFromResponse(response.status, payload);
  }

  if (
    !isApiSuccessResponse<TokenResponse>(payload) ||
    !payload.data ||
    typeof payload.data.accessToken !== "string" ||
    payload.data.accessToken.length === 0
  ) {
    throw new ApiClientError(
      500,
      "INVALID_TOKEN_RESPONSE",
      "Phản hồi làm mới phiên từ máy chủ không hợp lệ."
    );
  }

  setAccessToken(payload.data.accessToken);
  return payload.data.accessToken;
}

export async function refreshAccessTokenSingleFlight(options?: {
  notifyOnFailure?: boolean;
}): Promise<string> {
  const notifyOnFailure = options?.notifyOnFailure ?? true;

  if (!singleFlightRefreshPromise) {
    singleFlightRefreshPromise = performRefreshTokenRequest().finally(() => {
      singleFlightRefreshPromise = null;
    });
  }

  try {
    return await singleFlightRefreshPromise;
  } catch (error: unknown) {
    clearAccessToken();
    if (notifyOnFailure && onUnauthorizedCallback) {
      onUnauthorizedCallback();
    }
    throw error;
  }
}

export interface ApiRequestOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  includeAuth?: boolean;
  optionalAuth?: boolean;
}

export async function apiRequest<T>(
  endpoint: string,
  options: ApiRequestOptions = {},
  hasRetriedAfterRefresh = false
): Promise<ApiResponse<T>> {
  const method = options.method ?? "GET";
  const isOptionalAuth =
    options.optionalAuth ??
    (options.includeAuth === undefined && isOptionalAuthEndpoint(endpoint));
  const includeAuth = isOptionalAuth ? true : (options.includeAuth ?? true);
  const tokenAtRequest = accessTokenMemory;

  // Chỉ sử dụng đúng 2 header được Backend CORS cho phép: Content-Type và Authorization
  const headers: Record<string, string> = {};

  if (options.body !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  if (includeAuth && tokenAtRequest) {
    headers["Authorization"] = `Bearer ${tokenAtRequest}`;
  }

  let response: Response;
  try {
    response = await fetch(buildUrl(endpoint), {
      method,
      headers,
      credentials: "include",
      body:
        options.body !== undefined ? JSON.stringify(options.body) : undefined,
    });
  } catch {
    throw new ApiClientError(
      0,
      "NETWORK_ERROR",
      "Không thể kết nối tới máy chủ. Vui lòng kiểm tra kết nối mạng."
    );
  }

  if (
    response.status === 401 &&
    !hasRetriedAfterRefresh &&
    !shouldSkipAutoRefresh(endpoint)
  ) {
    if (isOptionalAuth) {
      // Endpoint public hỗ trợ optional Bearer: chỉ thử refresh nếu request vừa gửi kèm token
      if (tokenAtRequest) {
        try {
          await refreshAccessTokenSingleFlight({ notifyOnFailure: false });
          return apiRequest<T>(endpoint, options, true);
        } catch {
          // Token không thể làm mới -> gửi lại như khách vãng lai không kèm Bearer
          return apiRequest<T>(
            endpoint,
            { ...options, includeAuth: false, optionalAuth: false },
            true
          );
        }
      }
    } else if (includeAuth) {
      await refreshAccessTokenSingleFlight({ notifyOnFailure: true });
      return apiRequest<T>(endpoint, options, true);
    }
  }

  const payload = await parseJsonSafely(response);

  if (!response.ok) {
    throw createErrorFromResponse(response.status, payload);
  }

  if (!isApiSuccessResponse<T>(payload)) {
    throw new ApiClientError(
      response.status,
      "INVALID_RESPONSE_FORMAT",
      "Định dạng phản hồi từ máy chủ không hợp lệ."
    );
  }

  return payload;
}

export interface ApiResultWithMeta<T, M> {
  data: T;
  meta: M | null;
  message: string;
}

export async function apiGetWithMeta<T, M = Record<string, unknown>>(
  endpoint: string,
  options?: { includeAuth?: boolean; optionalAuth?: boolean }
): Promise<ApiResultWithMeta<T, M>> {
  const response = await apiRequest<T>(endpoint, {
    method: "GET",
    includeAuth: options?.includeAuth ?? false,
    optionalAuth: options?.optionalAuth,
  });

  return {
    data: response.data,
    meta: (response.meta as M | undefined) ?? null,
    message: response.message,
  };
}

export type UploadHttpMethod = "POST" | "PUT";

async function apiUploadInternal<T>(
  path: string,
  formData: FormData,
  method: UploadHttpMethod,
  hasRetriedAfterRefresh: boolean
): Promise<T> {
  // Không tự set Content-Type để trình duyệt tự gắn boundary cho multipart/form-data
  const headers: Record<string, string> = {};

  if (accessTokenMemory) {
    headers["Authorization"] = `Bearer ${accessTokenMemory}`;
  }

  let response: Response;
  try {
    response = await fetch(buildUrl(path), {
      method,
      headers,
      credentials: "include",
      body: formData,
    });
  } catch {
    throw new ApiClientError(
      0,
      "NETWORK_ERROR",
      "Không thể kết nối tới máy chủ để tải tệp lên. Vui lòng kiểm tra kết nối mạng."
    );
  }

  if (
    response.status === 401 &&
    !hasRetriedAfterRefresh &&
    !shouldSkipAutoRefresh(path)
  ) {
    await refreshAccessTokenSingleFlight({ notifyOnFailure: true });
    return apiUploadInternal<T>(path, formData, method, true);
  }

  const payload = await parseJsonSafely(response);

  if (!response.ok) {
    throw createErrorFromResponse(response.status, payload);
  }

  if (!isApiSuccessResponse<T>(payload)) {
    throw new ApiClientError(
      response.status,
      "INVALID_RESPONSE_FORMAT",
      "Định dạng phản hồi từ máy chủ không hợp lệ."
    );
  }

  return payload.data;
}

export async function apiUpload<T>(
  path: string,
  formData: FormData,
  method: UploadHttpMethod = "POST"
): Promise<T> {
  return apiUploadInternal<T>(path, formData, method, false);
}

export async function apiUploadMultipart<T>(
  path: string,
  formData: FormData,
  method: UploadHttpMethod = "POST"
): Promise<T> {
  return apiUploadInternal<T>(path, formData, method, false);
}

async function apiDownloadBlobInternal(
  path: string,
  hasRetriedAfterRefresh: boolean
): Promise<Blob> {
  const headers: Record<string, string> = {};

  if (accessTokenMemory) {
    headers["Authorization"] = `Bearer ${accessTokenMemory}`;
  }

  let response: Response;
  try {
    response = await fetch(buildUrl(path), {
      method: "GET",
      headers,
      credentials: "include",
    });
  } catch {
    throw new ApiClientError(
      0,
      "NETWORK_ERROR",
      "Không thể kết nối tới máy chủ để tải tệp. Vui lòng kiểm tra kết nối mạng."
    );
  }

  if (
    response.status === 401 &&
    !hasRetriedAfterRefresh &&
    !shouldSkipAutoRefresh(path)
  ) {
    await refreshAccessTokenSingleFlight({ notifyOnFailure: true });
    return apiDownloadBlobInternal(path, true);
  }

  if (!response.ok) {
    const payload = await parseJsonSafely(response);
    throw createErrorFromResponse(response.status, payload);
  }

  return await response.blob();
}

export async function apiDownloadBlob(path: string): Promise<Blob> {
  return apiDownloadBlobInternal(path, false);
}

export function resolveMediaUrl(
  url: string | null | undefined
): string | null {
  if (!url) {
    return null;
  }

  const trimmed = url.trim();
  if (trimmed.length === 0) {
    return null;
  }

  if (/^(https?:\/\/|data:|blob:)/i.test(trimmed)) {
    return trimmed;
  }

  if (trimmed.startsWith("//")) {
    return trimmed;
  }

  if (trimmed.startsWith("/")) {
    return `${API_ORIGIN}${trimmed}`;
  }

  return trimmed;
}