"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2 } from "lucide-react";
import { DevThemeSwitcher } from "@/components/seasonal/DevThemeSwitcher";
import {
  getAuthThemeConfig,
  type AuthOrnamentVariant,
} from "@/config/auth-themes";
import { useTheme } from "@/contexts/ThemeContext";

interface AuthShellProps {
  title?: string;
  description?: string;
  backHref?: string;
  backLabel?: string;
  children: ReactNode;
}

function BrandLotusGiftLogo() {
  return (
    <svg
      width="38"
      height="38"
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect width="40" height="40" rx="12" fill="var(--primary)" />
      {/* Cánh hoa sen cách điệu kết hợp nắp hộp quà */}
      <path
        d="M20 8.5C22.2 11.4 23.2 14.3 22.7 17H17.3C16.8 14.3 17.8 11.4 20 8.5Z"
        fill="var(--accent)"
      />
      <path
        d="M12.5 13C15.1 13.4 16.9 14.9 17.4 17H13.4C12.3 16 12 14.5 12.5 13Z"
        fill="var(--accent)"
        fillOpacity="0.85"
      />
      <path
        d="M27.5 13C24.9 13.4 23.1 14.9 22.6 17H26.6C27.7 16 28 14.5 27.5 13Z"
        fill="var(--accent)"
        fillOpacity="0.85"
      />
      <rect x="11" y="18.2" width="18" height="3.2" rx="1.2" fill="#FFFFFF" />
      <path
        d="M12.6 22.4H27.4V29.2C27.4 30.3 26.5 31.2 25.4 31.2H14.6C13.5 31.2 12.6 30.3 12.6 29.2V22.4Z"
        fill="#FFFFFF"
        fillOpacity="0.94"
      />
      <rect x="19" y="18.2" width="2" height="13" fill="var(--accent)" />
    </svg>
  );
}

function BottomOrnament({
  variant,
  color,
}: {
  variant: AuthOrnamentVariant;
  color: string;
}) {
  const renderCenterGlyph = () => {
    if (variant === "pine") {
      return (
        <svg
          width="24"
          height="18"
          viewBox="0 0 24 18"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M12 2L17 8.5H14.2L18.5 14H5.5L9.8 8.5H7L12 2Z"
            stroke={color}
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <line
            x1="12"
            y1="14"
            x2="12"
            y2="17"
            stroke={color}
            strokeWidth="1.4"
            strokeLinecap="round"
          />
        </svg>
      );
    }

    if (variant === "lantern") {
      return (
        <svg
          width="22"
          height="18"
          viewBox="0 0 22 18"
          fill="none"
          aria-hidden="true"
        >
          <ellipse
            cx="11"
            cy="9"
            rx="5.5"
            ry="6"
            stroke={color}
            strokeWidth="1.4"
          />
          <line x1="11" y1="3" x2="11" y2="15" stroke={color} strokeWidth="1.2" />
          <line x1="8.5" y1="2.2" x2="13.5" y2="2.2" stroke={color} strokeWidth="1.4" strokeLinecap="round" />
          <line x1="8.5" y1="15.8" x2="13.5" y2="15.8" stroke={color} strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      );
    }

    if (variant === "blossom") {
      return (
        <svg
          width="22"
          height="18"
          viewBox="0 0 22 18"
          fill="none"
          aria-hidden="true"
        >
          <circle cx="11" cy="9" r="2" fill={color} />
          <circle cx="11" cy="4.5" r="2.2" stroke={color} strokeWidth="1.2" />
          <circle cx="15.2" cy="7.6" r="2.2" stroke={color} strokeWidth="1.2" />
          <circle cx="13.6" cy="12.6" r="2.2" stroke={color} strokeWidth="1.2" />
          <circle cx="8.4" cy="12.6" r="2.2" stroke={color} strokeWidth="1.2" />
          <circle cx="6.8" cy="7.6" r="2.2" stroke={color} strokeWidth="1.2" />
        </svg>
      );
    }

    if (variant === "knot") {
      // Nút thắt đồng tâm mảnh mang âm hưởng Tết cổ truyền
      return (
        <svg
          width="24"
          height="18"
          viewBox="0 0 24 18"
          fill="none"
          aria-hidden="true"
        >
          <rect
            x="12"
            y="2.5"
            width="9.2"
            height="9.2"
            rx="1.8"
            transform="rotate(45 12 2.5)"
            stroke={color}
            strokeWidth="1.4"
          />
          <rect
            x="12"
            y="5.6"
            width="4.8"
            height="4.8"
            rx="1"
            transform="rotate(45 12 5.6)"
            fill={color}
            fillOpacity="0.85"
          />
        </svg>
      );
    }

    return (
      <svg
        width="20"
        height="16"
        viewBox="0 0 20 16"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M10 2L13 8L10 14L7 8L10 2Z"
          stroke={color}
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
      </svg>
    );
  };

  return (
    <div
      aria-hidden="true"
      className="mt-7 flex items-center justify-center gap-3 opacity-80"
    >
      <span
        className="h-px flex-1"
        style={{
          background: `linear-gradient(to right, transparent, ${color})`,
          opacity: 0.35,
        }}
      />
      {renderCenterGlyph()}
      <span
        className="h-px flex-1"
        style={{
          background: `linear-gradient(to left, transparent, ${color})`,
          opacity: 0.35,
        }}
      />
    </div>
  );
}

