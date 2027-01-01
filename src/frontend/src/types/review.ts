export interface ReviewPhoto {
  maAnh: number;
  url: string;
}

export interface ReviewItem {
  maDanhGia: number;
  maHopQua: number;
  soSao: number;
  nhanXet: string | null;
  ngayTao: string;
  ngayCapNhat: string | null;
  anh: ReviewPhoto[];
}

export interface ProductReviews {
  items: ReviewItem[];
  diemTrungBinh: number | null;
  soDanhGia: number;
  soDanhGiaThap: number;
}

export interface ManagedReview {
  danhGia: ReviewItem;
  biAn: boolean;
  lyDoKiemDuyet: string | null;
}

export interface ReviewRequest {
  soSao: number;
  nhanXet?: string | null;
}

export interface ModerationRequest {
  biAn: boolean;
  lyDo: string;
}

export interface ProductReviewsQueryParams {
  page?: number;
  limit?: number;
}