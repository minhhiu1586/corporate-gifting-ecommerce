"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { useTheme } from "@/contexts/ThemeContext";
import { CampaignCountdown } from "@/components/home/CampaignCountdown";
import { seasons } from "@/config/shop";

export function CampaignHeroBanner() {
  const { campaign, themeKey, isPreviewMode } = useTheme();
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [failed, setFailed] = useState<string[]>([]);
  const dragStartX = useRef<number | null>(null);
  const season = seasons[themeKey];
  const active = Boolean(!isPreviewMode && campaign.maChienDich && campaign.duongDanSlug?.trim()
    && !campaign.duongDanSlug.startsWith("ngay-thuong-"));
  const slides = [
    { ...season, title: active ? campaign.tenChienDich.split(/ [—–] /)[0] : season.title,
      href: active ? "/campaigns/" + encodeURIComponent(campaign.duongDanSlug ?? "") : "/products", action: "Chọn quà" },
    { title: "Gửi kèm một lời chúc", photo: "card", label: "Thiệp của bạn", href: "/studio", action: "Làm thiệp" },
    { title: "Quà dưới 500.000đ", photo: "thanks", label: "Theo ngân sách", href: "/products?maxPrice=499999", action: "Xem hộp quà" },
  ];
  const slide = slides[index];
  const cover = (url?: string | null) => !isPreviewMode && index === 0 && url && /^(https:\/\/|\/assets\/)/.test(url) && !failed.includes(url) ? url : undefined;
  const desktop = cover(campaign.bannerDesktopUrl) ?? cover(campaign.bannerUrl);
  const mobile = cover(campaign.bannerMobileUrl);
  const move = (by: number) => setIndex((current) => (current + by + slides.length) % slides.length);

  useEffect(() => {
    if (paused || slides.length <= 1) return;
    if (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }
    const timer = window.setInterval(() => {
      setIndex((current) => (current + 1) % slides.length);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [paused, slides.length]);

  return (
    <div className="shop-lead">
    <section
      className="hero-shop cursor-grab select-none active:cursor-grabbing"
      data-photo={desktop || mobile ? "custom" : slide.photo}
      aria-label="Bộ sưu tập quà"
      aria-roledescription="Trình chiếu"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => {
        setPaused(false);
        dragStartX.current = null;
      }}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
      onPointerDown={(event) => {
        if ((event.target as HTMLElement).closest("a, button")) return;
        dragStartX.current = event.clientX;
      }}
      onPointerUp={(event) => {
        if (dragStartX.current === null) return;
        const delta = event.clientX - dragStartX.current;
        dragStartX.current = null;
        if (Math.abs(delta) >= 40) {
          move(delta < 0 ? 1 : -1);
        }
      }}
    >
      <div className="hero-photo" key={slide.photo + index}>
        <Image src={"/assets/shop/" + slide.photo + ".webp"} alt="" fill priority sizes="(max-width: 700px) 100vw, 54vw" />
        {(desktop || mobile) && <picture>
          {mobile && <source media="(max-width: 700px)" srcSet={mobile} />}
          <Image fill unoptimized src={desktop ?? mobile!} alt="" onError={event => {
            const bad = event.currentTarget.currentSrc;
            setFailed(list => [...list, ...[desktop,mobile].filter((url): url is string => !!url && new URL(url, location.href).href === bad)]);
          }} />
        </picture>}
      </div>
      <div className="hero-copy" aria-live="polite">
        <p>{slide.label}</p>
        <h1>{slide.title}</h1>
        {active && index === 0 && campaign.ngayKetThuc && <CampaignCountdown endDateIso={campaign.ngayKetThuc} />}
        <Link href={slide.href} className="shop-cta">{slide.action}<ArrowRight size={18} /></Link>
      </div>
      <div className="hero-controls">
        <button aria-label="Ảnh trước" onClick={() => move(-1)}><ChevronLeft size={19}/></button>
        {slides.map((item,i) => <button key={item.href} aria-label={item.label} aria-pressed={index === i} onClick={() => setIndex(i)}><span /></button>)}
        <button aria-label="Ảnh tiếp theo" onClick={() => move(1)}><ChevronRight size={19}/></button>
      </div>
    </section>
    <div className="shop-promos">
      <Link href="/products?customizable=true">
        <Image src="/assets/shop/thanks.webp" alt="" fill sizes="(max-width: 900px) 50vw, 30vw"/>
        <span>Tự thiết kế</span>
        <strong>Quà kèm thiệp</strong>
        <ArrowRight aria-hidden="true"/>
      </Link>
      <Link href="/products?maxPrice=299999">
        <Image src="/assets/shop/tea.webp" alt="" fill sizes="(max-width: 900px) 50vw, 30vw"/>
        <span>Quà dưới</span>
        <strong>300.000đ</strong>
        <ArrowRight aria-hidden="true"/>
      </Link>
    </div>
    </div>
  );
}
