"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Building2,
  Loader2,
  LogIn,
  LogOut,
  Mail,
  Phone,
  RefreshCw,
  ShieldCheck,
  User,
  UserPlus,
} from "lucide-react";
import { AlertBanner } from "@/components/AlertBanner";
import { useAuth } from "@/contexts/AuthContext";
import { ApiClientError, getFriendlyErrorMessage } from "@/lib/api-client";
import { authService } from "@/services/auth-service";
import { VAI_TRO } from "@/types/auth";

interface AdminPingResult {
  httpStatus: number;
  ok: boolean;
  code: string;
  message: string;
}

const ROLE_LABELS: Record<string, string> = {
  [VAI_TRO.KHACH_HANG]: "Khách hàng cá nhân (KHACH_HANG)",
  [VAI_TRO.DOANH_NGHIEP]: "Khách hàng doanh nghiệp (DOANH_NGHIEP)",
  [VAI_TRO.ADMIN]: "Quản trị viên (ADMIN)",
};

const ROLE_BADGE_STYLES: Record<string, string> = {
  [VAI_TRO.KHACH_HANG]: "bg-slate-100 text-slate-800 border-slate-300",
  [VAI_TRO.DOANH_NGHIEP]: "bg-amber-50 text-amber-900 border-amber-300",
  [VAI_TRO.ADMIN]: "bg-emerald-50 text-emerald-900 border-emerald-300",
};

