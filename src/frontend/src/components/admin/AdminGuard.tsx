"use client";

import { scheduleLoad } from "@/lib/schedule-load";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import { StoreLink as Link } from "@/components/layout/StoreLink";
import {
  AlertCircle,
  Home,
  Loader2,
  LogIn,
  RefreshCw,
  ShieldAlert,
} from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useAuth } from "@/contexts/AuthContext";
import { ApiClientError, getFriendlyErrorMessage } from "@/lib/api-client";
import { cn } from "@/lib/utils";
import { pingAdmin } from "@/services/admin-service";

interface AdminGuardProps {
  children: ReactNode;
  onVerified?: (status: string) => void;
}

type GuardState =
  | { kind: "checking" }
  | { kind: "authorized"; status: string }
  | { kind: "unauthenticated" }
  | { kind: "forbidden"; message: string }
  | { kind: "error"; message: string };

export function AdminGuard(props: AdminGuardProps) {
  const { user } = useAuth();
  return <VerifiedAdmin key={user?.maNguoiDung ?? "guest"} {...props} />;
}

function VerifiedAdmin({ children, onVerified }: AdminGuardProps) {
  const { user, isAuthenticated, isLoading: isAuthLoading } = useAuth();
  const [verification, setGuardState] = useState<GuardState>({
    kind: "checking",
  });

  const verifyAdminAccess = useCallback(async () => {
    setGuardState({ kind: "checking" });
    try {
      const response = await pingAdmin();
      const statusText = response.status?.trim() ?? "";

      if (statusText === "ADMIN_OK") {
        setGuardState({ kind: "authorized", status: statusText });
        if (onVerified) {
          onVerified(statusText);
        }
        return;
      }

      setGuardState({
        kind: "forbidden",
        message: "Khu vực này chỉ dành cho quản trị viên (ADMIN).",
      });
    } catch (error: unknown) {
      if (error instanceof ApiClientError) {
        if (error.status === 403) {
          setGuardState({
            kind: "forbidden",
            message:
              error.message ||
              "Khu vực này chỉ dành cho quản trị viên (ADMIN).",
          });
          return;
        }
        if (error.status === 401) {
          setGuardState({ kind: "unauthenticated" });
          return;
        }
      }

      setGuardState({
        kind: "error",
        message: getFriendlyErrorMessage(error),
      });
    }
  }, [onVerified]);

  useEffect(() => {
    if (isAuthLoading) {
      return;
    }

    if (!isAuthenticated || !user) {
      return;
    }

    return scheduleLoad(() => verifyAdminAccess());
  }, [isAuthLoading, isAuthenticated, user, verifyAdminAccess]);

  const guardState: GuardState = isAuthenticated && user ? verification : { kind: "unauthenticated" };
  if (isAuthLoading || guardState.kind === "checking") {
    return (
      <section className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:px-8">
        <Card className="rounded-2xl border-border bg-surface text-center shadow-xs">
          <CardContent className="flex flex-col items-center gap-4 px-6 py-12">
            <Loader2
              className="h-8 w-8 animate-spin text-primary"
              aria-hidden="true"
            />
            <div className="space-y-1">
              <h1 className="text-lg font-bold text-ink">
                Đang xác thực quyền quản trị viên
              </h1>
              <p className="text-sm text-muted-foreground">
                Hệ thống đang kiểm tra phiên đăng nhập và quyền truy cập ADMIN
                từ máy chủ...
              </p>
            </div>
          </CardContent>
        </Card>
      </section>
    );
  }

  if (guardState.kind === "unauthenticated") {
    return (
      <section className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:px-8">
        <Card className="rounded-2xl border-border bg-surface text-center shadow-xs">
          <CardContent className="flex flex-col items-center gap-4 px-6 py-12">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-page text-primary">
              <LogIn className="h-6 w-6" aria-hidden="true" />
            </div>
            <div className="space-y-1">
              <h1 className="text-2xl font-bold text-ink">
                Đăng nhập để truy cập trang quản trị
              </h1>
              <p className="max-w-md text-sm text-muted-foreground">
                Vui lòng đăng nhập bằng tài khoản quản trị viên (ADMIN) để theo
                dõi đơn hàng, chiến dịch và vận hành hệ thống Quà Tặng Việt.
              </p>
            </div>
            <div className="mt-2 flex flex-wrap justify-center gap-3">
              <Link
                href="/login"
                className={cn(
                  buttonVariants({ size: "lg" }),
                  "bg-primary font-semibold text-white hover:opacity-95"
                )}
              >
                <LogIn className="h-4 w-4" aria-hidden="true" />
                <span>Đăng nhập ngay</span>
              </Link>
              <Link
                href="/"
                className={cn(
                  buttonVariants({ variant: "outline", size: "lg" }),
                  "font-semibold"
                )}
              >
                <Home className="h-4 w-4" aria-hidden="true" />
                <span>Về trang chủ</span>
              </Link>
            </div>
          </CardContent>
        </Card>
      </section>
    );
  }

  if (guardState.kind === "forbidden") {
    return (
      <section className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:px-8">
        <Card className="rounded-2xl border-amber-200 bg-surface text-center shadow-xs">
          <CardContent className="flex flex-col items-center gap-4 px-6 py-12">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-amber-50 text-amber-700">
              <ShieldAlert className="h-6 w-6" aria-hidden="true" />
            </div>
            <div className="space-y-1">
              <h1 className="text-xl font-bold text-ink">
                Khu vực này chỉ dành cho quản trị viên (ADMIN)
              </h1>
              <p className="max-w-md text-sm text-muted-foreground">
                Tài khoản hiện tại không có quyền truy cập bảng điều khiển quản
                trị. Nếu bạn cần hỗ trợ phân quyền, vui lòng liên hệ quản trị hệ
                thống.
              </p>
            </div>
            <div className="mt-2 flex flex-wrap justify-center gap-3">
              <Link
                href="/"
                className={cn(
                  buttonVariants({ size: "lg" }),
                  "bg-primary font-semibold text-white hover:opacity-95"
                )}
              >
                <Home className="h-4 w-4" aria-hidden="true" />
                <span>Quay về trang chủ</span>
              </Link>
            </div>
          </CardContent>
        </Card>
      </section>
    );
  }

  if (guardState.kind === "error") {
    return (
      <section className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:px-8">
        <Card className="rounded-2xl border-red-200 bg-surface text-center shadow-xs">
          <CardContent className="flex flex-col items-center gap-4 px-6 py-12">
            <AlertCircle className="h-10 w-10 text-red-600" aria-hidden="true" />
            <div className="space-y-1">
              <h1 className="text-xl font-bold text-ink">
                Không thể xác thực quyền quản trị
              </h1>
              <p className="max-w-md text-sm text-muted-foreground">
                {guardState.message}
              </p>
            </div>
            <div className="mt-2 flex flex-wrap justify-center gap-3">
              <Button
                type="button"
                onClick={() => void verifyAdminAccess()}
                className="bg-primary font-semibold text-white hover:opacity-95"
              >
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                <span>Thử lại</span>
              </Button>
              <Link
                href="/"
                className={cn(
                  buttonVariants({ variant: "outline", size: "default" }),
                  "font-semibold"
                )}
              >
                <Home className="h-4 w-4" aria-hidden="true" />
                <span>Về trang chủ</span>
              </Link>
            </div>
          </CardContent>
        </Card>
      </section>
    );
  }

  return <>{children}</>;
}