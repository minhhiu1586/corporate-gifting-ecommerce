"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Barcode,
  Box,
  ChevronRight,
  FileCheck2,
  FileSpreadsheet,
  Loader2,
  RotateCcw,
  Scale,
  Sparkles,
  Stamp,
} from "lucide-react";
import { ProductImage } from "@/components/catalog/ProductImage";
import { ComboItemsList } from "@/components/product-detail/ComboItemsList";
import { QuantityTierCalculator } from "@/components/product-detail/QuantityTierCalculator";
import { RelatedProducts } from "@/components/product-detail/RelatedProducts";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getFriendlyErrorMessage } from "@/lib/api-client";
import { formatOccasionLabel, formatVnd } from "@/lib/catalog-utils";
import { catalogService } from "@/services/catalog-service";
import type { ProductDetailResponse } from "@/types/catalog";

interface ProductDetailViewProps {
  slug: string;
  initialDetail: ProductDetailResponse | null;
  initialError: string | null;
}

export function ProductDetailView({
  slug,
  initialDetail,
  initialError,
}: ProductDetailViewProps) {
  const [detail, setDetail] = useState<ProductDetailResponse | null>(
    initialDetail
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(initialError);
  const [isRetrying, setIsRetrying] = useState<boolean>(false);

  const handleRetry = async () => {
    setIsRetrying(true);
    setErrorMessage(null);
    try {
      const fresh = await catalogService.getProductBySlug(slug);
      setDetail(fresh);
    } catch (error: unknown) {
      setErrorMessage(getFriendlyErrorMessage(error));
    } finally {
      setIsRetrying(false);
    }
  };

  if (errorMessage || !detail) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <div
          role="alert"
          className="flex flex-col items-center gap-3 rounded-2xl border border-red-200 bg-red-50/70 p-8 text-center"
        >
          <AlertCircle className="h-9 w-9 text-red-600" aria-hidden="true" />
          <h1 className="text-lg font-bold text-red-900">
            Không thể tải thông tin hộp quà
          </h1>
          <p className="text-sm text-red-800">
            {errorMessage ?? "Đã xảy ra sự cố khi kết nối tới máy chủ."}
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            <Button
              type="button"
              onClick={handleRetry}
              disabled={isRetrying}
              className="bg-primary text-white"
            >
              {isRetrying ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
              )}
              <span>Thử lại</span>
            </Button>
            <Link
              href="/products"
              className="inline-flex items-center rounded-lg border border-border bg-surface px-4 py-2 text-sm font-semibold text-ink hover:bg-page"
            >
              Quay về danh sách sản phẩm
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const { hopQua, moTaChiTiet, thanhPhanCombo, chietKhauSoLuong } = detail;
  const occasionLabel = formatOccasionLabel(hopQua.dipLe);
  const isOutOfStock = hopQua.tonKho <= 0;
  const hasListPriceDiscount =
    typeof hopQua.giaNiemYet === "number" &&
    hopQua.giaNiemYet > hopQua.giaCoBan;

  return (
    <div className="mx-auto max-w-7xl space-y-10 px-4 py-8 pb-28 sm:px-6 md:pb-12 lg:px-8">
      {/* Breadcrumb */}
      <nav
        aria-label="Đường dẫn trang"
        className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-muted-foreground sm:text-sm"
      >
        <Link href="/" className="transition hover:text-primary">
          Trang chủ
        </Link>
        <ChevronRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <Link href="/products" className="transition hover:text-primary">
          Sản phẩm
        </Link>
        {hopQua.tenDanhMuc ? (
          <>
            <ChevronRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <Link
              href={
                hopQua.danhMucSlug
                  ? `/products?category=${encodeURIComponent(hopQua.danhMucSlug)}`
                  : "/products"
              }
              className="transition hover:text-primary"
            >
              {hopQua.tenDanhMuc}
            </Link>
          </>
        ) : null}
        <ChevronRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span className="font-semibold text-ink">{hopQua.tenHopQua}</span>
      </nav>

      {/* Bố cục 2 cột Desktop, 1 cột Mobile */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
        {/* Cột trái: Ảnh + Thông số nhanh + Thành phần combo + Mô tả chi tiết */}
        <div className="space-y-6 lg:col-span-7">
          <div className="overflow-hidden rounded-3xl border border-border bg-surface shadow-xs">
            <ProductImage
              src={hopQua.anhDaiDienUrl}
              alt={hopQua.tenHopQua}
              aspectRatio="4/3"
              priority
              sizes="(max-width: 1024px) 100vw, 58vw"
              occasionLabel={occasionLabel}
            />
          </div>

          {/* Thông số nhanh & Cam kết B2B */}
          <Card className="border-border bg-surface shadow-xs">
            <CardContent className="space-y-4 p-5">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="flex items-center gap-2.5 rounded-xl border border-border bg-page/60 p-3">
                  <Barcode
                    className="h-4 w-4 shrink-0 text-primary"
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <p className="text-[11px] text-muted-foreground">Mã SKU</p>
                    <p className="truncate font-mono text-xs font-bold text-ink">
                      {hopQua.maSku}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 rounded-xl border border-border bg-page/60 p-3">
                  <Scale
                    className="h-4 w-4 shrink-0 text-primary"
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <p className="text-[11px] text-muted-foreground">
                      Trọng lượng
                    </p>
                    <p className="text-xs font-bold text-ink">
                      {hopQua.trongLuongGram
                        ? `${hopQua.trongLuongGram.toLocaleString("vi-VN")}g`
                        : "Theo quy cách combo"}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 rounded-xl border border-border bg-page/60 p-3">
                  <Box
                    className="h-4 w-4 shrink-0 text-primary"
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <p className="text-[11px] text-muted-foreground">Tồn kho</p>
                    <p className="text-xs font-bold text-ink">
                      {isOutOfStock
                        ? "Tạm hết hàng"
                        : `${hopQua.tonKho.toLocaleString("vi-VN")} hộp`}
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 border-t border-border pt-3 text-xs font-medium text-ink">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-page px-3 py-1">
                  <FileCheck2
                    className="h-3.5 w-3.5 text-primary"
                    aria-hidden="true"
                  />
                  Xuất hóa đơn VAT
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-page px-3 py-1">
                  <Stamp
                    className="h-3.5 w-3.5 text-primary"
                    aria-hidden="true"
                  />
                  In logo doanh nghiệp
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-page px-3 py-1">
                  <FileSpreadsheet
                    className="h-3.5 w-3.5 text-primary"
                    aria-hidden="true"
                  />
                  Giao nhiều địa chỉ CSV
                </span>
              </div>
            </CardContent>
          </Card>

          {/* Thành phần combo */}
          <ComboItemsList thanhPhanCombo={thanhPhanCombo} />

          {/* Mô tả chi tiết */}
          {moTaChiTiet ? (
            <Card className="border-border bg-surface shadow-xs">
              <CardHeader className="pb-2">
                <CardTitle className="text-base font-bold text-ink">
                  Mô tả chi tiết
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm leading-relaxed whitespace-pre-line text-muted-foreground">
                  {moTaChiTiet}
                </p>
              </CardContent>
            </Card>
          ) : null}
        </div>

        {/* Cột phải: Thông tin giá, bảng chiết khấu & bộ tính số lượng */}
        <div className="space-y-5 rounded-3xl border border-border bg-surface p-6 shadow-xs lg:sticky lg:top-20 lg:col-span-5">
          <div className="space-y-3 border-b border-border pb-5">
            <div className="flex flex-wrap items-center gap-2">
              {hopQua.dipLe ? (
                <Badge className="bg-primary text-white">{occasionLabel}</Badge>
              ) : null}
              {hopQua.choPhepCaNhanHoa ? (
                <Badge
                  variant="secondary"
                  className="border border-border bg-page text-ink"
                >
                  <Sparkles
                    className="mr-1 h-3 w-3 text-primary"
                    aria-hidden="true"
                  />
                  Hỗ trợ cá nhân hóa
                </Badge>
              ) : null}
              {isOutOfStock ? (
                <Badge variant="destructive">Hết hàng</Badge>
              ) : null}
            </div>

            <h1 className="font-serif text-2xl leading-snug font-bold text-ink sm:text-3xl">
              {hopQua.tenHopQua}
            </h1>

            {hopQua.moTaNgan ? (
              <p className="text-sm leading-relaxed text-muted-foreground">
                {hopQua.moTaNgan}
              </p>
            ) : null}

            <div className="flex flex-wrap items-baseline gap-2.5 pt-1">
              <span className="font-mono text-3xl font-bold text-primary">
                {formatVnd(hopQua.giaCoBan)}
              </span>
              {hasListPriceDiscount && hopQua.giaNiemYet !== null ? (
                <span className="font-mono text-base text-muted-foreground line-through">
                  {formatVnd(hopQua.giaNiemYet)}
                </span>
              ) : null}
              <span className="text-sm text-muted-foreground">/ hộp</span>
            </div>
          </div>

          <QuantityTierCalculator
            product={hopQua}
            tiers={chietKhauSoLuong}
          />
        </div>
      </div>

      {/* Hộp quà tương tự */}
      <RelatedProducts
        currentProductId={hopQua.maHopQua}
        dipLe={hopQua.dipLe}
      />
    </div>
  );
}