import type { Metadata } from "next";
import { CheckoutWorkspace } from "@/components/checkout/CheckoutWorkspace";

export const metadata: Metadata = {
  title: "Đặt hàng | Quà Tặng Việt",
  description:
    "Đặt hộp quà tặng giao nhiều địa chỉ, quản lý sổ địa chỉ, tính phí vận chuyển Haversine và lưu bản nháp 12 giờ tại Quà Tặng Việt.",
};

export default function CheckoutPage() {
  return <CheckoutWorkspace />;
}