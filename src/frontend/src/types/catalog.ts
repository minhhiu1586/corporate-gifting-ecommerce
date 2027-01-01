export type RecipientGroup =
  | "BAN_BE"
  | "CAP_TREN"
  | "DOI_TAC"
  | "GIA_DINH"
  | "KHACH_HANG"
  | "NGUOI_YEU"
  | "NHAN_VIEN"
  | "THAY_CO";

export const RECIPIENT_GROUP_LABELS: Record<RecipientGroup, string> = {
  BAN_BE: "Bạn bè",
  CAP_TREN: "Cấp trên",
  DOI_TAC: "Đối tác",
  GIA_DINH: "Gia đình",
  KHACH_HANG: "Khách hàng",
  NGUOI_YEU: "Người yêu",
  NHAN_VIEN: "Nhân viên",
  THAY_CO: "Thầy cô",
};

export interface CategoryResponse {
  maDanhMuc: number;
  tenDanhMuc: string;
  duongDanSlug: string;
  dipLe: string | null;
  moTa: string | null;
  anhBiaUrl: string | null;
  thuTuHienThi: number | null;
}

export interface ProductSummaryResponse {
  maHopQua: number;
  maSku: string;
  tenHopQua: string;
  duongDanSlug: string;
  moTaNgan: string | null;
  giaCoBan: number;
  giaNiemYet: number | null;
  tonKho: number;
  trongLuongGram: number | null;
  choPhepCaNhanHoa: boolean;
  anhDaiDienUrl: string | null;
  trangThai: string;
  maDanhMuc: number | null;
  tenDanhMuc: string | null;
  danhMucSlug: string | null;
  dipLe: string | null;
}

export interface ProductListResponse {
  items: ProductSummaryResponse[];
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface QuantityDiscountDto {
  minQty: number;
  percent: number;
}

export interface ProductDetailResponse {
  hopQua: ProductSummaryResponse;
  moTaChiTiet: string | null;
  thanhPhanCombo: unknown;
  chietKhauSoLuong: QuantityDiscountDto[];
  doiTuongNhan: string[];
}

export interface GiftRecommendation {
  maHopQua: number;
  tenHopQua: string;
  duongDanSlug: string;
  anhDaiDienUrl: string | null;
  soLuong: number;
  donGia: number;
  phanTramGiam: number;
  giamTheoSoLuong: number;
  tongPhuPhiPremium: number;
  tongDuKien: number;
  diemTrungBinh: number | null;
  soDanhGia: number;
  lyDo: string;
}

export interface GiftRecommendationParams {
  soLuong: number;
  nganSach: number;
  dipLe?: string;
  canLogo?: boolean;
  doiTuongNhan?: RecipientGroup;
}

export type ProductSortOption = "newest" | "price_asc" | "price_desc";

export interface ProductQueryParams {
  q?: string;
  category?: string;
  dipLe?: string;
  minPrice?: number;
  maxPrice?: number;
  customizable?: boolean;
  sort?: ProductSortOption;
  page?: number;
  limit?: number;
}

export interface ProductPageResult {
  items: ProductSummaryResponse[];
  meta: PaginationMeta;
}