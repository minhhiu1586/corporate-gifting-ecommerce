import { GiftChat } from "@/components/store/GiftChat";
import type { ReactNode } from "react";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { DevThemeSwitcher } from "@/components/seasonal/DevThemeSwitcher";
import { LazySeasonalEffectLayer } from "@/components/seasonal/LazySeasonalEffectLayer";

interface StoreLayoutProps {
  children: ReactNode;
}

export default function StoreLayout({ children }: StoreLayoutProps) {
  return (
    <div id="dau-trang" className="flex min-h-screen flex-col bg-page text-ink">
      <DevThemeSwitcher />
      <SiteHeader />
      <main className="flex-1">{children}</main>
      <GiftChat/>
      <SiteFooter />
      <LazySeasonalEffectLayer />
    </div>
  );
}
