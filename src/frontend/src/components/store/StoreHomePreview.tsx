"use client";

import { StoreLink as Link } from "@/components/layout/StoreLink";
import {
  ArrowRight,
  Building2,
  FileSpreadsheet,
  Gift,
  LogIn,
  Palette,
  ShieldCheck,
  Sparkles,
  UserPlus,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useTheme } from "@/contexts/ThemeContext";
import { SEASONAL_PRESETS } from "@/types/campaign";
import { VAI_TRO } from "@/types/auth";

export function StoreHomePreview() {
  const { campaign, themeKey, effectType, effectEnabled, isLoadingCampaign } =
    useTheme();
  const { user, isLoading: isAuthLoading, isAuthenticated } = useAuth();

  const preset = SEASONAL_PRESETS[themeKey];
  // Đảm bảo độ tương phản WCAG AA trên nền --accent (riêng noel #DC2626 dùng chữ trắng)
  const accentButtonTextClass =
    themeKey === "noel" ? "text-white" : "text-ink";

  return (
    <div className="mx-auto max-w-7xl space-y-10 px-4 py-8 sm:px-6 lg:px-8">
      {/* Hero Banner động đổi màu theo --primary / --accent */}
      <section className="relative overflow-hidden rounded-3xl border border-border bg-primary px-6 py-10 text-white shadow-sm sm:px-10 sm:py-14">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 -right-20 h-64 w-64 rounded-full bg-accent/25 blur-3xl"
        />

        <div className="relative max-w-3xl space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-accent bg-white/10 px-3 py-1 text-xs font-semibold text-white">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {isLoadingCampaign
                  ? "Đang đồng bộ chiến dịch..."
                  : `Chiến dịch: ${preset.nhanDipLe}`}
              </span>
            </span>
            <span className="inline-flex items-center rounded-full border border-white/25 bg-white/10 px-3 py-1 font-mono text-xs text-white/90">
              data-theme=&quot;{themeKey}&quot; | effect=&quot;
              {effectEnabled ? effectType : "off"}&quot;
            </span>
          </div>

          <h1 className="font-serif text-3xl leading-tight font-bold sm:text-4xl lg:text-5xl">
            {campaign.tenChienDich}
          </h1>

          <p className="max-w-2xl text-sm leading-relaxed text-white/90 sm:text-base">
            {preset.moTaNgan}
          </p>

          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              href="/products"
              className={`inline-flex items-center gap-2 rounded-xl bg-accent px-5 py-3 text-sm font-bold shadow-sm transition hover:opacity-95 ${accentButtonTextClass}`}
            >
              <Gift className="h-4 w-4" />
              <span>Khám phá bộ sưu tập</span>
              <ArrowRight className="h-4 w-4" />
            </Link>

            <Link
              href="/studio"
              className="inline-flex items-center gap-2 rounded-xl border border-white/35 bg-white/10 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/20"
            >
              <Palette className="h-4 w-4" />
              <span>Thiết kế thiệp tại Canvas Studio</span>
            </Link>
          </div>
        </div>
      </section>

      {/* Quy trình đặt quà B2B (neo #b2b-process từ Header) */}
      <section id="b2b-process" className="scroll-mt-24 space-y-4">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-primary">
              Giải pháp doanh nghiệp
            </p>
            <h2 className="text-2xl font-bold text-ink">
              Quy trình đặt quà B2B trong 3 bước
            </h2>
          </div>
          <p className="text-sm text-muted-foreground">
            Chiết khấu theo bậc 10 / 30 / 100 hộp & xuất hóa đơn VAT
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <article className="rounded-2xl border border-border bg-surface p-5 shadow-sm">
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl border border-accent bg-page text-primary">
              <Gift className="h-5 w-5" />
            </div>
            <h3 className="text-base font-bold text-ink">
              1. Chọn combo & bậc giá B2B
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
              Tự động áp dụng chiết khấu khi đặt từ 10, 30 hoặc 100 hộp và miễn
              phí phụ phí Premium Studio cho đơn từ 10.000.000đ.
            </p>
          </article>

          <article className="rounded-2xl border border-border bg-surface p-5 shadow-sm">
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl border border-accent bg-page text-primary">
              <Palette className="h-5 w-5" />
            </div>
            <h3 className="text-base font-bold text-ink">
              2. Cá nhân hóa thiệp & mã QR
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
              Chèn logo công ty, ký chữ ký điện tử nền trong suốt, chọn 7 font
              tiếng Việt và đính kèm video lời chúc qua QR.
            </p>
          </article>

          <article className="rounded-2xl border border-border bg-surface p-5 shadow-sm">
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl border border-accent bg-page text-primary">
              <FileSpreadsheet className="h-5 w-5" />
            </div>
            <h3 className="text-base font-bold text-ink">
              3. Upload CSV giao nhiều điểm
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
              Phân bổ số hộp cho từng đối tác/chi nhánh, tính phí giao hàng tự
              động trên bản đồ Leaflet và thanh toán PayOS.
            </p>
          </article>
        </div>
      </section>

      {/* Khối nhỏ kiểm chứng trạng thái phiên Auth */}
      <section className="rounded-2xl border border-border bg-surface p-5 shadow-sm sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-primary" />
              <h2 className="text-sm font-bold uppercase tracking-wide text-ink">
                Trạng thái phiên xác thực (AuthContext)
              </h2>
            </div>

            {isAuthLoading ? (
              <p className="text-sm text-muted-foreground">
                Đang đồng bộ phiên đăng nhập...
              </p>
            ) : !isAuthenticated || !user ? (
              <p className="text-sm text-muted-foreground">
                Bạn đang duyệt với tư cách khách. Đăng nhập để đồng bộ thông tin
                công ty, mã số thuế và giỏ hàng.
              </p>
            ) : (
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-ink">
                <span>
                  Xin chào, <strong>{user.hoTen}</strong> ({user.email})
                </span>
                <span className="rounded-full border border-border bg-page px-2.5 py-0.5 font-mono text-xs font-semibold text-ink">
                  {user.vaiTro}
                </span>
                {user.vaiTro === VAI_TRO.DOANH_NGHIEP && user.tenCongTy ? (
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground">
                    <Building2 className="h-3.5 w-3.5 text-primary" />
                    {user.tenCongTy}
                    {user.maSoThue ? ` — MST: ${user.maSoThue}` : ""}
                  </span>
                ) : null}
              </div>
            )}
          </div>

          {!isAuthLoading && !isAuthenticated ? (
            <div className="flex shrink-0 flex-wrap gap-2">
              <Link
                href="/login"
                className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-white transition hover:opacity-95"
              >
                <LogIn className="h-3.5 w-3.5" />
                <span>Đăng nhập</span>
              </Link>
              <Link
                href="/register"
                className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-page px-4 py-2 text-xs font-semibold text-ink transition hover:bg-surface"
              >
                <UserPlus className="h-3.5 w-3.5" />
                <span>Đăng ký B2B</span>
              </Link>
            </div>
          ) : null}
        </div>
      </section>
    </div>
  );
}