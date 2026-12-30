import Link from "next/link";
import { ArrowLeft, PackageSearch } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function ProductNotFound() {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-xl flex-col items-center justify-center px-4 py-16 text-center">
      <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl border border-border bg-surface text-primary shadow-xs">
        <PackageSearch className="h-8 w-8" aria-hidden="true" />
      </div>

      <p className="font-mono text-xs font-bold tracking-widest text-primary uppercase">
        404 · Không tìm thấy hộp quà
      </p>
      <h1 className="mt-2 font-serif text-2xl font-bold text-ink sm:text-3xl">
        Hộp quà này không tồn tại hoặc đã ngừng kinh doanh
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
        Đường dẫn sản phẩm có thể đã thay đổi. Mời bạn quay lại danh sách để xem
        các bộ combo quà tặng doanh nghiệp mới nhất.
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
          <span>Quay về danh sách hộp quà</span>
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