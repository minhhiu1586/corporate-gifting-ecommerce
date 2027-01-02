import { resetTracking } from "@/lib/tracker";
import {
  apiRequest,
  clearAccessToken,
  refreshAccessTokenSingleFlight,
  setAccessToken,
} from "@/lib/api-client";
import type { ApiResponse } from "@/types/api";
import type {
  AdminPingResponse,
  LoginRequest,
  LoginResponse,
  RegisterRequest,
  TokenResponse,
  UserInfoResponse,
} from "@/types/auth";

export const authService = {
  async register(
    payload: RegisterRequest
  ): Promise<ApiResponse<UserInfoResponse | null>> {
    // Backend trả 201 và không cấp token sau khi đăng ký
    return apiRequest<UserInfoResponse | null>("/auth/register", {
      method: "POST",
      body: payload,
      includeAuth: false,
    });
  },

  async login(payload: LoginRequest): Promise<LoginResponse> {
    const response = await apiRequest<LoginResponse>("/auth/login", {
      method: "POST",
      body: payload,
      includeAuth: false,
    });
    setAccessToken(response.data.accessToken);
    return response.data;
  },

  async refresh(options?: {
    notifyOnFailure?: boolean;
  }): Promise<TokenResponse> {
    const accessToken = await refreshAccessTokenSingleFlight({
      notifyOnFailure: options?.notifyOnFailure ?? false,
    });
    return { accessToken };
  },

  async logout(): Promise<void> {
    try {
      // Endpoint /auth/logout yêu cầu xác thực -> gửi kèm Authorization: Bearer <accessToken> trước
      await apiRequest<null>("/auth/logout", {
        method: "POST",
        includeAuth: true,
      });
    } finally {
      // Luôn xóa accessToken trong memory sau khi gọi logout
      resetTracking();
      clearAccessToken();
    }
  },

  async getMe(): Promise<UserInfoResponse> {
    const response = await apiRequest<UserInfoResponse>("/auth/me", {
      method: "GET",
      includeAuth: true,
    });
    return response.data;
  },

  async adminPing(): Promise<AdminPingResponse> {
    const response = await apiRequest<AdminPingResponse>("/admin/ping", {
      method: "GET",
      includeAuth: true,
    });
    return response.data;
  },
};