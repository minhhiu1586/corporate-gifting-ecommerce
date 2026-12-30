import type { ProductSummaryResponse } from "@/types/catalog";

export const THEME_KEYS = [
  "default",
  "tet",
  "noel",
  "womens_day",
  "mid_autumn",
  "teachers_day",
] as const;

export type ThemeKey = (typeof THEME_KEYS)[number];

export const EFFECT_TYPES = [
  "none",
  "blossom",
  "snow",
  "lantern",
  "confetti",
] as const;

export type EffectType = (typeof EFFECT_TYPES)[number];

export interface ActiveCampaignResponse {
  maChienDich: number;
  tenChienDich: string;
  duongDanSlug: string;
  dipLe: string | null;
  khoaGiaoDien: ThemeKey;
  hieuUngDong: EffectType;
  mauChuDao: string | null;
  bannerUrl: string | null;
  bannerDesktopUrl: string | null;
  bannerMobileUrl: string | null;
  ngayBatDau: string | null;
  ngayKetThuc: string | null;
}

export interface CampaignVoucherSummary {
  maVoucher: number;
  maCode: string;
  moTa: string | null;
  loaiGiam: string;
  giaTriGiam: number;
  giamToiDa: number | null;
  donToiThieu: number | null;
  ngayBatDau: string | null;
  ngayHetHan: string | null;
}

export interface CampaignDetailResponse {
  chiTietChienDich: ActiveCampaignResponse;
  danhSachHopQua: ProductSummaryResponse[];
  danhSachVoucher: CampaignVoucherSummary[];
}

// Tương thích ngược với ThemeContext.tsx (2B) đồng thời mở rộng đủ trường API-06
export interface ActiveCampaign {
  maChienDich?: number;
  tenChienDich: string;
  duongDanSlug?: string;
  dipLe?: string | null;
  khoaGiaoDien: ThemeKey;
  hieuUngDong: EffectType;
  mauChuDao: string | null;
  bannerUrl: string | null;
  bannerDesktopUrl?: string | null;
  bannerMobileUrl?: string | null;
  ngayBatDau?: string | null;
  ngayKetThuc?: string | null;
}

export interface SeasonalPreset extends ActiveCampaignResponse {
  mauChuDao: string;
  nhanDipLe: string;
  moTaNgan: string;
  slug: string;
}

export const SEASONAL_PRESETS: Record<ThemeKey, SeasonalPreset> = {
  default: {
    maChienDich: 0,
    tenChienDich: "Quà Tặng Doanh Nghiệp Chuẩn Gu",
    duongDanSlug: "",
    dipLe: null,
    nhanDipLe: "Tiêu chuẩn B2B",
    moTaNgan:
      "Bộ giải pháp hộp quà doanh nghiệp chiết khấu theo bậc 10/30/100 hộp, cá nhân hóa thiệp QR và giao nhiều địa chỉ.",
    khoaGiaoDien: "default",
    hieuUngDong: "none",
    mauChuDao: "#1E293B",
    bannerUrl: null,
    bannerDesktopUrl: null,
    bannerMobileUrl: null,
    ngayBatDau: null,
    ngayKetThuc: null,
    slug: "doanh-nghiep",
  },
  tet: {
    maChienDich: 0,
    tenChienDich: "Tết Đoàn Viên 2027 — Hộp Quà Xuân Doanh Nghiệp",
    duongDanSlug: "tet-2027",
    dipLe: "TET",
    nhanDipLe: "Tết Nguyên Đán",
    moTaNgan:
      "Tuyển chọn đặc sản vùng miền, trà Ô Long thượng hạng kèm thiệp ép kim in logo công ty và QR lời chúc.",
    khoaGiaoDien: "tet",
    hieuUngDong: "blossom",
    mauChuDao: "#991B1B",
    bannerUrl: null,
    bannerDesktopUrl: null,
    bannerMobileUrl: null,
    ngayBatDau: null,
    ngayKetThuc: null,
    slug: "tet-2027",
  },
  noel: {
    maChienDich: 0,
    tenChienDich: "Giáng Sinh An Lành — Gửi Trao Ấm Áp Cuối Năm",
    duongDanSlug: "noel-2026",
    dipLe: "NOEL",
    nhanDipLe: "Giáng sinh",
    moTaNgan:
      "Bộ quà Noel phong cách châu Âu với rượu vang, sô-cô-la thủ công và thiệp chúc mừng thiết kế riêng trên Canvas Studio.",
    khoaGiaoDien: "noel",
    hieuUngDong: "snow",
    mauChuDao: "#14532D",
    bannerUrl: null,
    bannerDesktopUrl: null,
    bannerMobileUrl: null,
    ngayBatDau: null,
    ngayKetThuc: null,
    slug: "noel-2026",
  },
  womens_day: {
    maChienDich: 0,
    tenChienDich: "Quốc Tế Phụ Nữ 8/3 — Tôn Vinh Phái Đẹp",
    duongDanSlug: "womens-day-8-3",
    dipLe: "WOMENS_DAY",
    nhanDipLe: "8/3",
    moTaNgan:
      "Set quà hoa hồng, trà thảo mộc và tinh dầu cao cấp dành tặng đối tác, khách hàng và nhân sự nữ.",
    khoaGiaoDien: "womens_day",
    hieuUngDong: "blossom",
    mauChuDao: "#9D174D",
    bannerUrl: null,
    bannerDesktopUrl: null,
    bannerMobileUrl: null,
    ngayBatDau: null,
    ngayKetThuc: null,
    slug: "womens-day-8-3",
  },
  mid_autumn: {
    maChienDich: 0,
    tenChienDich: "Trung Thu Trăng Vàng — Gắn Kết Thâm Giao",
    duongDanSlug: "trung-thu",
    dipLe: "MID_AUTUMN",
    nhanDipLe: "Trung thu",
    moTaNgan:
      "Hộp bánh Trung thu nghệ nhân kèm trà sen và thiệp điện tử video QR mang dấu ấn thương hiệu riêng.",
    khoaGiaoDien: "mid_autumn",
    hieuUngDong: "lantern",
    mauChuDao: "#7C2D12",
    bannerUrl: null,
    bannerDesktopUrl: null,
    bannerMobileUrl: null,
    ngayBatDau: null,
    ngayKetThuc: null,
    slug: "trung-thu",
  },
  teachers_day: {
    maChienDich: 0,
    tenChienDich: "Tri Ân Ngày Nhà Giáo 20/11 — Tôn Sư Trọng Đạo",
    duongDanSlug: "nha-giao-20-11",
    dipLe: "TEACHERS_DAY",
    nhanDipLe: "20/11",
    moTaNgan:
      "Quà tặng học thuật tinh tế cùng bút ký, sổ da và thiệp chữ ký điện tử gửi lời cảm ơn chân thành.",
    khoaGiaoDien: "teachers_day",
    hieuUngDong: "confetti",
    mauChuDao: "#1E3A8A",
    bannerUrl: null,
    bannerDesktopUrl: null,
    bannerMobileUrl: null,
    ngayBatDau: null,
    ngayKetThuc: null,
    slug: "nha-giao-20-11",
  },
};

export function isThemeKey(value: unknown): value is ThemeKey {
  return (
    typeof value === "string" &&
    (THEME_KEYS as ReadonlyArray<string>).includes(value)
  );
}

export function isEffectType(value: unknown): value is EffectType {
  return (
    typeof value === "string" &&
    (EFFECT_TYPES as ReadonlyArray<string>).includes(value)
  );
}