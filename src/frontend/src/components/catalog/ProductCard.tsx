"use client";

import { StoreLink as Link } from "@/components/layout/StoreLink";
import { Eye, Palette, Sparkles } from "lucide-react";
import { ProductImage } from "@/components/catalog/ProductImage";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { formatOccasionLabel, formatVnd } from "@/lib/catalog-utils";
import { cn } from "@/lib/utils";
import type { ProductSummaryResponse } from "@/types/catalog";

interface ProductCardProps {
  product: ProductSummaryResponse;
}

export function ProductCard({ product }: ProductCardProps) {
  const isOutOfStock = product.tonKho <= 0;
  const hasListPriceDiscount =
    typeof product.giaNiemYet === "number" &&
    product.giaNiemYet > product.giaCoBan;
  const occasionLabel = formatOccasionLabel(product.dipLe);
  const detailHref = `/products/${encodeURIComponent(product.duongDanSlug)}`;
  const studioHref = `/studio?product=${encodeURIComponent(product.duongDanSlug)}`;

  return (
    <Card className="group flex h-full flex-col overflow-hidden border-border bg-surface py-0 shadow-xs transition hover:border-primary/40 hover:shadow-md">
      {/* Khung ảnh 4:3 + Badges */}
      <Link href={detailHref} className="relative block focus:outline-none">
        <ProductImage
          src={product.anhDaiDienUrl}
          alt={product.tenHopQua}
          aspectRatio="4/3"
          occasionLabel={occasionLabel}
        />

        <div className="pointer-events-none absolute top-2.5 left-2.5 flex flex-wrap gap-1.5">
          {product.dipLe ? (
            <Badge className="border border-white/30 bg-primary text-white shadow-xs">
              {occasionLabel}
            </Badge>
          ) : null}

          {product.choPhepCaNhanHoa ? (
            <Badge
              variant="secondary"
              className="border border-border bg-surface/95 text-ink shadow-xs"
            >
              <Sparkles className="mr-1 h-3 w-3 text-primary" aria-hidden="true" />
              Cá nhân hóa
            </Badge>
          ) : null}
        </div>

        {isOutOfStock ? (
          <div className="pointer-events-none absolute top-2.5 right-2.5">
            <Badge variant="destructive" className="shadow-xs">
              Hết hàng
            </Badge>
          </div>
        ) : null}
      </Link>

      {/* Thông tin sản phẩm */}
      <CardContent className="flex flex-1 flex-col gap-2 p-4">
        {product.tenDanhMuc ? (
          <p className="text-xs font-medium text-muted-foreground">
            {product.tenDanhMuc}
          </p>
        ) : null}

        <Link
          href={detailHref}
          className="line-clamp-2 text-base leading-snug font-bold text-ink transition hover:text-primary"
        >
          {product.tenHopQua}
        </Link>

        {product.moTaNgan ? (
          <p className="line-clamp-2 text-sm leading-relaxed text-muted-foreground">
            {product.moTaNgan}
          </p>
        ) : null}

        <div className="mt-auto flex flex-wrap items-baseline gap-2 pt-2">
          <span className="text-lg font-bold text-primary">
            {formatVnd(product.giaCoBan)}
          </span>
          {hasListPriceDiscount && product.giaNiemYet !== null ? (
            <span className="text-xs text-muted-foreground line-through">
              {formatVnd(product.giaNiemYet)}
            </span>
          ) : null}
          <span className="text-xs text-muted-foreground">/ hộp</span>
        </div>
      </CardContent>

      {/* 2 nút hành động */}
      <CardFooter className="grid grid-cols-2 gap-2 border-t border-border bg-page/50 p-3">
        <Link
          href={detailHref}
          className={cn(
            buttonVariants({ variant: "outline", size: "sm" }),
            "w-full border-border bg-surface text-ink hover:border-primary hover:bg-page"
          )}
        >
          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Xem chi tiết</span>
        </Link>

        {product.choPhepCaNhanHoa && !isOutOfStock ? (
          <Link
            href={studioHref}
            className={cn(
              buttonVariants({ variant: "default", size: "sm" }),
              "w-full bg-primary text-white hover:opacity-95"
            )}
          >
            <Palette className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Thiết kế</span>
          </Link>
        ) : (
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled
            className="w-full"
          >
            <Palette className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isOutOfStock ? "Hết hàng" : "Không hỗ trợ"}</span>
          </Button>
        )}
      </CardFooter>
    </Card>
  );
}