import type { Metadata } from "next";
import { Be_Vietnam_Pro, Inter, Merriweather } from "next/font/google";
import type { ReactNode } from "react";
import { AppProviders } from "@/components/AppProviders";
import "./globals.css";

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
  title: "Quà Tặng Việt — Quà tặng doanh nghiệp & Cá nhân hóa thiệp",
  description:
    "Hệ thống thương mại điện tử quà tặng doanh nghiệp B2B, cá nhân hóa thiệp Canvas Studio và giao nhiều địa chỉ.",
};

interface RootLayoutProps {
  children: ReactNode;
}

export default function RootLayout({ children }: RootLayoutProps) {
  return (
    <html
      lang="vi"
      data-theme="default"
      className={`${beVietnamPro.variable} ${inter.variable} ${merriweather.variable}`}
    >
      <body className="min-h-screen antialiased">
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}