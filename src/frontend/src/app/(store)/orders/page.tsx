import type { Metadata } from "next";
import { OrderListView } from "@/components/orders/OrderListView";

export const metadata: Metadata = {
  title: "Đơn hàng của tôi | Quà Tặng Việt",
  description:
    "Theo dõi trạng thái đơn hàng, thanh toán PayOS VietQR và tải hóa đơn PDF tại Quà Tặng Việt.",
};

export default function OrdersPage() {
  return <OrderListView />;
}