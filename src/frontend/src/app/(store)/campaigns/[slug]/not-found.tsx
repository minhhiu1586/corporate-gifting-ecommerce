import Link from "next/link";
import { ArrowLeft, CalendarX2 } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function CampaignNotFound() {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-xl flex-col items-center justify-center px-4 py-16 text-center">
      <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl border border-border bg-surface text-primary shadow-xs">
        <CalendarX2 className="h-8 w-8" aria-hidden="true" />
      </div>

      <p className="font-mono text-xs font-bold tracking-widest text-primary uppercase">
        404 · Không tìm thấy chiến dịch
      </p>
      <h1 className="mt-2 font-serif text-2xl font-bold text-ink sm:text-3xl">
        Chiến dịch mùa vụ không tồn tại hoặc đã kết thúc
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
        Đường dẫn chiến dịch bạn truy cập hiện không khả dụng. Mời bạn xem các
        bộ hộp quà doanh nghiệp mới nhất tại danh mục sản phẩm.
      </p>

      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link
          href="/products"
          className={cn(
            buttonVariants({ size: "default" }),
            "bg-primary font-semibold text-white hover:opacity-95"
          )}
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Xem tất cả hộp quà</span>
        </Link>

        <Link
          href="/"
          className={cn(
            buttonVariants({ variant: "outline", size: "default" }),
            "border-border bg-surface text-ink hover:bg-page"
          )}
        >
          Về trang chủ
        </Link>
      </div>
    </div>
  );
}