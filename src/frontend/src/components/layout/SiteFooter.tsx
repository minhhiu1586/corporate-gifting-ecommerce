import Link from "next/link";
import { ArrowUp, Gift, Mail, MapPin, Phone } from "lucide-react";

export function SiteFooter() {
  return (
    <footer className="shop-footer">
      <div className="mx-auto max-w-7xl px-5 pt-12 pb-8 lg:px-8">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-3.5">
            <Link href="/" className="inline-flex items-center gap-2.5 text-white">
              <Gift size={24} aria-hidden="true" />
              <strong className="font-serif text-xl tracking-tight">Quà Tặng Việt</strong>
            </Link>
            <p className="text-sm leading-relaxed text-white/80">
              Cửa hàng hộp quà tặng doanh nghiệp và cá nhân hóa thiệp chúc mừng. Hỗ trợ in logo, giao nhiều địa chỉ và xuất hóa đơn VAT.
            </p>
          </div>

          <div>
            <h2 className="text-xs font-semibold tracking-widest text-white/70 uppercase">
              Dịp lễ nổi bật
            </h2>
            <ul className="mt-3.5 space-y-2.5 text-sm text-white/90">
              <li><Link href="/products?dipLe=tet">Quà Tết Nguyên Đán</Link></li>
              <li><Link href="/products?dipLe=noel">Quà Giáng sinh</Link></li>
              <li><Link href="/products?dipLe=womens_day">Quà Quốc tế Phụ nữ 8/3</Link></li>
              <li><Link href="/products?dipLe=mid_autumn">Quà Tết Trung thu</Link></li>
              <li><Link href="/products?dipLe=teachers_day">Quà Nhà giáo Việt Nam 20/11</Link></li>
            </ul>
          </div>

          <div>
            <h2 className="text-xs font-semibold tracking-widest text-white/70 uppercase">
              Dịch vụ đặt quà
            </h2>
            <ul className="mt-3.5 space-y-2.5 text-sm text-white/90">
              <li><Link href="/studio">Thiết kế thiệp và chữ ký điện tử</Link></li>
              <li><Link href="/products?customizable=true">Hộp quà hỗ trợ in thiệp riêng</Link></li>
              <li><Link href="/products?minPrice=300000&maxPrice=500000">Quà tặng theo mức ngân sách</Link></li>
              <li><Link href="/#huong-dan">Câu hỏi thường gặp</Link></li>
            </ul>
          </div>

          <div>
            <h2 className="text-xs font-semibold tracking-widest text-white/70 uppercase">
              Liên hệ
            </h2>
            <ul className="mt-3.5 space-y-3 text-sm text-white/90">
              <li className="flex items-start gap-2.5">
                <MapPin size={16} className="mt-0.5 shrink-0 text-white/75" aria-hidden="true" />
                <span>Số 01 Võ Văn Ngân, Thủ Đức, TP. Hồ Chí Minh</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone size={16} className="shrink-0 text-white/75" aria-hidden="true" />
                <span>1900 6868 (08:00 - 18:00)</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail size={16} className="shrink-0 text-white/75" aria-hidden="true" />
                <span>lienhe@quatangviet.vn</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-white/15 pt-6 pr-16 text-xs text-white/75">
          <p>© 2027 Quà Tặng Việt. Đồ án học tập sử dụng đơn hàng và đánh giá minh họa.</p>
          <a href="#dau-trang" className="inline-flex items-center gap-1.5 font-medium text-white">
            Lên đầu trang
            <ArrowUp size={15} aria-hidden="true" />
          </a>
        </div>
      </div>
    </footer>
  );
}
