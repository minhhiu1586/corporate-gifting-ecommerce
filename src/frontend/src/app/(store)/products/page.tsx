import type { Metadata } from "next";
import { Suspense } from "react";
import { ProductCardSkeleton } from "@/components/catalog/ProductCardSkeleton";
import { ProductCatalogView } from "@/components/catalog/ProductCatalogView";
import { formatOccasionLabel } from "@/lib/catalog-utils";
import { absoluteUrl, SITE_NAME } from "@/lib/seo";

interface ProductsPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function readSingleParam(
  value: string | string[] | undefined
): string {
  if (typeof value === "string") {
    return value.trim();
  }
  if (Array.isArray(value) && typeof value[0] === "string") {
    return value[0].trim();
  }
  return "";
}

export async function generateMetadata({
  searchParams,
}: ProductsPageProps): Promise<Metadata> {
  const resolved = await searchParams;
  const q = readSingleParam(resolved.q);
  const dipLe =
    readSingleParam(resolved.dipLe) || readSingleParam(resolved.occasion);
  const category = readSingleParam(resolved.category);

  let title = "Danh sách hộp quà doanh nghiệp";
  let description =
    "Khám phá và lọc các bộ hộp quà doanh nghiệp theo dịp lễ, khoảng giá và tùy chọn cá nhân hóa thiệp Canvas Studio.";

  if (q) {
    title = `Tìm kiếm "${q}" — Hộp quà doanh nghiệp`;
    description = `Kết quả tìm kiếm hộp quà cho từ khóa "${q}" tại ${SITE_NAME}, hỗ trợ chiết khấu B2B và cá nhân hóa thiệp QR.`;
  } else if (dipLe) {
    const occasionLabel = formatOccasionLabel(dipLe);
    title = `Hộp quà ${occasionLabel}`;
    description = `Tuyển chọn combo quà tặng doanh nghiệp dịp ${occasionLabel}, chiết khấu theo số lượng 10/30/100 hộp và xuất hóa đơn VAT.`;
  } else if (category) {
    title = `Danh mục hộp quà ${category}`;
    description = `Danh sách hộp quà doanh nghiệp thuộc danh mục ${category} tại ${SITE_NAME}.`;
  }

  return {
    title,
    description,
    robots: { index: !q, follow: true },
    alternates: {
      canonical: "/products",
    },
    openGraph: {
      type: "website",
      locale: "vi_VN",
      siteName: SITE_NAME,
      title,
      description,
      url: absoluteUrl("/products"),
    },
  };
}

function CatalogFallback() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 space-y-2">
        <div className="h-4 w-44 animate-pulse rounded bg-muted" />
        <div className="h-8 w-72 animate-pulse rounded bg-muted" />
      </div>
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, index) => (
          <ProductCardSkeleton key={index} />
        ))}
      </div>
    </div>
  );
}

export default function ProductsPage() {
  return (
    <Suspense fallback={<CatalogFallback />}>
      <ProductCatalogView />
    </Suspense>
  );
}