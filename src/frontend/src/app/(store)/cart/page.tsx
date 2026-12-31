import type { Metadata } from "next";
import { CartView } from "@/components/cart/CartView";

export const metadata: Metadata = {
  title: "Giỏ hàng | Quà Tặng Việt",
  description:
    "Kiểm tra hộp quà, thiết kế thiệp cá nhân hóa, chiết khấu số lượng B2B và áp mã giảm giá trước khi đặt hàng tại Quà Tặng Việt.",
};

export default function CartPage() {
  return <CartView />;
}