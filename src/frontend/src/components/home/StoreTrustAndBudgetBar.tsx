import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

const FEATURED_BANNERS = [
  {
    eyebrow: "Quà tặng đối tác",
    title: "Hộp quà cao cấp từ 500.000đ",
    cta: "Khám phá ngay",
    href: "/products?minPrice=500000",
    image: "/assets/shop/festive.webp",
  },
  {
    eyebrow: "Ưa chuộng nhất",
    title: "Bộ trà & hạt tuyển chọn",
    cta: "Xem bộ sưu tập",
    href: "/products?minPrice=300000&maxPrice=500000",
    image: "/assets/shop/oolong.webp",
  },
  {
    eyebrow: "Cá nhân hóa",
    title: "Tự thiết kế thiệp & chữ ký QR",
    cta: "Mở Studio",
    href: "/studio",
    image: "/assets/shop/flowers.webp",
  },
];

export function StoreTrustAndBudgetBar() {
  return (
    <section aria-label="Bộ sưu tập nổi bật" className="promo-trio">
      {FEATURED_BANNERS.map((banner) => (
        <Link key={banner.href} href={banner.href} className="promo-tile group">
          <Image
            src={banner.image}
            alt={banner.title}
            fill
            sizes="(max-width: 767px) 100vw, 33vw"
            className="object-cover transition-transform duration-500 group-hover:scale-105"
          />
          <div className="promo-overlay" />
          <div className="promo-content">
            <span>{banner.eyebrow}</span>
            <h3>{banner.title}</h3>
            <p>
              {banner.cta}
              <ArrowRight size={15} aria-hidden="true" />
            </p>
          </div>
        </Link>
      ))}
    </section>
  );
}
