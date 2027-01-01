export interface SavedEventResponse {
  maSuKien: number;
  tenSuKien: string;
  loaiSuKien: string | null;
  ngayDienRa: string;
  nhacTruocSoNgay: number;
  ghiChu: string | null;
  trangThai: boolean;
}

export interface SavedEventCreateRequest {
  tenSuKien: string;
  loaiSuKien?: string | null;
  ngayDienRa: string;
  nhacTruocSoNgay: number;
  ghiChu?: string | null;
}

export interface SavedEventCreateResponse {
  maSuKien: number;
  trangThai: number;
}

export interface DeleteResponse {
  deleted: boolean;
}