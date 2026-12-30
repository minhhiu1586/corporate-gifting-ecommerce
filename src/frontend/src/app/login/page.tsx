"use client";

import { Suspense, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff, Loader2, Lock, LogIn, Mail } from "lucide-react";
import { AlertBanner } from "@/components/AlertBanner";
import { AuthShell } from "@/components/auth/AuthShell";
import { getAuthThemeConfig } from "@/config/auth-themes";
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
  const { login } = useAuth();
  const { themeKey } = useTheme();

  const themeConfig = getAuthThemeConfig(themeKey);
  const isJustRegistered = searchParams.get("registered") === "true";

  const [email, setEmail] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [alert, setAlert] = useState<LoginAlertState | null>(null);

  const handleForgotPasswordClick = (
    event: React.MouseEvent<HTMLAnchorElement>
  ) => {
    event.preventDefault();
    setAlert({
      variant: "info",
      title: "Hỗ trợ đặt lại mật khẩu",
      message:
        "Tính năng khôi phục mật khẩu tự động đang được hoàn thiện. Vui lòng liên hệ bộ phận B2B qua b2b@quatangviet.vn hoặc hotline 1900 6868 để được cấp lại nhanh.",
    });
  };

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
      await login({
        email: trimmedEmail,
        password,
      });
      router.push("/");
    } catch (error: unknown) {
      if (error instanceof ApiClientError) {
        if (error.status === 423 || error.code === "ACCOUNT_LOCKED") {
          setAlert({
            variant: "warning",
            title: "Tài khoản bị tạm khóa (423 ACCOUNT_LOCKED)",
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
            title: "Sai thông tin đăng nhập (401 INVALID_CREDENTIALS)",
            message: error.message || "Email hoặc mật khẩu không chính xác.",
          });
        } else {
          setAlert({
            variant: "error",
            title: `Không thể đăng nhập (${error.status})`,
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
              placeholder="email@congty.vn"
              className={`w-full rounded-xl border border-slate-300 bg-slate-50/70 py-2.5 pr-3.5 pl-10 text-sm text-slate-900 placeholder:text-slate-400 transition outline-none focus:bg-white ${themeConfig.focusRingClass}`}
            />
          </div>
        </div>

        {/* Ô nhập Mật khẩu + link Quên mật khẩu? */}
        <div>
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <label
              htmlFor="login-password"
              className="block text-sm font-semibold text-slate-800"
            >
              Mật khẩu
            </label>
            <Link
              href="#quen-mat-khau"
              onClick={handleForgotPasswordClick}
              className={`text-xs font-semibold underline-offset-4 transition hover:underline ${themeConfig.linkColorClass}`}
            >
              Quên mật khẩu?
            </Link>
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
              placeholder="Nhập mật khẩu của bạn"
              className={`w-full rounded-xl border border-slate-300 bg-slate-50/70 py-2.5 pr-11 pl-10 text-sm text-slate-900 placeholder:text-slate-400 transition outline-none focus:bg-white ${themeConfig.focusRingClass}`}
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

        {/* Nút Đăng nhập full-width gradient + đổ bóng mềm theo theme */}
        <button
          type="submit"
          disabled={isSubmitting}
          style={{
            backgroundImage: themeConfig.buttonGradient,
            boxShadow: themeConfig.buttonShadow,
          }}
          className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold text-white transition hover:brightness-105 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              <span>Đang xác thực...</span>
            </>
          ) : (
            <>
              <LogIn className="h-4 w-4" aria-hidden="true" />
              <span>Đăng nhập</span>
            </>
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
      title="Đăng nhập hệ thống"
      description="Đăng nhập để thiết kế thiệp, đặt combo B2B và theo dõi đơn hàng."
      backHref="/"
      backLabel="Về trang chủ"
    >
      <Suspense fallback={<LoginFormFallback />}>
        <LoginFormContent />
      </Suspense>
    </AuthShell>
  );
}