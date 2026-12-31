export interface CardTemplateResponse {
  maMauThiep: number;
  tenMauThiep: string;
  dipLe: string | null;
  goiPremium: boolean;
  phuPhiPremium: number;
  duLieuCanvasMau: unknown;
  anhXemTruocUrl: string | null;
  fontMacDinh: string | null;
}

export type MediaUploadFolder = "logo" | "signature" | "preview";

export interface MediaUploadResponse {
  url: string;
  publicId: string;
}

export interface DesignCreateRequest {
  maHopQua: number;
  maMauThiep: number;
  tenThietKe?: string | null;
  duLieuCanvas: Record<string, unknown>;
  urlLogo?: string | null;
  urlChuKy?: string | null;
  anhXemTruocUrl?: string | null;
  dungGoiPremium?: boolean;
  tenNguoiGui?: string | null;
  tenNguoiNhan?: string | null;
  loiChuc?: string | null;
  duongDanVideo?: string | null;
  nhacNenUrl?: string | null;
}

export interface DesignCreateResponse {
  maThietKe: number;
  phuPhiPremium: number;
  maQrDuyNhat: string | null;
  urlQr: string | null;
  qrImageBase64: string | null;
}

export interface DesignSummaryResponse {
  maThietKe: number;
  maHopQua: number;
  tenHopQua: string;
  maMauThiep: number;
  tenThietKe: string | null;
  anhXemTruocUrl: string | null;
  dungGoiPremium: boolean;
  phuPhiPremium: number;
  ngayCapNhat: string | null;
}

export interface GreetingDetailResponse {
  maDuyNhat: string;
  tenNguoiGui: string | null;
  tenNguoiNhan: string | null;
  loiChuc: string | null;
  duongDanVideo: string | null;
  nhacNenUrl: string | null;
  anhThiepUrl: string | null;
  daKichHoat: boolean;
}

export interface QrScanRequest {
  loaiThietBi?: string;
  userAgent?: string;
  quocGiaTinh?: string;
}

export interface QrScanResponse {
  recorded: boolean;
  nghiNgoSpam: boolean;
}