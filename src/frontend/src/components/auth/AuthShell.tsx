"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, Gift } from "lucide-react";
import { useTheme } from "@/contexts/ThemeContext";
import { seasons } from "@/config/shop";

interface AuthShellProps {
  title?: string;
  description?: string;
  backHref?: string;
  backLabel?: string;
  children: ReactNode;
}

export function AuthShell({
  title = "Đăng nhập",
  description,
  backHref = "/",
  backLabel = "Về trang chủ",
  children,
}: AuthShellProps) {
  const { themeKey } = useTheme();

  return (
    <main className="shop-auth-centered">
      <div className="shop-auth-backdrop" aria-hidden="true">
        <Image
          src={"/assets/shop/" + seasons[themeKey].photo + ".webp"}
          alt=""
          fill
          priority
          sizes="100vw"
          className="object-cover"
        />
        <div className="shop-auth-scrim" />
      </div>

      <header className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-5">
        <Link
          href="/"
          className="inline-flex items-center gap-2.5 font-serif text-xl font-bold text-white"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15 backdrop-blur-xs">
            <Gift size={20} aria-hidden="true" />
          </span>
          <span>Quà Tặng Việt</span>
        </Link>

        <Link
          href={backHref}
          className="inline-flex items-center gap-1.5 rounded-lg bg-white/15 px-3.5 py-2 text-sm font-medium text-white backdrop-blur-xs transition hover:bg-white/25"
        >
          <ArrowLeft size={15} aria-hidden="true" />
          <span>{backLabel}</span>
        </Link>
      </header>

      <div className="relative z-10 flex flex-1 items-center justify-center px-4 py-6 sm:py-10">
        <section className="shop-auth-card">
          <div className="mb-6 text-center">
            <h1 className="font-serif text-2xl font-bold tracking-tight text-ink sm:text-[28px]">
              {title}
            </h1>
            {description && (
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {description}
              </p>
            )}
          </div>
          {children}
        </section>
      </div>
    </main>
  );
}
