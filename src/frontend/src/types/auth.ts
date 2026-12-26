export const VAI_TRO = {
  KHACH_HANG: "KHACH_HANG",
  DOANH_NGHIEP: "DOANH_NGHIEP",
  ADMIN: "ADMIN",
} as const;

export type VaiTro = (typeof VAI_TRO)[keyof typeof VAI_TRO];

export type RegisterVaiTro =
  | typeof VAI_TRO.KHACH_HANG
  | typeof VAI_TRO.DOANH_NGHIEP;

export interface UserInfoResponse {
  maNguoiDung: number;
  email: string;
  hoTen: string;
  soDienThoai: string | null;
  vaiTro: string;
  tenCongTy: string | null;
  maSoThue: string | null;
}

export interface RegisterRequest {
  email: string;
  password: string;
  hoTen: string;
  soDienThoai?: string;
  vaiTro: RegisterVaiTro;
  tenCongTy?: string;
  maSoThue?: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  accessToken: string;
  user: UserInfoResponse;
}

export interface TokenResponse {
  accessToken: string;
}

export interface AdminPingResponse {
  status: string;
}