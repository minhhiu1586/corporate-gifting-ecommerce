"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Building2,
  Eye,
  EyeOff,
  Loader2,
  User,
  UserPlus,
} from "lucide-react";
import { AlertBanner } from "@/components/AlertBanner";
import { useAuth } from "@/contexts/AuthContext";
import { ApiClientError, getFriendlyErrorMessage } from "@/lib/api-client";
import {
  VAI_TRO,
  type RegisterRequest,
  type RegisterVaiTro,
} from "@/types/auth";

interface FieldErrors {
  email?: string;
  password?: string;
  hoTen?: string;
  soDienThoai?: string;
  tenCongTy?: string;
  maSoThue?: string;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function RegisterForm() {
  const router = useRouter();
  const { register } = useAuth();

  const [vaiTro, setVaiTro] = useState<RegisterVaiTro>(VAI_TRO.KHACH_HANG);
  const [email, setEmail] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [hoTen, setHoTen] = useState<string>("");
  const [soDienThoai, setSoDienThoai] = useState<string>("");
  const [tenCongTy, setTenCongTy] = useState<string>("");
  const [maSoThue, setMaSoThue] = useState<string>("");
  const [showPassword, setShowPassword] = useState<boolean>(false);

  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [serverError, setServerError] = useState<{
    title: string;
    message: string;
  } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  const isDoanhNghiep = vaiTro === VAI_TRO.DOANH_NGHIEP;

  const handleRoleSwitch = (nextRole: RegisterVaiTro) => {
    setVaiTro(nextRole);
    setServerError(null);
    if (nextRole === VAI_TRO.KHACH_HANG) {
      setFieldErrors((prev) => ({
        ...prev,
        tenCongTy: undefined,
        maSoThue: undefined,
      }));
    }
  };

  const validateForm = (): FieldErrors => {
    const errors: FieldErrors = {};
    const trimmedEmail = email.trim();
    const trimmedHoTen = hoTen.trim();
    const trimmedPhone = soDienThoai.trim();

    if (!trimmedEmail) {
      errors.email = "Vui lòng nhập email.";
    } else if (!EMAIL_REGEX.test(trimmedEmail)) {
      errors.email = "Email chưa đúng định dạng hợp lệ.";
    }

    if (password.length < 6 || password.length > 64) {
      errors.password = "Mật khẩu phải có độ dài từ 6 đến 64 ký tự.";
    }

    if (!trimmedHoTen) {
      errors.hoTen = "Vui lòng nhập họ và tên.";
    } else if (trimmedHoTen.length > 100) {
      errors.hoTen = "Họ và tên không được vượt quá 100 ký tự.";
    }

    if (trimmedPhone.length > 15) {
      errors.soDienThoai = "Số điện thoại không được vượt quá 15 ký tự.";
    }

    if (isDoanhNghiep) {
      if (!tenCongTy.trim()) {
        errors.tenCongTy = "Vui lòng nhập tên công ty cho tài khoản Doanh nghiệp.";
      }
      if (!maSoThue.trim()) {
        errors.maSoThue = "Vui lòng nhập mã số thuế doanh nghiệp.";
      }
    }

    return errors;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setServerError(null);

    const validationErrors = validateForm();
    setFieldErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    const trimmedPhone = soDienThoai.trim();
    const payload: RegisterRequest = {
      email: email.trim(),
      password,
      hoTen: hoTen.trim(),
      vaiTro,
    };

    if (trimmedPhone.length > 0) {
      payload.soDienThoai = trimmedPhone;
    }

    // Chỉ gửi tenCongTy và maSoThue khi đăng ký tài khoản DOANH_NGHIEP
    if (isDoanhNghiep) {
      payload.tenCongTy = tenCongTy.trim();
      payload.maSoThue = maSoThue.trim();
    }

    setIsSubmitting(true);
    try {
      await register(payload);
      router.push("/login?registered=true");
    } catch (error: unknown) {
      if (error instanceof ApiClientError) {
        if (error.status === 409 || error.code === "DUPLICATE_EMAIL") {
          setServerError({
            title: "Email đã tồn tại (409 DUPLICATE_EMAIL)",
            message: error.message,
          });
          setFieldErrors((prev) => ({
            ...prev,
            email: "Email này đã được sử dụng.",
          }));
        } else if (error.status === 400) {
          setServerError({
            title: `Dữ liệu không hợp lệ (400 ${error.code})`,
            message: error.message,
          });
        } else {
          setServerError({
            title: `Đăng ký thất bại (${error.status})`,
            message: error.message,
          });
        }
      } else {
        setServerError({
          title: "Lỗi kết nối",
          message: getFriendlyErrorMessage(error),
        });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="w-full max-w-lg rounded-2xl border border-[var(--border)] bg-[var(--bg-surface)] p-6 shadow-sm sm:p-8">
      <div className="mb-6 space-y-1.5 text-center">
        <p className="text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
          Quà Tặng Việt
        </p>
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">
          Tạo tài khoản mới
        </h1>
        <p className="text-sm text-[var(--text-muted-foreground)]">
          Chọn loại tài khoản phù hợp để đặt quà và quản lý hóa đơn VAT.
        </p>
      </div>

      {/* Toggle chọn KHACH_HANG / DOANH_NGHIEP */}
      <div
        role="tablist"
        aria-label="Chọn loại tài khoản"
        className="mb-6 grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={!isDoanhNghiep}
          onClick={() => handleRoleSwitch(VAI_TRO.KHACH_HANG)}
          className={`flex items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
            !isDoanhNghiep
              ? "bg-[var(--primary)] text-white shadow-sm"
              : "text-[var(--text-muted-foreground)] hover:text-[var(--text-primary)]"
          }`}
        >
          <User className="h-4 w-4" />
          <span>Khách hàng cá nhân</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={isDoanhNghiep}
          onClick={() => handleRoleSwitch(VAI_TRO.DOANH_NGHIEP)}
          className={`flex items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
            isDoanhNghiep
              ? "bg-[var(--primary)] text-white shadow-sm"
              : "text-[var(--text-muted-foreground)] hover:text-[var(--text-primary)]"
          }`}
        >
          <Building2 className="h-4 w-4" />
          <span>Doanh nghiệp (B2B)</span>
        </button>
      </div>

      {serverError ? (
        <div className="mb-5">
          <AlertBanner
            variant="error"
            title={serverError.title}
            message={serverError.message}
          />
        </div>
      ) : null}

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div>
          <label
            htmlFor="register-hoTen"
            className="mb-1.5 block text-sm font-medium text-[var(--text-primary)]"
          >
            Họ và tên <span className="text-red-600">*</span>
          </label>
          <input
            id="register-hoTen"
            type="text"
            autoComplete="name"
            maxLength={100}
            value={hoTen}
            onChange={(e) => {
              setHoTen(e.target.value);
              setFieldErrors((prev) => ({ ...prev, hoTen: undefined }));
            }}
            placeholder="Nguyễn Văn An"
            className="w-full rounded-xl border border-[var(--border)] bg-white px-3.5 py-2.5 text-sm text-[var(--text-primary)] outline-none transition focus:border-[var(--primary)] focus:ring-2 focus:ring-slate-900/10"
          />
          {fieldErrors.hoTen ? (
            <p className="mt-1 text-xs text-red-600">{fieldErrors.hoTen}</p>
          ) : null}
        </div>

        <div>
          <label
            htmlFor="register-email"
            className="mb-1.5 block text-sm font-medium text-[var(--text-primary)]"
          >
            Email <span className="text-red-600">*</span>
          </label>
          <input
            id="register-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              setFieldErrors((prev) => ({ ...prev, email: undefined }));
            }}
            placeholder="contact@doanhnghiep.vn"
            className="w-full rounded-xl border border-[var(--border)] bg-white px-3.5 py-2.5 text-sm text-[var(--text-primary)] outline-none transition focus:border-[var(--primary)] focus:ring-2 focus:ring-slate-900/10"
          />
          {fieldErrors.email ? (
            <p className="mt-1 text-xs text-red-600">{fieldErrors.email}</p>
          ) : null}
        </div>

        <div>
          <label
            htmlFor="register-password"
            className="mb-1.5 block text-sm font-medium text-[var(--text-primary)]"
          >
            Mật khẩu <span className="text-red-600">*</span>
          </label>
          <div className="relative">
            <input
              id="register-password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              maxLength={64}
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setFieldErrors((prev) => ({ ...prev, password: undefined }));
              }}
              placeholder="Từ 6 đến 64 ký tự"
              className="w-full rounded-xl border border-[var(--border)] bg-white py-2.5 pr-11 pl-3.5 text-sm text-[var(--text-primary)] outline-none transition focus:border-[var(--primary)] focus:ring-2 focus:ring-slate-900/10"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
              className="absolute top-1/2 right-3 -translate-y-1/2 text-[var(--text-muted-foreground)] hover:text-[var(--text-primary)]"
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>
          </div>
          {fieldErrors.password ? (
            <p className="mt-1 text-xs text-red-600">{fieldErrors.password}</p>
          ) : null}
        </div>

