import { StoreLink as Link } from "@/components/layout/StoreLink";
import {
  ArrowRight,
  CheckCircle2,
  FileSpreadsheet,
  Gift,
  ImageUp,
  Palette,
  PenTool,
  QrCode,
  Type,
} from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export function StudioShowcaseSection() {
  return (
    <section
      id="b2b-process"
      aria-label="Giới thiệu Canvas Studio và quy trình đặt quà B2B"
      className="scroll-mt-24 space-y-6"
    >
      <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold tracking-wider text-primary uppercase">
            Cá nhân hóa thương hiệu
          </p>
          <h2 className="mt-0.5 text-2xl font-bold text-ink">
            Canvas Studio &amp; Quy trình đặt quà B2B
          </h2>
        </div>
        <p className="text-sm text-muted-foreground">
          Miễn phí phụ phí Premium (+20.000₫/hộp) cho đơn từ 10.000.000₫
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Cột trái: Giới thiệu Canvas Studio */}
        <Card className="overflow-hidden border-border bg-surface py-0 shadow-xs">
          <div className="border-b border-border bg-primary px-6 py-5 text-white">
            <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-amber-200 uppercase">
              <Palette className="h-4 w-4" aria-hidden="true" />
              <span>Trình thiết kế thiệp trực tuyến</span>
            </div>
            <h3 className="mt-1.5 font-serif text-xl font-bold">
              Canvas Studio — Tạo thiệp doanh nghiệp trong 2 phút
            </h3>
            <p className="mt-1 text-sm text-white/85">
              Xem trước trực tiếp thiệp &amp; hộp quà, lưu thiết kế đồng bộ vào
              đơn hàng.
            </p>
          </div>

          <CardContent className="space-y-4 p-6">
            {/* Mock preview thiệp */}
            <div className="rounded-2xl border border-dashed border-border bg-page p-5">
              <div className="flex items-center justify-between gap-3 border-b border-border pb-3">
                <span className="rounded-md bg-primary px-2.5 py-1 text-[11px] font-bold text-white">
                  LOGO CÔNG TY
                </span>
                <span className="text-xs font-medium text-muted-foreground">
                  Mẫu Premium · Miễn phí đơn ≥ 10M
                </span>
              </div>

              <div className="py-4 text-center">
                <p className="font-serif text-lg font-bold text-ink">
                  Trân Trọng Tri Ân Đối Tác Đồng Hành
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Kính chúc Quý đối tác một mùa lễ An Khang — Thịnh Vượng
                </p>
              </div>

              <div className="flex items-center justify-between border-t border-border pt-3 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1.5 font-medium text-ink">
                  <PenTool className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                  Chữ ký điện tử (PNG trong)
                </span>
                <span className="inline-flex items-center gap-1.5 font-medium text-ink">
                  <QrCode className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                  Mã QR Video lời chúc
                </span>
              </div>
            </div>

            {/* 4 tính năng nổi bật của Canvas Studio */}
            <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <li className="flex items-start gap-2.5 rounded-xl border border-border bg-page/60 p-3">
                <Type
                  className="mt-0.5 h-4 w-4 shrink-0 text-primary"
                  aria-hidden="true"
                />
                <div className="text-xs">
                  <p className="font-bold text-ink">7 Font tiếng Việt</p>
                  <p className="text-muted-foreground">
                    Tiêu chuẩn &amp; Premium Calligraphy
                  </p>
                </div>
              </li>

              <li className="flex items-start gap-2.5 rounded-xl border border-border bg-page/60 p-3">
                <ImageUp
                  className="mt-0.5 h-4 w-4 shrink-0 text-primary"
                  aria-hidden="true"
                />
                <div className="text-xs">
                  <p className="font-bold text-ink">Upload Logo ≤ 5MB</p>
                  <p className="text-muted-foreground">
                    Hỗ trợ PNG nền trong &amp; JPG
                  </p>
                </div>
              </li>

              <li className="flex items-start gap-2.5 rounded-xl border border-border bg-page/60 p-3">
                <PenTool
                  className="mt-0.5 h-4 w-4 shrink-0 text-primary"
                  aria-hidden="true"
                />
                <div className="text-xs">
                  <p className="font-bold text-ink">Chữ ký điện tử</p>
                  <p className="text-muted-foreground">
                    Ký tay trực tiếp, chèn nền trong suốt
                  </p>
                </div>
              </li>

              <li className="flex items-start gap-2.5 rounded-xl border border-border bg-page/60 p-3">
                <QrCode
                  className="mt-0.5 h-4 w-4 shrink-0 text-primary"
                  aria-hidden="true"
                />
                <div className="text-xs">
                  <p className="font-bold text-ink">QR Video lời chúc</p>
                  <p className="text-muted-foreground">
                    Người nhận quét mở phong bì số
                  </p>
                </div>
              </li>
            </ul>
          </CardContent>
        </Card>

        {/* Cột phải: 3 bước đặt quà B2B */}
        <Card className="flex flex-col justify-between border-border bg-surface p-6 shadow-xs">
          <div className="space-y-5">
            <div>
              <span className="inline-flex items-center rounded-full border border-border bg-page px-3 py-1 text-xs font-semibold text-primary">
                Quy trình B2B tối ưu vận hành
              </span>
              <h3 className="mt-2.5 text-xl font-bold text-ink">
                Đặt quà doanh nghiệp chỉ với 3 bước
              </h3>
              <p className="mt-1 text-sm text-muted-foreground">
                Phù hợp cho phòng Hành chính Nhân sự, Marketing và đội ngũ chăm
                sóc khách hàng VIP.
              </p>
            </div>

            <ol className="space-y-4">
              <li className="flex items-start gap-3.5 rounded-2xl border border-border bg-page/60 p-4">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary text-sm font-bold text-white">
                  1
                </span>
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Gift className="h-4 w-4 text-primary" aria-hidden="true" />
                    <h4 className="text-sm font-bold text-ink">
                      Chọn hộp quà &amp; bậc chiết khấu B2B
                    </h4>
                  </div>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    Hệ thống tự động áp dụng mức giá ưu đãi theo các mốc số
                    lượng (10 / 30 / 100 hộp) và tính tạm tính minh bạch.
                  </p>
                </div>
              </li>

              <li className="flex items-start gap-3.5 rounded-2xl border border-border bg-page/60 p-4">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary text-sm font-bold text-white">
                  2
                </span>
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Palette
                      className="h-4 w-4 text-primary"
                      aria-hidden="true"
                    />
                    <h4 className="text-sm font-bold text-ink">
                      Cá nhân hóa thiệp tại Canvas Studio
                    </h4>
                  </div>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    Chèn logo doanh nghiệp, chữ ký ban lãnh đạo và mã QR dẫn tới
                    trang lời chúc/video dành riêng cho người nhận.
                  </p>
                </div>
              </li>

              <li className="flex items-start gap-3.5 rounded-2xl border border-border bg-page/60 p-4">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary text-sm font-bold text-white">
                  3
                </span>
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <FileSpreadsheet
                      className="h-4 w-4 text-primary"
                      aria-hidden="true"
                    />
                    <h4 className="text-sm font-bold text-ink">
                      Upload CSV giao nhiều địa chỉ &amp; xuất VAT
                    </h4>
                  </div>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    Phân bổ số hộp cho nhiều đối tác/chi nhánh, tính phí giao
                    hàng từng điểm trên bản đồ và tải hóa đơn VAT PDF.
                  </p>
                </div>
              </li>
            </ol>
          </div>

          <div className="mt-6 flex flex-col gap-3 border-t border-border pt-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
              <CheckCircle2
                className="h-4 w-4 shrink-0 text-emerald-600"
                aria-hidden="true"
              />
              <span>Hỗ trợ xuất hóa đơn VAT điện tử đầy đủ</span>
            </div>

            <Link
              href="/studio"
              className={cn(
                buttonVariants({ size: "default" }),
                "bg-primary font-semibold text-white hover:opacity-95"
              )}
            >
              <Palette className="h-4 w-4" aria-hidden="true" />
              <span>Mở Canvas Studio</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </Card>
      </div>
    </section>
  );
}