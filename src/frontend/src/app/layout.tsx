import { Suspense } from "react";
import { PageActivity } from "@/components/store/Activity";
import "./commerce.css";
import type { Metadata } from "next";
import { Be_Vietnam_Pro, Inter, Merriweather } from "next/font/google";
import type { ReactNode } from "react";
import { AppProviders } from "@/components/AppProviders";
import { DEFAULT_SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "@/lib/seo";
import { cn } from "@/lib/utils";
import "./globals.css";
import "./shop.css";
import "./storefront.css";

const beVietnamPro = Be_Vietnam_Pro({
  subsets: ["vietnamese", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-be-vietnam-pro",
  display: "swap",
});

const inter = Inter({
  subsets: ["vietnamese", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-inter",
  display: "swap",
});

const merriweather = Merriweather({
  subsets: ["vietnamese", "latin"],
  weight: ["400", "700"],
  variable: "--font-merriweather",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Quà Tặng Việt - Quà tặng doanh nghiệp",
    template: "%s | Quà Tặng Việt",
  },
  description: DEFAULT_SITE_DESCRIPTION,
  keywords: [
    "quà tặng doanh nghiệp",
    "hộp quà doanh nghiệp",
    "quà Trung thu doanh nghiệp",
    "quà Giáng sinh công ty",
    "cá nhân hóa thiệp QR",
    "in logo hộp quà",
    "giao quà nhiều địa chỉ",
    "Quà Tặng Việt",
  ],
  openGraph: {
    type: "website",
    locale: "vi_VN",
    siteName: SITE_NAME,
    title: "Quà Tặng Việt - Quà tặng doanh nghiệp",
    description: DEFAULT_SITE_DESCRIPTION,
    url: SITE_URL,
  },
  twitter: {
    card: "summary_large_image",
    title: "Quà Tặng Việt - Quà tặng doanh nghiệp",
    description: DEFAULT_SITE_DESCRIPTION,
  },
  robots: {
    index: false,
    follow: true,
  },
};

interface RootLayoutProps {
  children: ReactNode;
}

export default function RootLayout({ children }: RootLayoutProps) {
  return (
    <html
      lang="vi"
      data-theme="default"
      className={cn(
        beVietnamPro.variable,
        inter.variable,
        merriweather.variable,
        "font-sans"
      )}
    >
      <body className="min-h-screen antialiased">
        <aside className="bg-stone-900 px-4 py-2 text-center text-xs leading-5 text-white">Bản demo Quà Tặng Việt. Đơn hàng, đánh giá và thống kê có dữ liệu minh họa. Chuyển khoản PayOS là giao dịch thật.</aside>
        <AppProviders><Suspense fallback={null}><PageActivity /></Suspense>{children}</AppProviders>
      </body>
    </html>
  );
}