import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

export function CorporateOrderProcess() {
  return (
    <section aria-label="Ưu đãi đặt quà doanh nghiệp" className="editorial-banner">
      <Image
        src="/assets/shop/lotus.webp"
        alt="Hộp quà doanh nghiệp Quà Tặng Việt"
        fill
        sizes="100vw"
        className="object-cover"
      />
      <div className="editorial-overlay" />
      <div className="editorial-body">
        <span className="editorial-kicker">Quà tặng doanh nghiệp</span>
        <h2 className="editorial-title">
          Chiết khấu đến 15% cho đơn từ 10 hộp
        </h2>
        <div className="editorial-actions">
          <Link href="/products" className="editorial-btn-primary">
            Xem hộp quà
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}
