export interface PremiumStatus {
  conHieuLuc: boolean;
  hetHanLuc: string | null;
  giaGoi: number;
  soNgay: number;
  phiMoiHop: number;
  gioiHanYeuThich: number;
  maThietKeYeuThich: number[];
}

export interface PremiumCheckout {
  maGiaoDich: string;
  soTien: number;
  checkoutUrl: string;
  qrCode: string | null;
  hanThanhToan: string | null;
}