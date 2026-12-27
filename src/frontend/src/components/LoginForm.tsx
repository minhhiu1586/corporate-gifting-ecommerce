"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff, Loader2, LogIn } from "lucide-react";
import { AlertBanner } from "@/components/AlertBanner";
import { useAuth } from "@/contexts/AuthContext";
import { ApiClientError, getFriendlyErrorMessage } from "@/lib/api-client";

interface LoginAlert {
  variant: "error" | "warning";
  title: string;
  message: string;
}

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { login } = useAuth();

  const isJustRegistered = searchParams.get("registered") === "true";

  const [email, setEmail] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [alert, setAlert] = useState<LoginAlert | null>(null);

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
    <div className="w-full max-w-md rounded-2xl border border-[var(--border)] bg-[var(--bg-surface)] p-6 shadow-sm sm:p-8">
      <div className="mb-6 space-y-1.5 text-center">
        <p className="text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
          Quà Tặng Việt
        </p>
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">
          Đăng nhập hệ thống
        </h1>
        <p className="text-sm text-[var(--text-muted-foreground)]">
          Đăng nhập để thiết kế thiệp, đặt combo B2B và theo dõi đơn hàng.
        </p>
      </div>

      {isJustRegistered ? (
        <div className="mb-5">
          <AlertBanner
            variant="success"
            title="Đăng ký tài khoản thành công!"
            message="Tài khoản của bạn đã sẵn sàng. Vui lòng nhập email và mật khẩu để đăng nhập."
          />
        </div>
      ) : null}

      {alert ? (
        <div className="mb-5">
          <AlertBanner
            variant={alert.variant}
            title={alert.title}
            message={alert.message}
          />
        </div>
      ) : null}

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div>
          <label
            htmlFor="login-email"
            className="mb-1.5 block text-sm font-medium text-[var(--text-primary)]"
          >
            Email
          </label>
          <input
            id="login-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="email@congty.vn"
            className="w-full rounded-xl border border-[var(--border)] bg-white px-3.5 py-2.5 text-sm text-[var(--text-primary)] outline-none transition focus:border-[var(--primary)] focus:ring-2 focus:ring-slate-900/10"
          />
        </div>

        <div>
          <label
            htmlFor="login-password"
            className="mb-1.5 block text-sm font-medium text-[var(--text-primary)]"
          >
            Mật khẩu
          </label>
          <div className="relative">
            <input
              id="login-password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Nhập mật khẩu của bạn"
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
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--primary)] px-4 py-3 text-sm font-semibold text-white transition hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Đang xác thực...</span>
            </>
          ) : (
            <>
              <LogIn className="h-4 w-4" />
              <span>Đăng nhập</span>
            </>
          )}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-[var(--text-muted-foreground)]">
        Chưa có tài khoản?{" "}
        <Link
          href="/register"
          className="font-semibold text-[var(--primary)] underline-offset-4 hover:underline"
        >
          Đăng ký ngay
        </Link>
      </p>
    </div>
  );
}