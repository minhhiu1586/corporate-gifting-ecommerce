export type TrackingEventType =
  | "page_view"
  | "product_view"
  | "open_editor"
  | "add_to_cart"
  | "begin_checkout"
  | "purchase";

export type TrackingDeviceType = "desktop" | "mobile" | "tablet";

export interface EventTrackRequest {
  maPhien: string;
  loaiSuKien: TrackingEventType;
  duongDanTrang: string;
  maDoiTuong?: number | null;
  utmSource?: string | null;
  utmMedium?: string | null;
  utmCampaign?: string | null;
  loaiThietBi?: TrackingDeviceType;
}

export interface EventTrackResponse {
  tracked: boolean;
}