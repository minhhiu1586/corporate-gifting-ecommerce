import type { Metadata } from "next";
import { StudioWorkbench } from "@/components/studio/StudioWorkbench";

export const metadata: Metadata = {
  title: "Studio Thiết Kế Thiệp | Quà Tặng Việt",
  description:
    "Tự thiết kế thiệp chúc mừng cá nhân hóa với font tiếng Việt, logo doanh nghiệp, chữ ký điện tử và lời chúc QR cho hộp quà tặng.",
};

interface StudioPageProps {
  searchParams: Promise<{
    product?: string | string[];
    qty?: string | string[];
  }>;
}

function pickSingleParam(value: string | string[] | undefined): string | null {
  if (typeof value === "string") {
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : null;
  }
  if (Array.isArray(value) && value.length > 0) {
    const first = value[0]?.trim() ?? "";
    return first.length > 0 ? first : null;
  }
  return null;
}

function parsePositiveQty(raw: string | null): number {
  if (!raw) {
    return 1;
  }
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) && parsed >= 1 ? parsed : 1;
}

export default async function StudioPage({ searchParams }: StudioPageProps) {
  const resolvedParams = await searchParams;
  const initialProductSlug = pickSingleParam(resolvedParams.product);
  const initialQty = parsePositiveQty(pickSingleParam(resolvedParams.qty));

  return (
    <StudioWorkbench
      initialProductSlug={initialProductSlug}
      initialQty={initialQty}
    />
  );
}