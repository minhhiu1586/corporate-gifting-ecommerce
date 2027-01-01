import type { Metadata } from "next";
import { AdminDashboardWorkspace } from "@/components/admin/AdminDashboardWorkspace";

export const metadata: Metadata = {
  title: "Quản trị hệ thống | Quà Tặng Việt",
  description:
    "Bảng điều khiển quản trị đơn hàng, nhắc lịch, đánh giá và chiến dịch mùa vụ của Quà Tặng Việt.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function AdminDashboardPage() {
  return <AdminDashboardWorkspace />;
}