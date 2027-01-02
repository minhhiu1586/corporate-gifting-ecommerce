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
  confirmPassword?: string;
  hoTen?: string;
  soDienThoai?: string;
  tenCongTy?: string;
  maSoThue?: string;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,64}$/;
const PHONE_REGEX = /^(0[35789]\d{8}|\+[1-9]\d{7,14})$/;

export function RegisterForm() {
  const router = useRouter();
  const { register } = useAuth();

  const [vaiTro, setVaiTro] = useState<RegisterVaiTro>(VAI_TRO.KHACH_HANG);
  const [email, setEmail] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [confirmPassword, setConfirmPassword] = useState<string>("");
  const [hoTen, setHoTen] = useState<string>("");
  const [soDienThoai, setSoDienThoai] = useState<string>("");
  const [tenCongTy, setTenCongTy] = useState<string>("");
  const [maSoThue, setMaSoThue] = useState<string>("");
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState<boolean>(false);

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

    if (!PASSWORD_REGEX.test(password)) {
      errors.password = "Mật khẩu từ 8 đến 64 ký tự, gồm chữ hoa, chữ thường và số.";
    }

    if (!confirmPassword) {
      errors.confirmPassword = "Vui lòng nhập lại mật khẩu.";
    } else if (confirmPassword !== password) {
      errors.confirmPassword = "Mật khẩu xác nhận chưa khớp.";
    }

    if (!trimmedHoTen) {
      errors.hoTen = "Vui lòng nhập họ và tên.";
    } else if (trimmedHoTen.length < 2 || trimmedHoTen.length > 100) {
      errors.hoTen = "Họ và tên từ 2 đến 100 ký tự.";
    }

    if (!trimmedPhone) {
      errors.soDienThoai = "Vui lòng nhập số điện thoại.";
    } else if (trimmedPhone.length > 15 || !PHONE_REGEX.test(trimmedPhone)) {
      errors.soDienThoai = "Số điện thoại chưa đúng định dạng (ví dụ 0901234567).";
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
      soDienThoai: trimmedPhone,
      vaiTro,
    };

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
        if (error.fields) {
          setFieldErrors((prev) => ({ ...prev, ...error.fields }));
          const firstFieldMessage = Object.values(error.fields)[0];
          setServerError({
            title: "Vui lòng kiểm tra thông tin đăng ký",
            message: firstFieldMessage ?? error.message,
          });
        } else if (error.code === "DUPLICATE_EMAIL") {
          setFieldErrors((prev) => ({ ...prev, email: error.message }));
        } else if (error.status === 400 || error.status === 409) {
          setServerError({
            title: "Vui lòng kiểm tra thông tin đăng ký",
            message: error.message,
          });
        } else {
          setServerError({
            title: "Chưa tạo được tài khoản",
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
    <div className="w-full">

      <div
        role="tablist"
        aria-label="Chọn loại tài khoản"
        className="mb-6 grid grid-cols-2 gap-1.5 rounded-lg border border-stone-200 bg-stone-100/80 p-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={!isDoanhNghiep}
          onClick={() => handleRoleSwitch(VAI_TRO.KHACH_HANG)}
          className={`flex items-center justify-center gap-2 rounded-md px-3 py-2.5 text-sm font-medium transition ${
            !isDoanhNghiep
              ? "bg-[var(--primary)] text-white shadow-xs"
              : "text-[var(--text-muted-foreground)] hover:text-[var(--text-primary)]"
          }`}
        >
          <User className="h-4 w-4" aria-hidden="true" />
          <span>Cá nhân</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={isDoanhNghiep}
          onClick={() => handleRoleSwitch(VAI_TRO.DOANH_NGHIEP)}
          className={`flex items-center justify-center gap-2 rounded-md px-3 py-2.5 text-sm font-medium transition ${
            isDoanhNghiep
              ? "bg-[var(--primary)] text-white shadow-xs"
              : "text-[var(--text-muted-foreground)] hover:text-[var(--text-primary)]"
          }`}
        >
          <Building2 className="h-4 w-4" aria-hidden="true" />
          <span>Doanh nghiệp</span>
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
            placeholder="Nhập họ và tên"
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
            placeholder={isDoanhNghiep ? "Nhập email công ty" : "Nhập địa chỉ email"}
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
              placeholder="Nhập mật khẩu"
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
            htmlFor="register-confirmPassword"
            className="mb-1.5 block text-sm font-medium text-[var(--text-primary)]"
          >
            Xác nhận mật khẩu <span className="text-red-600">*</span>
          </label>
          <div className="relative">
            <input
              id="register-confirmPassword"
              type={showConfirmPassword ? "text" : "password"}
              autoComplete="new-password"
              maxLength={64}
              value={confirmPassword}
              onChange={(e) => {
                setConfirmPassword(e.target.value);
                setFieldErrors((prev) => ({ ...prev, confirmPassword: undefined }));
              }}
              placeholder="Nhập lại mật khẩu"
              className="w-full rounded-xl border border-[var(--border)] bg-white py-2.5 pr-11 pl-3.5 text-sm text-[var(--text-primary)] outline-none transition focus:border-[var(--primary)] focus:ring-2 focus:ring-slate-900/10"
            />
            <button
              type="button"
              onClick={() => setShowConfirmPassword((prev) => !prev)}
              aria-label={showConfirmPassword ? "Ẩn mật khẩu xác nhận" : "Hiện mật khẩu xác nhận"}
              className="absolute top-1/2 right-3 -translate-y-1/2 text-[var(--text-muted-foreground)] hover:text-[var(--text-primary)]"
            >
              {showConfirmPassword ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>
          </div>
          {fieldErrors.confirmPassword ? (
            <p className="mt-1 text-xs text-red-600">{fieldErrors.confirmPassword}</p>
          ) : null}
        </div>

        <div>
          <label
            htmlFor="register-soDienThoai"
            className="mb-1.5 block text-sm font-medium text-[var(--text-primary)]"
          >
            Số điện thoại <span className="text-red-600">*</span>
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
            placeholder="Nhập số điện thoại"
            className="w-full rounded-lg border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-[var(--text-primary)] outline-none transition focus:border-[var(--primary)] focus:ring-2 focus:ring-stone-900/10"
          />
          {fieldErrors.soDienThoai ? (
            <p className="mt-1 text-xs text-red-600">
              {fieldErrors.soDienThoai}
            </p>
          ) : null}
        </div>

        {isDoanhNghiep ? (
          <div className="space-y-4 border-t border-stone-200 pt-4">
            <p className="text-xs font-semibold tracking-wider text-stone-500 uppercase">
              Thông tin xuất hóa đơn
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
                placeholder="Nhập tên công ty xuất hóa đơn"
                className="w-full rounded-lg border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-[var(--text-primary)] outline-none transition focus:border-[var(--primary)] focus:ring-2 focus:ring-stone-900/10"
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
                placeholder="Nhập mã số thuế"
                className="w-full rounded-lg border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-[var(--text-primary)] outline-none transition focus:border-[var(--primary)] focus:ring-2 focus:ring-stone-900/10"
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
          className="mt-2 flex w-full items-center justify-center gap-2 rounded-lg bg-[var(--primary)] px-4 py-3 text-sm font-semibold text-white transition hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              <span>Đang tạo tài khoản...</span>
            </>
          ) : (
            <span>Tạo tài khoản</span>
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
