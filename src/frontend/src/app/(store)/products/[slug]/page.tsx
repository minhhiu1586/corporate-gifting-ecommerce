import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProductDetailView } from "@/components/product-detail/ProductDetailView";
import { ApiClientError, getFriendlyErrorMessage } from "@/lib/api-client";
import { catalogService } from "@/services/catalog-service";
import type { ProductDetailResponse } from "@/types/catalog";

interface ProductDetailPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: ProductDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  try {
    const detail = await catalogService.getProductBySlug(slug);
    return {
      title: `${detail.hopQua.tenHopQua} | Quà Tặng Việt`,
      description:
        detail.hopQua.moTaNgan ??
        "Chi tiết hộp quà doanh nghiệp và bảng chiết khấu bậc B2B tại Quà Tặng Việt.",
    };
  } catch {
    return {
      title: "Chi tiết hộp quà | Quà Tặng Việt",
    };
  }
}

export default async function ProductDetailPage({
  params,
}: ProductDetailPageProps) {
  const { slug } = await params;

  let initialDetail: ProductDetailResponse | null = null;
  let initialError: string | null = null;

  try {
    initialDetail = await catalogService.getProductBySlug(slug);
  } catch (error: unknown) {
    if (error instanceof ApiClientError && error.status === 404) {
      notFound();
    }
    initialError = getFriendlyErrorMessage(error);
  }

  return (
    <ProductDetailView
      slug={slug}
      initialDetail={initialDetail}
      initialError={initialError}
    />
  );
}