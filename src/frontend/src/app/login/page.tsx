"use client";

import { Suspense, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff, Loader2, Lock, Mail } from "lucide-react";
import { AlertBanner } from "@/components/AlertBanner";
import { AuthShell } from "@/components/auth/AuthShell";
import { getAuthThemeConfig } from "@/config/auth-themes";
import { loginReturnPath } from "@/lib/login-return";
import { useAuth } from "@/contexts/AuthContext";
import { useTheme } from "@/contexts/ThemeContext";
import { ApiClientError, getFriendlyErrorMessage } from "@/lib/api-client";

interface LoginAlertState {
  variant: "error" | "warning" | "info";
  title: string;
  message: string;
}

function LoginFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { login, isLoading } = useAuth();
  const { themeKey } = useTheme();

  const themeConfig = getAuthThemeConfig(themeKey);
  const isJustRegistered = searchParams.get("registered") === "true";

  const [email, setEmail] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [alert, setAlert] = useState<LoginAlertState | null>(null);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setAlert(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setAlert({
        variant: "error",
        title: "Thiếu thông tin đăng nhập",
        message: "Vui lòng nhập đầy đủ email và mật khẩu.",
      });
      return;
    }

    setIsSubmitting(true);
    try {
      const session = await login({
        email: trimmedEmail,
        password,
      });
      const target = loginReturnPath(searchParams.get("next"));
      router.replace(session.user.vaiTro === "ADMIN" && target === "/" ? "/admin/store" : target);
    } catch (error: unknown) {
      if (error instanceof ApiClientError) {
        if (error.status === 423 || error.code === "ACCOUNT_LOCKED") {
          setAlert({
            variant: "warning",
            title: "Tài khoản đang bị tạm khóa",
            message:
              error.message ||
              "Tài khoản đã bị khóa tạm 15 phút do nhập sai mật khẩu quá 5 lần.",
          });
        } else if (
          error.status === 401 ||
          error.code === "INVALID_CREDENTIALS"
        ) {
          setAlert({
            variant: "error",
            title: "Thông tin đăng nhập chưa đúng",
            message: error.message || "Email hoặc mật khẩu không chính xác.",
          });
        } else {
          setAlert({
            variant: "error",
            title: "Chưa thể đăng nhập lúc này",
            message: error.message,
          });
        }
      } else {
        setAlert({
          variant: "error",
          title: "Lỗi kết nối",
          message: getFriendlyErrorMessage(error),
        });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      {isJustRegistered ? (
        <AlertBanner
          variant="success"
          title="Đăng ký tài khoản thành công!"
          message="Tài khoản của bạn đã sẵn sàng. Vui lòng nhập email và mật khẩu để đăng nhập."
        />
      ) : null}

      {alert ? (
        <AlertBanner
          variant={alert.variant}
          title={alert.title}
          message={alert.message}
        />
      ) : null}

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {/* Ô nhập Email */}
        <div>
          <label
            htmlFor="login-email"
            className="mb-1.5 block text-sm font-semibold text-slate-800"
          >
            Email
          </label>
          <div className="relative">
            <Mail
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              id="login-email"
              name="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="Nhập địa chỉ email"
              className={`w-full rounded-lg border border-stone-300 bg-white py-2.5 pr-3.5 pl-10 text-sm text-stone-900 placeholder:text-stone-400 transition outline-none focus:border-primary ${themeConfig.focusRingClass}`}
            />
          </div>
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <label
              htmlFor="login-password"
              className="block text-sm font-semibold text-slate-800"
            >
              Mật khẩu
            </label>
          </div>

          <div className="relative">
            <Lock
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              id="login-password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Nhập mật khẩu"
              className={`w-full rounded-lg border border-stone-300 bg-white py-2.5 pr-11 pl-10 text-sm text-stone-900 placeholder:text-stone-400 transition outline-none focus:border-primary ${themeConfig.focusRingClass}`}
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
              className="absolute top-1/2 right-3 -translate-y-1/2 rounded-md p-1 text-slate-500 transition hover:text-slate-800"
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Eye className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="mt-2 flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-3 text-sm font-semibold text-white transition hover:brightness-95 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              <span>Đang đăng nhập...</span>
            </>
          ) : (
            <span>Đăng nhập</span>
          )}
        </button>
      </form>

      <p className="pt-2 text-center text-sm text-slate-600">
        Chưa có tài khoản?{" "}
        <Link
          href="/register"
          className={`font-semibold underline-offset-4 transition hover:underline ${themeConfig.linkColorClass}`}
        >
          Đăng ký ngay
        </Link>
      </p>
    </div>
  );
}

function LoginFormFallback() {
  return (
    <div className="flex items-center justify-center gap-2 py-10 text-sm text-slate-500">
      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
      <span>Đang tải biểu mẫu đăng nhập...</span>
    </div>
  );
}

export default function LoginPage() {
  return (
    <AuthShell
      title="Đăng nhập"
      description="Quản lý giỏ hàng, thiệp đã thiết kế và đơn hàng của bạn."
      backHref="/"
      backLabel="Về trang chủ"
    >
      <Suspense fallback={<LoginFormFallback />}>
        <LoginFormContent />
      </Suspense>
    </AuthShell>
  );
}