export function AuthShell({
  title = "Đăng nhập hệ thống",
  description = "Đăng nhập để thiết kế thiệp, đặt combo B2B và theo dõi đơn hàng.",
  backHref = "/",
  backLabel = "Về trang chủ",
  children,
}: AuthShellProps) {
  const { themeKey } = useTheme();
  const config = getAuthThemeConfig(themeKey);

  // Theo dõi từng URL ảnh lỗi để tự ẩn gọn gàng khi chuyển theme hoặc chưa chép file ảnh
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const markImageFailed = (src: string) => {
    setFailedImages((prev) => {
      if (prev[src]) {
        return prev;
      }
      return { ...prev, [src]: true };
    });
  };

  const showBgImage = Boolean(config.bgImage && !failedImages[config.bgImage]);
  const showPanelImage = Boolean(
    config.panelImage && !failedImages[config.panelImage]
  );

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden p-4 sm:p-6">
      {/* Lớp nền toàn màn hình: fallback CSS gradient + ảnh nền có xử lý onError */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 transition-all duration-300"
        style={{ backgroundImage: config.bgFallbackGradient }}
      >
        {showBgImage && config.bgImage ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={config.bgImage}
            alt=""
            onError={() => markImageFailed(config.bgImage as string)}
            className="h-full w-full object-cover"
          />
        ) : null}
        <div className="absolute inset-0 bg-black/25 backdrop-blur-[2px]" />
      </div>

      {/* Thẻ trung tâm chia 2 cột (Split-screen card) */}
      <main className="relative z-10 grid w-full max-w-[960px] grid-cols-1 overflow-hidden rounded-2xl border border-white/40 bg-white shadow-2xl md:grid-cols-2">
        {/* Cột trái: Khu vực Form */}
        <section className="flex flex-col justify-between bg-white p-7 sm:p-10">
          <div>
            {/* Liên kết quay lại Storefront */}
            <div className="mb-6">
              <Link
                href={backHref}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 transition hover:text-slate-900"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{backLabel}</span>
              </Link>
            </div>

            {/* Logo thương hiệu */}
            <div className="mb-6 flex flex-col items-center text-center">
              <Link
                href="/"
                className="inline-flex items-center gap-2.5 focus:outline-none"
              >
                <BrandLotusGiftLogo />
                <div className="text-left leading-tight">
                  <span className="block text-base font-bold tracking-wider text-slate-900 uppercase">
                    Quà Tặng Việt
                  </span>
                  <span className="block text-[11px] font-medium text-slate-500">
                    Quà Doanh Nghiệp &amp; Cá Nhân Hóa
                  </span>
                </div>
              </Link>

              <h1 className="mt-5 font-serif text-2xl font-bold tracking-tight text-slate-900 sm:text-[26px]">
                {title}
              </h1>
              <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-slate-600">
                {description}
              </p>
            </div>

            {/* Nội dung Form */}
            {children}
          </div>

          {/* Đường kẻ trang trí cuối cột trái */}
          <BottomOrnament
            variant={config.ornamentVariant}
            color={config.ornamentColor}
          />
        </section>

        {/* Cột phải: Visual Panel theo Seasonal Theme */}
        <aside
          aria-label={config.title}
          className="relative hidden min-h-[540px] flex-col justify-between overflow-hidden md:flex"
          style={{ backgroundImage: config.panelFallbackGradient }}
        >
          {showPanelImage && config.panelImage ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={config.panelImage}
              alt={config.title}
              onError={() => markImageFailed(config.panelImage as string)}
              className="absolute inset-0 h-full w-full object-cover"
            />
          ) : (
            /* Họa tiết ánh sáng mềm khi đang hiển thị fallback gradient */
            <div aria-hidden="true" className="pointer-events-none absolute inset-0">
              <div className="absolute -top-16 -right-16 h-64 w-64 rounded-full bg-amber-200/20 blur-3xl" />
              <div className="absolute -bottom-20 -left-16 h-72 w-72 rounded-full bg-white/10 blur-3xl" />
              <div className="absolute inset-6 rounded-xl border border-amber-100/20" />
            </div>
          )}

          {/* Khi hasEmbeddedText === false: hiện lớp phủ tối nhẹ ở nửa trên + tagline & title font-serif vàng kem */}
          {!config.hasEmbeddedText ? (
            <>
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/70 via-black/30 to-black/55"
              />

              <div className="relative z-10 p-8 lg:p-10">
                <span className="inline-flex items-center rounded-full border border-amber-200/45 bg-black/30 px-3 py-1 text-[11px] font-semibold tracking-wider text-amber-100 uppercase backdrop-blur-xs">
                  {config.badgeLabel}
                </span>

                <p className="mt-5 font-serif text-xs font-semibold tracking-[0.14em] text-[#FDE68A] uppercase">
                  {config.tagline}
                </p>

                <h2 className="mt-2.5 font-serif text-2xl leading-snug font-bold text-[#FEF3C7] drop-shadow-xs lg:text-[28px]">
                  {config.title}
                </h2>

                <p className="mt-3 max-w-sm text-sm leading-relaxed text-amber-50/90">
                  {config.panelCaption}
                </p>
              </div>

              <div className="relative z-10 p-8 pt-0 lg:p-10 lg:pt-0">
                <div className="space-y-2 rounded-xl border border-white/15 bg-black/30 p-4 text-xs text-amber-50/95 backdrop-blur-xs">
                  <div className="flex items-center gap-2">
                    <CheckCircle2
                      className="h-4 w-4 shrink-0 text-[#FDE68A]"
                      aria-hidden="true"
                    />
                    <span>Chiết khấu B2B tự động theo bậc 10 · 30 · 100 hộp</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2
                      className="h-4 w-4 shrink-0 text-[#FDE68A]"
                      aria-hidden="true"
                    />
                    <span>Thiết kế thiệp logo, chữ ký điện tử &amp; QR video</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2
                      className="h-4 w-4 shrink-0 text-[#FDE68A]"
                      aria-hidden="true"
                    />
                    <span>Hỗ trợ xuất hóa đơn VAT &amp; giao nhiều địa chỉ CSV</span>
                  </div>
                </div>
              </div>
            </>
          ) : null}
        </aside>
      </main>

      {/* Công cụ chuyển nhanh 6 Seasonal Theme (chỉ hiện trong môi trường development) */}
      {process.env.NODE_ENV === "development" ? <DevThemeSwitcher /> : null}
    </div>
  );
}