import type { QuantityDiscountDto } from "@/types/catalog";

export type JsonValue =
  | string
  | number
  | boolean
  | null
  | JsonValue[]
  | { [key: string]: JsonValue };

export interface AdminPingResponse {
  status: string;
}

export type AdminOrderStatusTarget = "preparing" | "shipping" | "delivered";

export interface AdminOrderSummaryResponse {
  maDonHang: number;
  soDonHang: string;
  khachHang: string;
  emailKhachHang: string;
  tongThanhToan: number;
  trangThai: string;
  ngayTao: string;
}

export interface AdminOrderListResponse {
  items: AdminOrderSummaryResponse[];
}

export interface AdminOrderQueryParams {
  status?: string;
  q?: string;
  from?: string;
  to?: string;
  page?: number;
  limit?: number;
}

export interface AdminOrderStatusRequest {
  trangThai: AdminOrderStatusTarget;
}

export interface AdminOrderStatusResponse {
  soDonHang: string;
  trangThaiMoi: string;
}

export type AdminCampaignThemeKey =
  | "default"
  | "tet"
  | "noel"
  | "womens_day"
  | "mid_autumn"
  | "teachers_day";

export type AdminCampaignEffectKey =
  | "none"
  | "blossom"
  | "snow"
  | "lantern"
  | "confetti";

export interface AdminCampaignItem {
  maChienDich: number;
  tenChienDich: string;
  duongDanSlug: string;
  dipLe: string;
  khoaGiaoDien: string;
  hieuUngDong: string | null;
  mauChuDao: string | null;
  bannerUrl: string | null;
  bannerDesktopUrl: string | null;
  bannerMobileUrl: string | null;
  ngayBatDau: string;
  ngayKetThuc: string;
}

export interface AdminCampaignCreateRequest {
  tenChienDich: string;
  duongDanSlug?: string | null;
  dipLe: string;
  khoaGiaoDien: AdminCampaignThemeKey;
  hieuUngDong?: AdminCampaignEffectKey | null;
  mauChuDao?: string | null;
  bannerDesktopUrl?: string | null;
  bannerMobileUrl?: string | null;
  ngayBatDau: string;
  ngayKetThuc: string;
}

export interface AdminCampaignResponse {
  maChienDich: number;
  tenChienDich: string;
  duongDanSlug: string;
  dangKichHoat: boolean;
}

export interface CampaignActivationResponse {
  maChienDich: number;
  duongDanSlug: string;
  dangKichHoat: boolean;
}

export interface AdminProductCreateRequest {
  maDanhMuc: number;
  maSku: string;
  tenHopQua: string;
  duongDanSlug?: string | null;
  moTaNgan?: string | null;
  moTaChiTiet?: string | null;
  thanhPhanCombo?: JsonValue | null;
  giaCoBan: number;
  giaNiemYet?: number | null;
  tonKho: number;
  trongLuongGram?: number | null;
  choPhepCaNhanHoa?: boolean | null;
  anhDaiDienUrl?: string | null;
  trangThai?: string | null;
  chietKhauSoLuong?: QuantityDiscountDto[] | null;
  doiTuongNhan?: string[] | null;
}

export type AdminProductUpdateRequest = Partial<AdminProductCreateRequest>;

export interface AdminProductResponse {
  maHopQua: number;
  maSku: string;
  tenHopQua: string;
  duongDanSlug: string;
  trangThai: string;
  doiTuongNhan: string[];
}

export type AdminVoucherDiscountType = "PERCENT" | "FIXED";

export interface AdminVoucherCreateRequest {
  maCode: string;
  maChienDich?: number | null;
  moTa?: string | null;
  loaiGiam: AdminVoucherDiscountType;
  giaTriGiam: number;
  giamToiDa?: number | null;
  donToiThieu: number;
  soLuotToiDa: number;
  ngayBatDau?: string | null;
  ngayHetHan: string;
}

export interface AdminVoucherResponse {
  maVoucher: number;
  maCode: string;
}

export interface ReminderRunResponse {
  eventEmailsSent: number;
  cartEmailsSent: number;
}

export interface AdminReviewQueryParams {
  biAn?: boolean;
  page?: number;
  limit?: number;
}