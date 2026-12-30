import type { ThemeKey } from "@/types/campaign";

export type AuthOrnamentVariant =
  | "knot"
  | "lantern"
  | "pine"
  | "blossom"
  | "default";

export interface AuthThemeConfig {
  themeKey: ThemeKey;
  badgeLabel: string;
  bgImage: string | null;
  panelImage: string | null;
  bgFallbackGradient: string;
  panelFallbackGradient: string;
  tagline: string;
  title: string;
  panelCaption: string;
  buttonGradient: string;
  buttonShadow: string;
  linkColorClass: string;
  focusRingClass: string;
  ornamentColor: string;
  ornamentVariant: AuthOrnamentVariant;
  hasEmbeddedText?: boolean;
}

export const AUTH_THEMES: Record<ThemeKey, AuthThemeConfig> = {
  tet: {
    themeKey: "tet",
    badgeLabel: "Chiến dịch Tết Nguyên Đán",
    bgImage: "/assets/auth/bg-tet.webp",
    panelImage: "/assets/auth/panel-tet.webp",
    bgFallbackGradient:
      "linear-gradient(135deg, #6B1111 0%, #991B1B 42%, #C2410C 74%, #FDE68A 100%)",
    panelFallbackGradient:
      "linear-gradient(160deg, #5C0F0F 0%, #991B1B 52%, #B45309 100%)",
    tagline: "Gói Trọn Thành Ý · Gửi Trao Tết Việt",
    title: "Combo Quà Tết B2B & Thiệp Chúc Mừng",
    panelCaption:
      "Hộp quà ép kim in logo doanh nghiệp, chiết khấu bậc 10/30/100 hộp và thiệp QR lời chúc đầu xuân.",
    buttonGradient: "linear-gradient(135deg, #B91C1C 0%, #7F1D1D 100%)",
    buttonShadow: "0 10px 24px -6px rgba(153, 27, 27, 0.45)",
    linkColorClass: "text-[#991B1B] hover:text-[#7F1D1D]",
    focusRingClass:
      "focus:border-[#991B1B] focus:ring-2 focus:ring-[#991B1B]/15",
    ornamentColor: "#991B1B",
    ornamentVariant: "knot",
    hasEmbeddedText: false,
  },
  mid_autumn: {
    themeKey: "mid_autumn",
    badgeLabel: "Chiến dịch Tết Trung Thu",
    bgImage: "/assets/auth/bg-mid-autumn.webp",
    panelImage: "/assets/auth/panel-mid-autumn.webp",
    bgFallbackGradient:
      "linear-gradient(135deg, #0F172A 0%, #1E293B 42%, #7C2D12 78%, #B45309 100%)",
    panelFallbackGradient:
      "linear-gradient(160deg, #0F172A 0%, #3B1D0E 55%, #9A3412 100%)",
    tagline: "Trọn Vị Trung Thu · Ấm Áp Tình Thân",
    title: "Combo Quà Trung Thu B2B & Thiệp Chúc Mừng",
    panelCaption:
      "Tuyển chọn bánh Trung thu nghệ nhân, trà Ô Long thượng hạng cùng thiệp video QR mang dấu ấn thương hiệu.",
    buttonGradient: "linear-gradient(135deg, #9A3412 0%, #7C2D12 55%, #5C1D0C 100%)",
    buttonShadow: "0 10px 24px -6px rgba(124, 45, 18, 0.45)",
    linkColorClass: "text-[#7C2D12] hover:text-[#5C1D0C]",
    focusRingClass:
      "focus:border-[#7C2D12] focus:ring-2 focus:ring-[#7C2D12]/15",
    ornamentColor: "#9A3412",
    ornamentVariant: "lantern",
    hasEmbeddedText: false,
  },
  noel: {
    themeKey: "noel",
    badgeLabel: "Chiến dịch Giáng Sinh",
    bgImage: "/assets/auth/bg-noel.webp",
    panelImage: "/assets/auth/panel-noel.webp",
    bgFallbackGradient:
      "linear-gradient(135deg, #0E3B21 0%, #14532D 45%, #881313 80%, #B91C1C 100%)",
    panelFallbackGradient:
      "linear-gradient(160deg, #0F3D22 0%, #14532D 52%, #991B1B 100%)",
    tagline: "Giáng Sinh An Lành · Gửi Trọn Yêu Thương",
    title: "Combo Quà Giáng Sinh B2B & Thiệp Chúc Mừng",
    panelCaption:
      "Bộ quà vang đỏ, sô-cô-la thủ công và thiệp chúc mừng mùa lễ hội thiết kế trực tiếp trên Canvas Studio.",
    buttonGradient: "linear-gradient(135deg, #DC2626 0%, #991B1B 100%)",
    buttonShadow: "0 10px 24px -6px rgba(185, 28, 28, 0.42)",
    linkColorClass: "text-[#14532D] hover:text-[#0F3D22]",
    focusRingClass:
      "focus:border-[#14532D] focus:ring-2 focus:ring-[#14532D]/15",
    ornamentColor: "#14532D",
    ornamentVariant: "pine",
    hasEmbeddedText: false,
  },
  default: {
    themeKey: "default",
    badgeLabel: "Quà Tặng Doanh Nghiệp B2B",
    bgImage: null,
    panelImage: null,
    bgFallbackGradient:
      "linear-gradient(135deg, var(--primary) 0%, color-mix(in srgb, var(--primary) 82%, var(--accent)) 62%, var(--accent) 100%)",
    panelFallbackGradient:
      "linear-gradient(160deg, var(--primary) 0%, color-mix(in srgb, var(--primary) 72%, #000000) 68%, color-mix(in srgb, var(--primary) 60%, var(--accent)) 100%)",
    tagline: "Tinh Tế Trong Từng Hộp Quà · Chuẩn Gu Doanh Nghiệp",
    title: "Giải Pháp Quà Tặng B2B & Cá Nhân Hóa Thiệp",
    panelCaption:
      "Đồng bộ nhận diện thương hiệu, xuất hóa đơn VAT điện tử và phân bổ giao nhiều địa chỉ qua file CSV.",
    buttonGradient:
      "linear-gradient(135deg, var(--primary) 0%, color-mix(in srgb, var(--primary) 78%, #000000) 100%)",
    buttonShadow: "0 10px 24px -6px rgba(30, 41, 59, 0.38)",
    linkColorClass: "text-primary hover:opacity-80",
    focusRingClass: "focus:border-primary focus:ring-2 focus:ring-primary/15",
    ornamentColor: "var(--accent)",
    ornamentVariant: "default",
    hasEmbeddedText: false,
  },
  womens_day: {
    themeKey: "womens_day",
    badgeLabel: "Chiến dịch Quốc Tế Phụ Nữ 8/3",
    bgImage: null,
    panelImage: null,
    bgFallbackGradient:
      "linear-gradient(135deg, var(--primary) 0%, color-mix(in srgb, var(--primary) 72%, var(--accent)) 58%, var(--accent) 100%)",
    panelFallbackGradient:
      "linear-gradient(160deg, color-mix(in srgb, var(--primary) 85%, #000000) 0%, var(--primary) 58%, color-mix(in srgb, var(--primary) 55%, var(--accent)) 100%)",
    tagline: "Tôn Vinh Phái Đẹp · Gửi Trọn Trân Quý",
    title: "Combo Quà 8/3 B2B & Thiệp Hoa Hồng",
    panelCaption:
      "Hộp quà trà thảo mộc, tinh dầu và hoa hồng cao cấp kèm thiệp lời chúc cá nhân hóa cho đối tác & nhân sự nữ.",
    buttonGradient:
      "linear-gradient(135deg, var(--primary) 0%, color-mix(in srgb, var(--primary) 74%, #000000) 100%)",
    buttonShadow: "0 10px 24px -6px rgba(157, 23, 77, 0.4)",
    linkColorClass: "text-primary hover:opacity-80",
    focusRingClass: "focus:border-primary focus:ring-2 focus:ring-primary/15",
    ornamentColor: "var(--primary)",
    ornamentVariant: "blossom",
    hasEmbeddedText: false,
  },
  teachers_day: {
    themeKey: "teachers_day",
    badgeLabel: "Chiến dịch Ngày Nhà Giáo 20/11",
    bgImage: null,
    panelImage: null,
    bgFallbackGradient:
      "linear-gradient(135deg, var(--primary) 0%, color-mix(in srgb, var(--primary) 78%, var(--accent)) 64%, var(--accent) 100%)",
    panelFallbackGradient:
      "linear-gradient(160deg, color-mix(in srgb, var(--primary) 82%, #000000) 0%, var(--primary) 58%, color-mix(in srgb, var(--primary) 65%, var(--accent)) 100%)",
    tagline: "Tôn Sư Trọng Đạo · Tri Ân Người Dẫn Đường",
    title: "Combo Quà 20/11 & Thiệp Chữ Ký Điện Tử",
    panelCaption:
      "Set quà sổ da, bút ký và trà thượng hạng kết hợp thiệp chữ ký tay điện tử trang trọng, tinh tế.",
    buttonGradient:
      "linear-gradient(135deg, var(--primary) 0%, color-mix(in srgb, var(--primary) 75%, #000000) 100%)",
    buttonShadow: "0 10px 24px -6px rgba(30, 58, 138, 0.4)",
    linkColorClass: "text-primary hover:opacity-80",
    focusRingClass: "focus:border-primary focus:ring-2 focus:ring-primary/15",
    ornamentColor: "var(--accent)",
    ornamentVariant: "default",
    hasEmbeddedText: false,
  },
};

export function getAuthThemeConfig(themeKey: ThemeKey): AuthThemeConfig {
  return AUTH_THEMES[themeKey] ?? AUTH_THEMES.default;
}