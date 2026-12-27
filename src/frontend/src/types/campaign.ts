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

export interface ActiveCampaign {
  tenChienDich: string;
  khoaGiaoDien: ThemeKey;
  hieuUngDong: EffectType;
  mauChuDao: string;
  bannerUrl: string | null;
}

export interface SeasonalPreset extends ActiveCampaign {
  nhanDipLe: string;
  moTaNgan: string;
  slug: string;
}

export const SEASONAL_PRESETS: Record<ThemeKey, SeasonalPreset> = {
  default: {
    tenChienDich: "Quà Tặng Doanh Nghiệp Chuẩn Gu",
    nhanDipLe: "Tiêu chuẩn B2B",
    moTaNgan:
      "Bộ giải pháp hộp quà doanh nghiệp chiết khấu theo bậc 10/30/100 hộp, cá nhân hóa thiệp QR và giao nhiều địa chỉ.",
    khoaGiaoDien: "default",
    hieuUngDong: "none",
    mauChuDao: "#1E293B",
    bannerUrl: null,
    slug: "doanh-nghiep",
  },
  tet: {
    tenChienDich: "Tết Đoàn Viên 2027 — Hộp Quà Xuân Doanh Nghiệp",
    nhanDipLe: "Tết Nguyên Đán",
    moTaNgan:
      "Tuyển chọn đặc sản vùng miền, trà Ô Long thượng hạng kèm thiệp ép kim in logo công ty và QR lời chúc.",
    khoaGiaoDien: "tet",
    hieuUngDong: "blossom",
    mauChuDao: "#991B1B",
    bannerUrl: null,
    slug: "tet-2027",
  },
  noel: {
    tenChienDich: "Giáng Sinh An Lành — Gửi Trao Ấm Áp Cuối Năm",
    nhanDipLe: "Giáng sinh",
    moTaNgan:
      "Bộ quà Noel phong cách châu Âu với rượu vang, sô-cô-la thủ công và thiệp chúc mừng thiết kế riêng trên Canvas Studio.",
    khoaGiaoDien: "noel",
    hieuUngDong: "snow",
    mauChuDao: "#14532D",
    bannerUrl: null,
    slug: "noel-2026",
  },
  womens_day: {
    tenChienDich: "Quốc Tế Phụ Nữ 8/3 — Tôn Vinh Phái Đẹp",
    nhanDipLe: "8/3",
    moTaNgan:
      "Set quà hoa hồng, trà thảo mộc và tinh dầu cao cấp dành tặng đối tác, khách hàng và nhân sự nữ.",
    khoaGiaoDien: "womens_day",
    hieuUngDong: "blossom",
    mauChuDao: "#9D174D",
    bannerUrl: null,
    slug: "womens-day-8-3",
  },
  mid_autumn: {
    tenChienDich: "Trung Thu Trăng Vàng — Gắn Kết Thâm Giao",
    nhanDipLe: "Trung thu",
    moTaNgan:
      "Hộp bánh Trung thu nghệ nhân kèm trà sen và thiệp điện tử video QR mang dấu ấn thương hiệu riêng.",
    khoaGiaoDien: "mid_autumn",
    hieuUngDong: "lantern",
    mauChuDao: "#7C2D12",
    bannerUrl: null,
    slug: "trung-thu",
  },
  teachers_day: {
    tenChienDich: "Tri Ân Ngày Nhà Giáo 20/11 — Tôn Sư Trọng Đạo",
    nhanDipLe: "20/11",
    moTaNgan:
      "Quà tặng học thuật tinh tế cùng bút ký, sổ da và thiệp chữ ký điện tử gửi lời cảm ơn chân thành.",
    khoaGiaoDien: "teachers_day",
    hieuUngDong: "confetti",
    mauChuDao: "#1E3A8A",
    bannerUrl: null,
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