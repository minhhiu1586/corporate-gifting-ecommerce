import type { ThemeKey } from "@/types/campaign";

export const seasons: Record<ThemeKey, {label: string; title: string; photo: string}> = {
  default: {label: "Quà tặng doanh nghiệp", title: "Trao quà, gửi lời cảm ơn", photo: "gifts"},
  tet: {label: "Quà Tết", title: "Hộp quà đón xuân", photo: "festive"},
  noel: {label: "Giáng sinh", title: "Quà dưới cây thông", photo: "christmas"},
  womens_day: {label: "Ngày 8 tháng 3", title: "Gửi tặng người bạn quý", photo: "flowers"},
  mid_autumn: {label: "Trung thu", title: "Trà ngon cho đêm rằm", photo: "tea"},
  teachers_day: {label: "Ngày 20 tháng 11", title: "Thay lời cảm ơn thầy cô", photo: "thanks"},
};
