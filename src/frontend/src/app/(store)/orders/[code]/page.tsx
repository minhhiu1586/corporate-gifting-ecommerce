import type { Metadata } from "next";
import { OrderDetailView } from "@/components/orders/OrderDetailView";

interface OrderDetailPageProps {
  params: Promise<{ code: string }>;
  searchParams: Promise<{ pay?: string }>;
}

function safeDecodeCode(raw: string): string {
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

export async function generateMetadata({
  params,
}: OrderDetailPageProps): Promise<Metadata> {
  const { code } = await params;
  const decodedCode = safeDecodeCode(code);

  return {
    title: `Đơn hàng ${decodedCode} | Quà Tặng Việt`,
    description: `Chi tiết đơn hàng ${decodedCode}, thanh toán PayOS VietQR, mã QR lời chúc và hóa đơn PDF tại Quà Tặng Việt.`,
  };
}

export default async function OrderDetailPage({
  params,
  searchParams,
}: OrderDetailPageProps) {
  const [{ code }, { pay }] = await Promise.all([params, searchParams]);
  const decodedCode = safeDecodeCode(code);

  return <OrderDetailView orderCode={decodedCode} autoPay={pay === "1"} />;
}