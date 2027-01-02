"use client";

import { useState } from "react";
import Link from "next/link";
import { CheckCircle2, Crown, RefreshCw, ShieldCheck } from "lucide-react";
import { AccountGate } from "@/components/store/AccountGate";
import { RequestState } from "@/components/store/RequestState";
import { PremiumUpgradeModal } from "@/components/studio/PremiumUpgradeModal";
import { useAuth } from "@/contexts/AuthContext";
import { formatVnd, FREE_PREMIUM_THRESHOLD_VND } from "@/lib/catalog-utils";
import { useResource } from "@/lib/use-resource";
import type { PremiumStatus } from "@/types/premium";

function AdminPremiumNotice() {
  return (
    <section className="mx-auto max-w-2xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="rounded-[12px] border border-border bg-white p-8 text-center shadow-[0_2px_12px_rgba(50,32,43,0.04)]">
        <span className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-[12px] bg-[#faf4f0] text-primary">
          <ShieldCheck className="h-6 w-6" aria-hidden="true" />
        </span>
        <h1 className="text-xl font-bold text-ink">
          Gói Premium dành cho tài khoản khách hàng
        </h1>
        <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
          Bạn đang đăng nhập bằng tài khoản Quản trị viên. Vui lòng chuyển sang
          bảng điều khiển để quản lý đơn hàng và cửa hàng.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/admin/dashboard"
            className="inline-flex h-10 items-center gap-2 rounded-[8px] bg-primary px-5 text-sm font-semibold text-white transition hover:opacity-95"
          >
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            <span>Mở bảng điều khiển</span>
          </Link>
        </div>
      </div>
    </section>
  );
}

function CustomerMembership() {
  const [open, setOpen] = useState(false);
  const state = useResource<PremiumStatus>("/premium");
  const plan = state.data;

  const savedCount = plan?.maThietKeYeuThich.length ?? 0;
  const savedLimit = plan?.gioiHanYeuThich ?? 5;
  const usagePercent = Math.min(
    100,
    Math.round((savedCount / Math.max(1, savedLimit)) * 100)
  );

  return (
    <section className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-wrap items-baseline justify-between gap-3">
        <h1 className="shop-heading">Gói Premium</h1>
        <button
          type="button"
          onClick={state.reload}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground transition hover:text-primary"
        >
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Cập nhật trạng thái</span>
        </button>
      </div>

      <RequestState {...state} />

      {plan ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="overflow-hidden rounded-[14px] border border-border bg-white shadow-[0_2px_12px_rgba(50,32,43,0.04)] lg:col-span-7">
            <div className="bg-gradient-to-br from-[#6e122b] via-[#981b3b] to-[#4a0c1e] p-6 text-white">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-200">
                  <Crown className="h-4 w-4" aria-hidden="true" />
                  <span>Thành viên thiết kế</span>
                </span>
                <span
                  className={
                    plan.conHieuLuc
                      ? "rounded-[6px] bg-emerald-500/20 px-2.5 py-1 text-xs font-semibold text-emerald-100 ring-1 ring-inset ring-emerald-300/40"
                      : "rounded-[6px] bg-white/15 px-2.5 py-1 text-xs font-semibold text-white/90"
                  }
                >
                  {plan.conHieuLuc ? "Đang hoạt động" : "Chưa kích hoạt"}
                </span>
              </div>

              <div className="mt-4 flex items-baseline gap-2">
                <span className="font-mono text-3xl font-bold tracking-tight">
                  {formatVnd(plan.giaGoi)}
                </span>
                <span className="text-sm text-white/80">
                  / {plan.soNgay} ngày
                </span>
              </div>

              {plan.conHieuLuc && plan.hetHanLuc ? (
                <p className="mt-2 text-xs text-white/85">
                  Hiệu lực đến{" "}
                  <strong>
                    {new Date(plan.hetHanLuc).toLocaleString("vi-VN")}
                  </strong>
                </p>
              ) : null}
            </div>

            <div className="space-y-5 p-6">
              <ul className="space-y-3 text-sm text-ink">
                <li className="flex items-start gap-2.5">
                  <CheckCircle2
                    className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600"
                    aria-hidden="true"
                  />
                  <span>
                    Miễn <strong>{formatVnd(plan.phiMoiHop)}/hộp</strong> phụ
                    phí thiết kế thiệp và mã QR cá nhân hóa.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2
                    className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600"
                    aria-hidden="true"
                  />
                  <span>
                    Lưu tối đa <strong>{plan.gioiHanYeuThich} mẫu thiệp</strong>{" "}
                    yêu thích để dùng lại nhanh cho các dịp tặng quà sau.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2
                    className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600"
                    aria-hidden="true"
                  />
                  <span>
                    Tự động miễn phụ phí thiết kế ngay khi thêm hộp quà vào giỏ
                    hàng.
                  </span>
                </li>
              </ul>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setOpen(true)}
                  className="inline-flex h-11 items-center justify-center rounded-[8px] bg-primary px-6 text-sm font-semibold text-white transition hover:opacity-95"
                >
                  {plan.conHieuLuc
                    ? `Gia hạn thêm ${plan.soNgay} ngày`
                    : "Đăng ký Premium"}
                </button>
              </div>
            </div>
          </div>

          <div className="space-y-4 lg:col-span-5">
            <div className="rounded-[14px] border border-border bg-white p-5 shadow-[0_2px_12px_rgba(50,32,43,0.04)]">
              <h2 className="text-sm font-bold text-ink">
                Mức sử dụng hiện tại
              </h2>

              <div className="mt-4 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">
                    Mẫu thiết kế yêu thích
                  </span>
                  <span className="font-mono font-semibold text-ink">
                    {savedCount} / {savedLimit}
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-[#f3ece7]">
                  <div
                    className="h-full rounded-full bg-primary transition-all"
                    style={{ width: `${usagePercent}%` }}
                  />
                </div>
              </div>

              <dl className="mt-5 space-y-2.5 border-t border-border pt-4 text-xs">
                <div className="flex items-center justify-between">
                  <dt className="text-muted-foreground">Phụ phí thiết kế</dt>
                  <dd className="font-mono font-semibold text-ink">
                    {plan.conHieuLuc
                      ? "Miễn phí"
                      : `${formatVnd(plan.phiMoiHop)}/hộp`}
                  </dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-muted-foreground">Thời hạn gói</dt>
                  <dd className="font-semibold text-ink">
                    {plan.soNgay} ngày
                  </dd>
                </div>
              </dl>
            </div>

            <div className="rounded-[14px] border border-border bg-[#faf6f3] p-5 text-xs leading-relaxed text-muted-foreground">
              <p className="font-semibold text-ink">Ưu đãi đơn hàng lớn</p>
              <p className="mt-1">
                Đơn hàng có tổng giá trị hộp quà từ{" "}
                <strong className="font-mono text-ink">
                  {formatVnd(FREE_PREMIUM_THRESHOLD_VND)}
                </strong>{" "}
                trở lên được tự động miễn phụ phí thiết kế mà không cần đăng ký
                gói.
              </p>
            </div>
          </div>

          <PremiumUpgradeModal
            open={open}
            onClose={() => setOpen(false)}
            premiumStatus={plan}
            onStatusRefreshed={() => {
              setOpen(false);
              state.reload();
            }}
          />
        </div>
      ) : null}
    </section>
  );
}

function MembershipSwitch() {
  const { user } = useAuth();
  const isAdmin = user?.vaiTro === "QUAN_TRI_VIEN" || user?.vaiTro === "ADMIN";
  return isAdmin ? <AdminPremiumNotice /> : <CustomerMembership />;
}

export default function PremiumPage() {
  return (
    <AccountGate>
      <MembershipSwitch />
    </AccountGate>
  );
}
