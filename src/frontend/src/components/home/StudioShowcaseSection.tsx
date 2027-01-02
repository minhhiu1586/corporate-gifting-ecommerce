import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

export function StudioShowcaseSection() {
  return (
    <section id="b2b-process" className="shop-note">
      <Image src="/assets/shop/card.webp" alt="Thiệp nhỏ đặt trong hộp quà" width={550} height={360} />
      <div>
        <h2>Viết vài dòng gửi người nhận</h2>
        <p>Chọn hộp quà, thêm thiệp nếu muốn rồi nhập địa chỉ giao hàng.</p>
        <Link href="/studio">Thử làm thiệp <ArrowUpRight size={18}/></Link>
      </div>
    </section>
  );
}
