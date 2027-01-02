"use client";

import { useEffect, useState, type FormEvent } from "react";
import { CheckCircle2, KeyRound, Loader2, Save, UserCircle2 } from "lucide-react";
import { AccountGate } from "@/components/store/AccountGate";
import { useAuth } from "@/contexts/AuthContext";
import { apiRequest, getFriendlyErrorMessage } from "@/lib/api-client";
import type { UserInfoResponse } from "@/types/auth";

function ProfileWorkspace() {
  const { user, refreshUser } = useAuth();
  const [hoTen, setHoTen] = useState(user?.hoTen ?? "");
  const [soDienThoai, setSoDienThoai] = useState(user?.soDienThoai ?? "");
  const [tenCongTy, setTenCongTy] = useState(user?.tenCongTy ?? "");
  const [maSoThue, setMaSoThue] = useState(user?.maSoThue ?? "");
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileNotice, setProfileNotice] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingPass, setSavingPass] = useState(false);
  const [passNotice, setPassNotice] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  useEffect(() => {
    if (!user) return;
    setHoTen(user.hoTen ?? "");
    setSoDienThoai(user.soDienThoai ?? "");
    setTenCongTy(user.tenCongTy ?? "");
    setMaSoThue(user.maSoThue ?? "");
  }, [user]);

  const handleSaveProfile = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSavingProfile(true);
    setProfileNotice(null);
    try {
      await apiRequest<UserInfoResponse>("/auth/me", {
        method: "PATCH",
        body: {
          hoTen: hoTen.trim(),
          soDienThoai: soDienThoai.trim() || null,
          tenCongTy: tenCongTy.trim() || null,
          maSoThue: maSoThue.trim() || null,
        },
        includeAuth: true,
      });
      await refreshUser();
      setProfileNotice({ type: "ok", text: "Đã cập nhật thông tin tài khoản." });
    } catch (error: unknown) {
      setProfileNotice({ type: "err", text: getFriendlyErrorMessage(error) });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPassNotice(null);
    if (newPassword !== confirmPassword) {
      setPassNotice({ type: "err", text: "Xác nhận mật khẩu mới chưa khớp." });
      return;
    }
    setSavingPass(true);
    try {
      await apiRequest<{ changed: boolean }>("/auth/change-password", {
        method: "POST",
        body: { currentPassword, newPassword },
        includeAuth: true,
      });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setPassNotice({ type: "ok", text: "Đã đổi mật khẩu thành công." });
    } catch (error: unknown) {
      setPassNotice({ type: "err", text: getFriendlyErrorMessage(error) });
    } finally {
      setSavingPass(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="space-y-1">
        <h1 className="font-serif text-2xl font-bold text-ink sm:text-3xl">
          Hồ sơ tài khoản
        </h1>
        <p className="text-sm text-muted-foreground">
          Cập nhật thông tin liên hệ, doanh nghiệp và bảo mật mật khẩu đăng nhập.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <form
          onSubmit={handleSaveProfile}
          className="space-y-4 rounded-2xl border border-border bg-white p-5 shadow-xs lg:col-span-7 sm:p-6"
        >
          <div className="flex items-center gap-2 border-b border-border pb-3">
            <UserCircle2 className="h-5 w-5 text-primary" aria-hidden="true" />
            <h2 className="text-base font-bold text-ink">Thông tin cá nhân</h2>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1 sm:col-span-2">
              <label className="block text-xs font-semibold text-muted-foreground">
                Email đăng nhập
              </label>
              <input
                type="email"
                value={user?.email ?? ""}
                disabled
                className="h-10 w-full rounded-lg border border-border bg-[#faf6f3] px-3 text-sm text-muted-foreground"
              />
            </div>

            <div className="space-y-1">
              <label
                htmlFor="profile-name"
                className="block text-xs font-semibold text-ink"
              >
                Họ và tên <span className="text-primary">*</span>
              </label>
              <input
                id="profile-name"
                type="text"
                required
                minLength={2}
                maxLength={100}
                value={hoTen}
                onChange={(e) => setHoTen(e.target.value)}
                className="h-10 w-full rounded-lg border border-border bg-white px-3 text-sm text-ink focus:border-primary focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label
                htmlFor="profile-phone"
                className="block text-xs font-semibold text-ink"
              >
                Số điện thoại
              </label>
              <input
                id="profile-phone"
                type="tel"
                maxLength={15}
                value={soDienThoai}
                onChange={(e) => setSoDienThoai(e.target.value)}
                placeholder="0901234567"
                className="h-10 w-full rounded-lg border border-border bg-white px-3 text-sm text-ink focus:border-primary focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label
                htmlFor="profile-company"
                className="block text-xs font-semibold text-ink"
              >
                Tên công ty (nếu có)
              </label>
              <input
                id="profile-company"
                type="text"
                maxLength={150}
                value={tenCongTy}
                onChange={(e) => setTenCongTy(e.target.value)}
                placeholder="Công ty TNHH..."
                className="h-10 w-full rounded-lg border border-border bg-white px-3 text-sm text-ink focus:border-primary focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label
                htmlFor="profile-tax"
                className="block text-xs font-semibold text-ink"
              >
                Mã số thuế
              </label>
              <input
                id="profile-tax"
                type="text"
                maxLength={20}
                value={maSoThue}
                onChange={(e) => setMaSoThue(e.target.value)}
                placeholder="0312345678"
                className="h-10 w-full rounded-lg border border-border bg-white px-3 font-mono text-sm text-ink focus:border-primary focus:outline-none"
              />
            </div>
          </div>

          {profileNotice ? (
            <p
              role={profileNotice.type === "err" ? "alert" : "status"}
              className={
                profileNotice.type === "ok"
                  ? "flex items-center gap-1.5 text-xs font-medium text-emerald-700"
                  : "text-xs font-medium text-red-700"
              }
            >
              {profileNotice.type === "ok" ? (
                <CheckCircle2 className="h-4 w-4 shrink-0" />
              ) : null}
              <span>{profileNotice.text}</span>
            </p>
          ) : null}

          <button
            type="submit"
            disabled={savingProfile}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-primary px-5 text-sm font-semibold text-white transition hover:opacity-95 disabled:opacity-50"
          >
            {savingProfile ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            <span>{savingProfile ? "Đang lưu..." : "Lưu thay đổi"}</span>
          </button>
        </form>

        <form
          onSubmit={handleChangePassword}
          className="space-y-4 rounded-2xl border border-border bg-white p-5 shadow-xs lg:col-span-5 sm:p-6"
        >
          <div className="flex items-center gap-2 border-b border-border pb-3">
            <KeyRound className="h-5 w-5 text-primary" aria-hidden="true" />
            <h2 className="text-base font-bold text-ink">Đổi mật khẩu</h2>
          </div>

          <div className="space-y-3">
            <div className="space-y-1">
              <label
                htmlFor="current-password"
                className="block text-xs font-semibold text-ink"
              >
                Mật khẩu hiện tại
              </label>
              <input
                id="current-password"
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="h-10 w-full rounded-lg border border-border bg-white px-3 text-sm text-ink focus:border-primary focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label
                htmlFor="new-password"
                className="block text-xs font-semibold text-ink"
              >
                Mật khẩu mới
              </label>
              <input
                id="new-password"
                type="password"
                required
                minLength={8}
                maxLength={64}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Ít nhất 8 ký tự gồm chữ hoa, thường và số"
                className="h-10 w-full rounded-lg border border-border bg-white px-3 text-sm text-ink focus:border-primary focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label
                htmlFor="confirm-password"
                className="block text-xs font-semibold text-ink"
              >
                Xác nhận mật khẩu mới
              </label>
              <input
                id="confirm-password"
                type="password"
                required
                minLength={8}
                maxLength={64}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="h-10 w-full rounded-lg border border-border bg-white px-3 text-sm text-ink focus:border-primary focus:outline-none"
              />
            </div>
          </div>

          {passNotice ? (
            <p
              role={passNotice.type === "err" ? "alert" : "status"}
              className={
                passNotice.type === "ok"
                  ? "flex items-center gap-1.5 text-xs font-medium text-emerald-700"
                  : "text-xs font-medium text-red-700"
              }
            >
              {passNotice.type === "ok" ? (
                <CheckCircle2 className="h-4 w-4 shrink-0" />
              ) : null}
              <span>{passNotice.text}</span>
            </p>
          ) : null}

          <button
            type="submit"
            disabled={savingPass}
            className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-ink/20 bg-[#faf6f3] px-4 text-sm font-semibold text-ink transition hover:border-ink hover:bg-ink hover:text-white disabled:opacity-50"
          >
            {savingPass ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            <span>{savingPass ? "Đang cập nhật..." : "Cập nhật mật khẩu"}</span>
          </button>
        </form>
      </div>
    </div>
  );
}

export default function AccountProfilePage() {
  return (
    <AccountGate>
      <ProfileWorkspace />
    </AccountGate>
  );
}
