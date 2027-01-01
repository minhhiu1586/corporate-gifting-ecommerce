import type { GiftRecommendation, RecipientGroup } from "@/types/catalog";

export interface ChatCriteria {
  intent: string | null;
  soLuong: number | null;
  nganSach: number | null;
  canLogo: boolean | null;
  dipLe: string | null;
  doiTuongNhan: RecipientGroup | null;
}

export interface ChatQuestion {
  cauHoi: string;
  maPhien?: string | null;
}

export interface ChatAnswer {
  maPhien: string;
  tieuChi: ChatCriteria | null;
  traLoi: string;
  goiY: GiftRecommendation[];
}