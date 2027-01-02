import type { CartResponse, VoucherValidateResponse } from "@/types/cart";

// Shipping
export interface ShipmentQuoteItemRequest {
  tinhThanh: string;
  viDo: number;
  kinhDo: number;
  soHopGiao: number;
}

export interface ShippingQuoteRequest {
  shipments: ShipmentQuoteItemRequest[];
}

export interface ShipmentFeeDetail {
  tinhThanh: string;
  soHopGiao: number;
  khoangCachKm: number;
  phiVanChuyen: number;
}

export interface ShippingQuoteResponse {
  chiTietPhi: ShipmentFeeDetail[];
  tongPhiShip: number;
}

// Bản nháp đặt hàng 12h
export interface ShipmentLineRequest {
  maMucGioHang: number;
  soLuong: number;
}

export interface DraftShipment {
  emailNhanThiep?: string | null;
  tenNguoiNhan?: string | null;
  sdtNguoiNhan?: string | null;
  diaChiChiTiet?: string | null;
  maTinh?: string | null;
  maPhuongXa?: string | null;
  tinhThanh?: string | null;
  phuongXa?: string | null;
  quanHuyen?: string | null;
  viDo?: number | null;
  kinhDo?: number | null;
  soHopGiao?: number | null;
  phanBo?: ShipmentLineRequest[] | null;
}

export interface CheckoutDraftData {
  emailHoaDon?: string | null;
  shipments: DraftShipment[];
  maVoucher?: string | null;
  xuatHoaDonVat?: boolean | null;
  tenCongTyVat?: string | null;
  maSoThueVat?: string | null;
}

export interface DraftReview {
  gioHang: CartResponse | null;
  gioHangThayDoi: boolean;
  canPhanBoLai: boolean;
  loiTonKho: string[];
  voucher: VoucherValidateResponse | null;
  phiGiaoHang: ShippingQuoteResponse | null;
}

export interface DraftResponse {
  coBanNhap: boolean;
  phienBan?: string | null;
  ngayCapNhat?: string | null;
  hetHanLuc?: string | null;
  duLieu?: CheckoutDraftData | null;
  kiemTra?: DraftReview | null;
}

export interface SaveDraftRequest {
  phienBan?: string | null;
  duLieu: CheckoutDraftData;
}

// Đơn hàng & Thanh toán PayOS
export interface GreetingQrDto {
  maQrDuyNhat: string;
  urlQr: string;
  qrImageBase64: string;
}

export interface OrderShipmentRequest {
  emailNhanThiep?: string | null;
  tenNguoiNhan: string;
  sdtNguoiNhan: string;
  diaChiChiTiet: string;
  phuongXa?: string | null;
  quanHuyen?: string | null;
  tinhThanh: string;
  viDo: number;
  kinhDo: number;
  soHopGiao: number;
  phanBo?: ShipmentLineRequest[] | null;
}

export interface OrderCreateRequest {
  emailHoaDon?: string | null;
  shipments: OrderShipmentRequest[];
  maVoucher?: string | null;
  xuatHoaDonVat?: boolean;
  tenCongTyVat?: string | null;
  maSoThueVat?: string | null;
  nguonUtm?: string | null;
  tongThanhToanDaXem: number;
}

export interface OrderCreateResponse {
  maDonHang: number;
  soDonHang: string;
  trangThai: string;
  tongThanhToan: number;
}

export interface OrderSummaryResponse {
  maDonHang: number;
  soDonHang: string;
  tongThanhToan: number;
  trangThai: string;
  ngayTao: string;
}

export interface OrderListResponse {
  items: OrderSummaryResponse[];
}

export interface OrderListPaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface OrderListQueryParams {
  status?: string;
  page?: number;
  limit?: number;
}

export interface ShipmentLineDetail {
  maDongDon: number;
  soLuong: number;
}

export interface OrderItemDetailDto {
  maDongDon: number;
  maHopQua: number;
  maThietKe: number | null;
  tenHopQuaLucDat: string;
  soLuong: number;
  donGia: number;
  phanTramGiam: number;
  phuPhiPremium: number;
  thanhTien: number;
  qrLoiChuc: GreetingQrDto | null;
}

export interface OrderShipmentDetailDto {
  maDiemGiao: number;
  tenNguoiNhan: string;
  sdtNguoiNhan: string;
  diaChiChiTiet: string;
  phuongXa: string | null;
  quanHuyen: string | null;
  tinhThanh: string;
  khoangCachKm: number;
  soHopGiao: number;
  phiVanChuyen: number;
  maVanDon: string | null;
  trangThaiGiao: string;
  phanBo: ShipmentLineDetail[];
}

export interface OrderPaymentSummaryDto {
  congThanhToan: string;
  maGiaoDich: string | null;
  soTien: number;
  trangThai: string;
  maXacThucPdf: string | null;
  thoiDiemThanhToan: string | null;
}

export interface OrderDetailResponse {
  maDonHang: number;
  soDonHang: string;
  trangThai: string;
  tamTinh: number;
  giamTheoSoLuong: number;
  giamVoucher: number;
  tongPhuPhiPremium: number;
  mienPhiPremium: boolean;
  tongPhiShip: number;
  tongThanhToan: number;
  xuatHoaDonVat: boolean;
  tenCongTyVat: string | null;
  maSoThueVat: string | null;
  lyDoHuy: string | null;
  ngayTao: string;
  choPhepTuHuy: boolean;
  items: OrderItemDetailDto[];
  shipments: OrderShipmentDetailDto[];
  thanhToan: OrderPaymentSummaryDto | null;
}

export interface OrderCancelRequest {
  lyDoHuy: string;
}

export interface OrderCancelResponse {
  soDonHang: string;
  trangThai: string;
}

export interface PayOsCreateRequest {
  soDonHang: string;
}

export interface PayOsCreateResponse {
  checkoutUrl: string;
  qrCode: string | null;
  maGiaoDich: string;
  soTien: number;
  tenChuTaiKhoan?: string | null;
}