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

export type ProductSortOption = "newest" | "price_asc" | "price_desc";

export interface ProductQueryParams {
  q?: string;
  category?: string;
  dipLe?: string;
  minPrice?: number;
  maxPrice?: number;
  customizable?: boolean;
  onSale?: boolean;
  sort?: ProductSortOption;
  page?: number;
  limit?: number;
}

export interface ProductPageResult {
  items: ProductSummaryResponse[];
  meta: PaginationMeta;
}