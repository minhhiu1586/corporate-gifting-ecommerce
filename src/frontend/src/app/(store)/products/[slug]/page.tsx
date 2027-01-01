import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProductDetailView } from "@/components/product-detail/ProductDetailView";
import { ProductReviewsSection } from "@/components/reviews/ProductReviewsSection";
import { JsonLd } from "@/components/seo/JsonLd";
import { ApiClientError, getFriendlyErrorMessage } from "@/lib/api-client";
import {
  absoluteUrl,
  buildCanonical,
  resolveOgImageUrl,
  SITE_NAME,
} from "@/lib/seo";
import { fetchApiServerSafe } from "@/services/campaign-service";
import { catalogService } from "@/services/catalog-service";
import type { ProductDetailResponse } from "@/types/catalog";

interface ProductDetailPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: ProductDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const detail = await fetchApiServerSafe<ProductDetailResponse>(
    `/products/${encodeURIComponent(slug.trim())}`
  );

  if (!detail?.hopQua) {
    return {
      title: "Chi tiết hộp quà",
      description: `Chi tiết hộp quà doanh nghiệp và bảng chiết khấu bậc B2B tại ${SITE_NAME}.`,
    };
  }

  const { hopQua } = detail;
  const description =
    hopQua.moTaNgan ??
    `${hopQua.tenHopQua} — Hộp quà doanh nghiệp chiết khấu bậc B2B và cá nhân hóa thiệp QR tại ${SITE_NAME}.`;
  const canonicalUrl = buildCanonical(
    `/products/${encodeURIComponent(hopQua.duongDanSlug || slug)}`
  );
  const ogImage = resolveOgImageUrl(hopQua.anhDaiDienUrl);

  return {
    title: hopQua.tenHopQua,
    description,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      type: "website",
      locale: "vi_VN",
      siteName: SITE_NAME,
      title: hopQua.tenHopQua,
      description,
      url: canonicalUrl,
      ...(ogImage
        ? {
            images: [
              {
                url: ogImage,
                alt: hopQua.tenHopQua,
              },
            ],
          }
        : {}),
    },
  };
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

  const productUrl = initialDetail
    ? absoluteUrl(
        `/products/${encodeURIComponent(initialDetail.hopQua.duongDanSlug || slug)}`
      )
    : null;
  const productImage = initialDetail
    ? resolveOgImageUrl(initialDetail.hopQua.anhDaiDienUrl)
    : null;

  const productJsonLd: Record<string, unknown> | null = initialDetail
    ? {
        "@context": "https://schema.org",
        "@type": "Product",
        name: initialDetail.hopQua.tenHopQua,
        sku: initialDetail.hopQua.maSku,
        description:
          initialDetail.hopQua.moTaNgan ??
          initialDetail.moTaChiTiet ??
          initialDetail.hopQua.tenHopQua,
        ...(productImage ? { image: [productImage] } : {}),
        brand: {
          "@type": "Brand",
          name: SITE_NAME,
        },
        offers: {
          "@type": "Offer",
          priceCurrency: "VND",
          price: initialDetail.hopQua.giaCoBan,
          availability:
            initialDetail.hopQua.tonKho > 0
              ? "https://schema.org/InStock"
              : "https://schema.org/OutOfStock",
          url: productUrl,
        },
      }
    : null;

  const breadcrumbJsonLd: Record<string, unknown> | null = initialDetail
    ? {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "Trang chủ",
            item: absoluteUrl("/"),
          },
          {
            "@type": "ListItem",
            position: 2,
            name: "Sản phẩm",
            item: absoluteUrl("/products"),
          },
          {
            "@type": "ListItem",
            position: 3,
            name: initialDetail.hopQua.tenHopQua,
            item: productUrl,
          },
        ],
      }
    : null;

  return (
    <>
      {productJsonLd ? <JsonLd data={productJsonLd} /> : null}
      {breadcrumbJsonLd ? <JsonLd data={breadcrumbJsonLd} /> : null}
      <ProductDetailView
        slug={slug}
        initialDetail={initialDetail}
        initialError={initialError}
      />
      <ProductReviewsSection productSlug={slug} />
    </>
  );
}