        <div>
          <label
            htmlFor="register-soDienThoai"
            className="mb-1.5 block text-sm font-medium text-[var(--text-primary)]"
          >
            Số điện thoại{" "}
            <span className="font-normal text-[var(--text-muted-foreground)]">
              (không bắt buộc)
            </span>
          </label>
          <input
            id="register-soDienThoai"
            type="tel"
            autoComplete="tel"
            maxLength={15}
            value={soDienThoai}
            onChange={(e) => {
              setSoDienThoai(e.target.value);
              setFieldErrors((prev) => ({ ...prev, soDienThoai: undefined }));
            }}
            placeholder="0901234567"
            className="w-full rounded-xl border border-[var(--border)] bg-white px-3.5 py-2.5 text-sm text-[var(--text-primary)] outline-none transition focus:border-[var(--primary)] focus:ring-2 focus:ring-slate-900/10"
          />
          {fieldErrors.soDienThoai ? (
            <p className="mt-1 text-xs text-red-600">
              {fieldErrors.soDienThoai}
            </p>
          ) : null}
        </div>

        {isDoanhNghiep ? (
          <div className="space-y-4 rounded-xl border border-amber-200 bg-amber-50/50 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-amber-900">
              Thông tin doanh nghiệp (B2B & Hóa đơn VAT)
            </p>

            <div>
              <label
                htmlFor="register-tenCongTy"
                className="mb-1.5 block text-sm font-medium text-[var(--text-primary)]"
              >
                Tên công ty <span className="text-red-600">*</span>
              </label>
              <input
                id="register-tenCongTy"
                type="text"
                autoComplete="organization"
                value={tenCongTy}
                onChange={(e) => {
                  setTenCongTy(e.target.value);
                  setFieldErrors((prev) => ({
                    ...prev,
                    tenCongTy: undefined,
                  }));
                }}
                placeholder="Công ty TNHH Giải Pháp ABC"
                className="w-full rounded-xl border border-[var(--border)] bg-white px-3.5 py-2.5 text-sm text-[var(--text-primary)] outline-none transition focus:border-[var(--primary)] focus:ring-2 focus:ring-slate-900/10"
              />
              {fieldErrors.tenCongTy ? (
                <p className="mt-1 text-xs text-red-600">
                  {fieldErrors.tenCongTy}
                </p>
              ) : null}
            </div>

            <div>
              <label
                htmlFor="register-maSoThue"
                className="mb-1.5 block text-sm font-medium text-[var(--text-primary)]"
              >
                Mã số thuế <span className="text-red-600">*</span>
              </label>
              <input
                id="register-maSoThue"
                type="text"
                value={maSoThue}
                onChange={(e) => {
                  setMaSoThue(e.target.value);
                  setFieldErrors((prev) => ({ ...prev, maSoThue: undefined }));
                }}
                placeholder="0312345678"
                className="w-full rounded-xl border border-[var(--border)] bg-white px-3.5 py-2.5 text-sm text-[var(--text-primary)] outline-none transition focus:border-[var(--primary)] focus:ring-2 focus:ring-slate-900/10"
              />
              {fieldErrors.maSoThue ? (
                <p className="mt-1 text-xs text-red-600">
                  {fieldErrors.maSoThue}
                </p>
              ) : null}
            </div>
          </div>
        ) : null}

        <button
          type="submit"
          disabled={isSubmitting}
          className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--primary)] px-4 py-3 text-sm font-semibold text-white transition hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Đang tạo tài khoản...</span>
            </>
          ) : (
            <>
              <UserPlus className="h-4 w-4" />
              <span>Đăng ký tài khoản</span>
            </>
          )}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-[var(--text-muted-foreground)]">
        Đã có tài khoản?{" "}
        <Link
          href="/login"
          className="font-semibold text-[var(--primary)] underline-offset-4 hover:underline"
        >
          Đăng nhập ngay
        </Link>
      </p>
    </div>
  );
}