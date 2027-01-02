export interface CartItemDto {
  maMucGioHang: number;
  maHopQua: number;
  tenHopQua: string;
  duongDanSlug: string;
  anhDaiDienUrl: string | null;
  maThietKe: number | null;
  tenThietKe: string | null;
  soLuong: number;
  tonKho: number;
  donGia: number;
  phanTramGiam: number;
  phuPhiPremium: number;
  thanhTien: number;
}

export interface CartResponse {
  items: CartItemDto[];
  tongSoLuong: number;
  tamTinh: number;
  giamTheoSoLuong: number;
  tongPhuPhiPremium: number;
  mienPhiPremium: boolean;
  tongTamTinhThanhToan: number;
}

export interface CartItemAddRequest {
  maHopQua: number;
  maThietKe?: number | null;
  soLuong: number;
}

export interface CartItemMutationResponse {
  maMucGioHang: number;
  tongSoLuongGio: number;
}

export interface CartItemUpdateRequest {
  soLuong: number;
}

export interface CartItemUpdateResponse {
  capNhatThanhCong: boolean;
  tongTienMoi: number;
}

export interface DeleteResponse {
  deleted: boolean;
}

export interface VoucherValidateRequest {
  maCode: string;
}

export interface VoucherValidateResponse {
  hopLe: boolean;
  soTienGiam: number;
  thongBao: string;
}

export interface AvailableVoucherResponse {
  maCode: string;
  moTa: string | null;
  loaiGiam: string;
  giaTriGiam: number;
  giamToiDa: number | null;
  donToiThieu: number;
  ngayHetHan: string;
  soLuotConLai: number;
}
