import Link from "next/link";
import {
  ArrowUpRight,
  Boxes,
  ClipboardList,
  Mail,
  PlusCircle,
  Star,
  TicketPercent,
  Truck,
} from "lucide-react";
import { useResource } from "@/lib/use-resource";
import { formatVnd } from "@/lib/catalog-utils";
import { RequestState } from "@/components/store/RequestState";

type Row = {
  soDonHang: string;
  khachHang: string;
  tongThanhToan: number;
  trangThai?: string;
  ngayTao: string;
};

const statusLabels: Record<string, string> = {
  pending: "Chờ thanh toán",
  paid: "Đã thanh toán",
  preparing: "Chuẩn bị quà",
  shipping: "Đang giao",
  delivered: "Đã giao",
  cancelled: "Đã hủy",
};

export function Overview() {
  const orders = useResource<{ items: Row[] }>("/admin/orders?limit=6&page=1");
  const products = useResource("/products?limit=1&page=1");
  const reviews = useResource("/admin/reviews?limit=1&page=1");
  const shipping = useResource("/admin/orders?status=shipping&limit=1&page=1");
  const active = useResource<{ tenChienDich: string }>("/campaigns/active");

  const cards = [
    ["Tổng đơn hàng", orders, ClipboardList, "orders"],
    ["Đang giao hàng", shipping, Truck, "orders&status=shipping"],
    ["Hộp quà đang bán", products, Boxes, "products"],
    ["Đánh giá khách", reviews, Star, "reviews"],
  ] as const;

  return (
    <>
      <div className="admin-metrics">
        {cards.map(([title, state, Icon, tab]) => (
          <Link key={title} href={"/admin/store?tab=" + tab}>
            <span>{title}</span>
            <strong>
              {state.error
                ? "Lỗi"
                : state.total?.toLocaleString("vi-VN") ?? "…"}
            </strong>
            <span className="metric-icon" aria-hidden="true">
              <Icon size={21} />
            </span>
          </Link>
        ))}
      </div>

      <div className="admin-columns">
        <section className="panel">
          <div className="admin-title">
            <h2>Đơn hàng gần đây</h2>
            <Link href="?tab=orders">Xem tất cả</Link>
          </div>
          <RequestState {...orders} />
          {orders.data?.items.length === 0 && <p>Chưa có đơn hàng.</p>}
          <div>
            {orders.data?.items.map((o) => {
              const statusKey = o.trangThai?.toLowerCase() ?? "";
              return (
                <Link
                  key={o.soDonHang}
                  className="admin-recent"
                  href={"?tab=orders&q=" + encodeURIComponent(o.soDonHang)}
                >
                  <div className="admin-recent-meta">
                    <div className="admin-recent-code">
                      <b>{o.soDonHang}</b>
                      {statusKey ? (
                        <span className={"order-status " + statusKey}>
                          {statusLabels[statusKey] ?? statusKey}
                        </span>
                      ) : null}
                    </div>
                    <small>
                      {o.khachHang} ·{" "}
                      {new Date(o.ngayTao).toLocaleDateString("vi-VN")}
                    </small>
                  </div>
                  <b>{formatVnd(o.tongThanhToan)}</b>
                </Link>
              );
            })}
          </div>
        </section>

        <div className="admin-tools">
          <section className="admin-live">
            <span className="admin-live-badge">
              <i aria-hidden="true" />
              Đang hiển thị cho khách
            </span>
            <h2>
              {active.error
                ? "Chưa tải được"
                : active.data?.tenChienDich || "Ngày thường"}
            </h2>
            <Link href="?tab=campaigns">
              <span>Quản lý chiến dịch</span>
              <ArrowUpRight size={15} />
            </Link>
          </section>

          <section className="panel">
            <h2>Thao tác nhanh</h2>
            <div className="admin-quick-grid">
              <Link href="?tab=products&new=1" className="admin-quick-tile">
                <PlusCircle size={19} />
                <span>Thêm hộp quà</span>
              </Link>
              <Link href="?tab=vouchers" className="admin-quick-tile">
                <TicketPercent size={19} />
                <span>Tạo mã giảm giá</span>
              </Link>
              <Link href="?tab=reviews" className="admin-quick-tile">
                <Star size={19} />
                <span>Duyệt đánh giá</span>
              </Link>
              <Link href="?tab=reminders" className="admin-quick-tile">
                <Mail size={19} />
                <span>Gửi thư nhắc</span>
              </Link>
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
