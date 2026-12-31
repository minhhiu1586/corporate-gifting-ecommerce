export interface ProvinceResponse {
  maTinh: string;
  tenTinh: string;
}

export interface WardResponse {
  maPhuongXa: string;
  tenPhuongXa: string;
}

export interface AddressRequest {
  tenDiaChi?: string | null;
  tenNguoiNhan: string;
  sdtNguoiNhan: string;
  diaChiChiTiet: string;
  maTinh: string;
  maPhuongXa: string;
  viDo: number;
  kinhDo: number;
}

export interface AddressResponse {
  maDiaChi: number;
  tenDiaChi: string | null;
  tenNguoiNhan: string;
  sdtNguoiNhan: string;
  diaChiChiTiet: string;
  maTinh: string;
  tenTinh: string;
  maPhuongXa: string;
  tenPhuongXa: string;
  viDo: number;
  kinhDo: number;
  macDinh: boolean;
}