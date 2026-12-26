import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowLeft, Loader2 } from "lucide-react";
import { LoginForm } from "@/components/LoginForm";

export const metadata: Metadata = {
  title: "Đăng nhập | Quà Tặng Việt",
};

function LoginFormFallback() {
  return (
    <div className="flex w-full max-w-md items-center justify-center gap-2 rounded-2xl border border-[var(--border)] bg-[var(--bg-surface)] p-10 text-sm text-[var(--text-muted)] shadow-sm">
      <Loader2 className="h-4 w-4 animate-spin" />
      <span>Đang tải biểu mẫu đăng nhập...</span>
    </div>
  );
}

export default function LoginPage() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-5xl flex-col items-center justify-center px-4 py-10">
      <div className="mb-4 w-full max-w-md">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--text-muted)] transition hover:text-[var(--text-primary)]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Về trang chủ</span>
        </Link>
      </div>
      <Suspense fallback={<LoginFormFallback />}>
        <LoginForm />
      </Suspense>
    </main>
  );
}