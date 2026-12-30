import { StoreLink as Link } from "@/components/layout/StoreLink";
import { Building2, Gift, Mail, MapPin, Phone } from "lucide-react";

export function SiteFooter() {
  return (
    <footer className="border-t border-border bg-surface text-ink">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-4">
          {/* Cột 1: Thông tin doanh nghiệp */}
          <div className="space-y-3">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-white">
                <Gift className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="text-base font-bold text-ink">
                Quà Tặng Việt
              </span>
            </Link>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Nền tảng thương mại điện tử quà tặng doanh nghiệp B2B và cá nhân
              hóa thiệp điện tử QR. Đồng bộ bản sắc thương hiệu cho từng hộp quà
              mùa lễ.
            </p>
          </div>

          {/* Cột 2: Danh mục dịp lễ (đồng bộ param dipLe với /products) */}
          <div>
            <h2 className="text-sm font-bold tracking-wider text-ink uppercase">
              Danh mục dịp lễ
            </h2>
            <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
              <li>
                <Link href="/products?dipLe=tet" className="hover:text-primary">
                  Quà Tết Nguyên Đán
                </Link>
              </li>
              <li>
                <Link href="/products?dipLe=noel" className="hover:text-primary">
                  Quà Giáng sinh (Noel)
                </Link>
              </li>
              <li>
                <Link
                  href="/products?dipLe=womens_day"
                  className="hover:text-primary"
                >
                  Quà Quốc tế Phụ nữ 8/3
                </Link>
              </li>
              <li>
                <Link
                  href="/products?dipLe=mid_autumn"
                  className="hover:text-primary"
                >
                  Quà Tết Trung thu
                </Link>
              </li>
              <li>
                <Link
                  href="/products?dipLe=teachers_day"
                  className="hover:text-primary"
                >
                  Quà Ngày Nhà giáo 20/11
                </Link>
              </li>
            </ul>
          </div>

          {/* Cột 3: Hỗ trợ B2B */}
          <div>
            <h2 className="text-sm font-bold tracking-wider text-ink uppercase">
              Hỗ trợ doanh nghiệp B2B
            </h2>
            <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
              <li>Xuất hóa đơn VAT điện tử (PDF)</li>
              <li>Chiết khấu bậc 10 / 30 / 100 hộp</li>
              <li>Giao nhiều địa chỉ qua file CSV</li>
              <li>
                <Link href="/studio" className="hover:text-primary">
                  Thiết kế thiệp &amp; in logo Canvas Studio
                </Link>
              </li>
              <li>Miễn phí phụ phí Premium cho đơn từ 10.000.000đ</li>
            </ul>
          </div>

          {/* Cột 4: Thông tin liên hệ TP.HCM */}
          <div>
            <h2 className="text-sm font-bold tracking-wider text-ink uppercase">
              Liên hệ TP.HCM
            </h2>
            <ul className="mt-3 space-y-2.5 text-sm text-muted-foreground">
              <li className="flex items-start gap-2">
                <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <span>Công ty TNHH Quà Tặng Việt B2B</span>
              </li>
              <li className="flex items-start gap-2">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <span>Số 01 Võ Văn Ngân, TP. Thủ Đức, TP. Hồ Chí Minh</span>
              </li>
              <li className="flex items-center gap-2">
                <Phone className="h-4 w-4 shrink-0 text-primary" />
                <span>1900 6868 (08:00 – 18:00, Thứ 2 – Thứ 7)</span>
              </li>
              <li className="flex items-center gap-2">
                <Mail className="h-4 w-4 shrink-0 text-primary" />
                <span>b2b@quatangviet.vn</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-2 border-t border-border pt-6 text-xs text-muted-foreground sm:flex-row">
          <p>© 2026 Quà Tặng Việt. Bảo lưu mọi quyền.</p>
          <p>Hỗ trợ thanh toán PayOS Sandbox &amp; xuất chứng từ VAT doanh nghiệp.</p>
        </div>
      </div>
    </footer>
  );
}