export function SessionDashboard() {
  const { user, isLoading, isAuthenticated, logout, refreshUser } = useAuth();

  const [isLoggingOut, setIsLoggingOut] = useState<boolean>(false);
  const [isRefreshingMe, setIsRefreshingMe] = useState<boolean>(false);
  const [isPingingAdmin, setIsPingingAdmin] = useState<boolean>(false);
  const [adminPingResult, setAdminPingResult] =
    useState<AdminPingResult | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const handleLogout = async () => {
    setIsLoggingOut(true);
    setAdminPingResult(null);
    setActionError(null);
    try {
      await logout();
    } finally {
      setIsLoggingOut(false);
    }
  };

  const handleRefreshMe = async () => {
    setIsRefreshingMe(true);
    setActionError(null);
    try {
      await refreshUser();
    } catch (error: unknown) {
      setActionError(getFriendlyErrorMessage(error));
    } finally {
      setIsRefreshingMe(false);
    }
  };

  const handleAdminPing = async () => {
    setIsPingingAdmin(true);
    setAdminPingResult(null);
    setActionError(null);

    try {
      const data = await authService.adminPing();
      setAdminPingResult({
        httpStatus: 200,
        ok: true,
        code: "OK",
        message: `Truy cập hợp lệ (GET /api/v1/admin/ping) — status: "${data.status}"`,
      });
    } catch (error: unknown) {
      if (error instanceof ApiClientError) {
        setAdminPingResult({
          httpStatus: error.status,
          ok: false,
          code: error.code,
          message: error.message,
        });
      } else {
        setAdminPingResult({
          httpStatus: 0,
          ok: false,
          code: "NETWORK_ERROR",
          message: getFriendlyErrorMessage(error),
        });
      }
    } finally {
      setIsPingingAdmin(false);
    }
  };

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-4xl flex-col justify-center px-4 py-10 sm:px-6">
      <div className="mb-8 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[var(--accent)]">
            Quà Tặng Việt — M0.3 Auth & API Verification
          </p>
          <h1 className="mt-1 text-3xl font-bold text-[var(--text-primary)]">
            Kiểm thử phiên xác thực & RBAC
          </h1>
          <p className="mt-1 text-sm text-[var(--text-muted-foreground)]">
            Kết nối trực tiếp Spring Boot 3 (Access Token lưu thuần memory,
            Refresh Token qua HttpOnly Cookie).
          </p>
        </div>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center gap-3 rounded-2xl border border-[var(--border)] bg-[var(--bg-surface)] p-10 text-sm text-[var(--text-muted-foreground)] shadow-sm">
          <Loader2 className="h-5 w-5 animate-spin text-[var(--primary)]" />
          <span>Đang kiểm tra phiên đăng nhập (silent refresh)...</span>
        </div>
      ) : !isAuthenticated || !user ? (
        <section className="rounded-2xl border border-[var(--border)] bg-[var(--bg-surface)] p-6 shadow-sm sm:p-8">
          <div className="space-y-2">
            <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
              Trạng thái: Chưa đăng nhập
            </span>
            <h2 className="text-xl font-bold text-[var(--text-primary)]">
              Chào mừng đến với hệ thống Quà Tặng Việt
            </h2>
            <p className="text-sm text-[var(--text-muted-foreground)]">
              Vui lòng đăng nhập hoặc đăng ký tài khoản (Cá nhân / Doanh nghiệp)
              để xem hồ sơ từ <code className="font-mono">/auth/me</code> và
              kiểm thử phân quyền RBAC.
            </p>
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href="/login"
              className="inline-flex items-center gap-2 rounded-xl bg-[var(--primary)] px-5 py-2.5 text-sm font-semibold text-white transition hover:opacity-95"
            >
              <LogIn className="h-4 w-4" />
              <span>Đăng nhập (/login)</span>
            </Link>
            <Link
              href="/register"
              className="inline-flex items-center gap-2 rounded-xl border border-[var(--border)] bg-white px-5 py-2.5 text-sm font-semibold text-[var(--text-primary)] transition hover:bg-slate-50"
            >
              <UserPlus className="h-4 w-4" />
              <span>Đăng ký tài khoản (/register)</span>
            </Link>
          </div>
        </section>
      ) : (
        <section className="space-y-6">
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg-surface)] p-6 shadow-sm sm:p-8">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--border)] pb-5">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">
                    Đang đăng nhập
                  </span>
                  <span
                    className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold ${
                      ROLE_BADGE_STYLES[user.vaiTro] ??
                      "border-slate-300 bg-slate-100 text-slate-800"
                    }`}
                  >
                    {ROLE_LABELS[user.vaiTro] ?? user.vaiTro}
                  </span>
                </div>
                <h2 className="text-2xl font-bold text-[var(--text-primary)]">
                  {user.hoTen}
                </h2>
                <p className="text-xs text-[var(--text-muted-foreground)]">
                  Mã người dùng:{" "}
                  <span className="font-mono font-semibold text-[var(--text-primary)]">
                    #{user.maNguoiDung}
                  </span>
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleRefreshMe}
                  disabled={isRefreshingMe}
                  className="inline-flex items-center gap-2 rounded-xl border border-[var(--border)] bg-white px-4 py-2 text-sm font-medium text-[var(--text-primary)] transition hover:bg-slate-50 disabled:opacity-60"
                >
                  <RefreshCw
                    className={`h-4 w-4 ${isRefreshingMe ? "animate-spin" : ""}`}
                  />
                  <span>Tải lại /auth/me</span>
                </button>

                <button
                  type="button"
                  onClick={handleLogout}
                  disabled={isLoggingOut}
                  className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-700 disabled:opacity-60"
                >
                  {isLoggingOut ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <LogOut className="h-4 w-4" />
                  )}
                  <span>Đăng xuất</span>
                </button>
              </div>
            </div>

            {actionError ? (
              <div className="mt-4">
                <AlertBanner variant="error" message={actionError} />
              </div>
            ) : null}

            <dl className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-[var(--border)] bg-[var(--bg-page)] p-4">
                <dt className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-[var(--text-muted-foreground)]">
                  <User className="h-3.5 w-3.5" />
                  <span>Họ tên</span>
                </dt>
                <dd className="mt-1.5 text-sm font-semibold text-[var(--text-primary)]">
                  {user.hoTen}
                </dd>
              </div>

              <div className="rounded-xl border border-[var(--border)] bg-[var(--bg-page)] p-4">
                <dt className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-[var(--text-muted-foreground)]">
                  <Mail className="h-3.5 w-3.5" />
                  <span>Email</span>
                </dt>
                <dd className="mt-1.5 text-sm font-semibold text-[var(--text-primary)]">
                  {user.email}
                </dd>
              </div>

              <div className="rounded-xl border border-[var(--border)] bg-[var(--bg-page)] p-4">
                <dt className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-[var(--text-muted-foreground)]">
                  <Phone className="h-3.5 w-3.5" />
                  <span>Số điện thoại</span>
                </dt>
                <dd className="mt-1.5 text-sm font-semibold text-[var(--text-primary)]">
                  {user.soDienThoai ?? "Chưa cập nhật"}
                </dd>
              </div>

              <div className="rounded-xl border border-[var(--border)] bg-[var(--bg-page)] p-4">
                <dt className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-[var(--text-muted-foreground)]">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  <span>Vai trò</span>
                </dt>
                <dd className="mt-1.5 font-mono text-sm font-semibold text-[var(--text-primary)]">
                  {user.vaiTro}
                </dd>
              </div>

              {user.vaiTro === VAI_TRO.DOANH_NGHIEP ? (
                <>
                  <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-4">
                    <dt className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-amber-900">
                      <Building2 className="h-3.5 w-3.5" />
                      <span>Tên công ty</span>
                    </dt>
                    <dd className="mt-1.5 text-sm font-semibold text-[var(--text-primary)]">
                      {user.tenCongTy ?? "Chưa cập nhật"}
                    </dd>
                  </div>

                  <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-4">
                    <dt className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-amber-900">
                      <Building2 className="h-3.5 w-3.5" />
                      <span>Mã số thuế</span>
                    </dt>
                    <dd className="mt-1.5 font-mono text-sm font-semibold text-[var(--text-primary)]">
                      {user.maSoThue ?? "Chưa cập nhật"}
                    </dd>
                  </div>
                </>
              ) : null}
            </dl>
          </div>

          {/* Khối kiểm thử RBAC GET /api/v1/admin/ping */}
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg-surface)] p-6 shadow-sm sm:p-8">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-1">
                <h3 className="text-lg font-bold text-[var(--text-primary)]">
                  Kiểm thử phân quyền RBAC
                </h3>
                <p className="text-sm text-[var(--text-muted-foreground)]">
                  Gọi <code className="font-mono">GET /api/v1/admin/ping</code>{" "}
                  — trả <code className="font-mono">200</code> nếu là{" "}
                  <strong>ADMIN</strong>, trả{" "}
                  <code className="font-mono">403</code> nếu là{" "}
                  <strong>KHACH_HANG</strong> hoặc <strong>DOANH_NGHIEP</strong>.
                </p>
              </div>

              <button
                type="button"
                onClick={handleAdminPing}
                disabled={isPingingAdmin}
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[var(--primary)] px-4 py-2.5 text-sm font-semibold text-white transition hover:opacity-95 disabled:opacity-60"
              >
                {isPingingAdmin ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <ShieldCheck className="h-4 w-4" />
                )}
                <span>Kiểm tra quyền Admin</span>
              </button>
            </div>

            {adminPingResult ? (
              <div className="mt-4">
                <AlertBanner
                  variant={adminPingResult.ok ? "success" : "error"}
                  title={`HTTP ${adminPingResult.httpStatus} — ${adminPingResult.code}`}
                  message={adminPingResult.message}
                />
              </div>
            ) : null}
          </div>
        </section>
      )}
    </main>
  );
}