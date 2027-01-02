"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ChartColumn,
  ClipboardList,
  Gift,
  House,
  LayoutDashboard,
  LogOut,
  Mail,
  Megaphone,
  Star,
  TicketPercent,
  Users,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import "./admin.css";
import { AccountGate } from "@/components/store/AccountGate";
import { RequestState } from "@/components/store/RequestState";
import { useResource } from "@/lib/use-resource";
import { CatalogAdmin } from "@/components/management/CatalogAdmin";
import { Campaigns, Reminders, VoucherForm } from "@/components/management/Marketing";
import { Moderation, OrderQueue } from "@/components/management/Operations";
import { Overview } from "@/components/management/Overview";
import { UsersAdmin } from "@/components/management/UsersAdmin";

import { DashboardClient } from "@/components/dashboard/DashboardClient";

function Analytics() {
  return <DashboardClient refreshKey={0} />;
}

const operationsTabs = [
  ["overview", "Tổng quan", LayoutDashboard, Overview],
  ["analytics", "Báo cáo", ChartColumn, Analytics],
  ["orders", "Đơn hàng", ClipboardList, OrderQueue],
  ["products", "Hộp quà", Gift, CatalogAdmin],
  ["users", "Tài khoản", Users, UsersAdmin],
  ["reviews", "Đánh giá", Star, Moderation],
] as const;

const marketingTabs = [
  ["campaigns", "Chiến dịch", Megaphone, Campaigns],
  ["vouchers", "Mã giảm giá", TicketPercent, VoucherForm],
  ["reminders", "Thư nhắc", Mail, Reminders],
] as const;

const allTabs = [...operationsTabs, ...marketingTabs] as const;

function Management() {
  const check = useResource<{ status: string }>("/admin/ping");
  const { user, logout } = useAuth();
  const router = useRouter();
  const tab = useSearchParams().get("tab");
  const [current, title, , Content] =
    allTabs.find(([id]) => id === tab) ?? allTabs[0];

  if (!check.data) return <RequestState {...check} />;

  const initial = (user?.hoTen?.trim()?.[0] ?? "Q").toUpperCase();

  return (
    <div className="qtv-admin">
      <aside>
        <Link href="/" className="admin-brand">
          <span className="admin-brand-mark" aria-hidden="true">
            <Gift size={19} />
          </span>
          <span>Quà Tặng Việt</span>
        </Link>

        <nav aria-label="Quản lý cửa hàng">
          <div className="admin-nav-group">
            <span className="admin-nav-label">Vận hành</span>
            {operationsTabs.map(([id, label, Icon]) => (
              <Link
                key={id}
                href={"/admin/store?tab=" + id}
                aria-current={current === id ? "page" : undefined}
              >
                <Icon size={18} />
                <span>{label}</span>
              </Link>
            ))}
          </div>

          <div className="admin-nav-group">
            <span className="admin-nav-label">Tiếp thị</span>
            {marketingTabs.map(([id, label, Icon]) => (
              <Link
                key={id}
                href={"/admin/store?tab=" + id}
                aria-current={current === id ? "page" : undefined}
              >
                <Icon size={18} />
                <span>{label}</span>
              </Link>
            ))}
          </div>
        </nav>

        <div className="admin-logout">
          <button
            type="button"
            onClick={() => void logout().finally(() => router.replace("/"))}
          >
            <LogOut size={17} />
            <span>Đăng xuất</span>
          </button>
        </div>
      </aside>

      <main>
        <header>
          <div className="admin-topbar-left">
            <Link href="/" className="admin-store-link">
              <House size={16} />
              <span>Xem cửa hàng</span>
            </Link>
          </div>

          <div className="admin-user-pill">
            <span className="admin-user-avatar" aria-hidden="true">
              {initial}
            </span>
            <strong>{user?.hoTen}</strong>
            <span>Quản trị viên</span>
          </div>
        </header>

        {current === "analytics" ? (
          <div className="admin-analytics-wrap">
            <Content />
          </div>
        ) : (
          <div className="commerce">
            <div className="admin-page-head">
              <h1>{title}</h1>
            </div>
            <Content />
          </div>
        )}
      </main>
    </div>
  );
}

export default function AdminPage() {
  return (
    <div className="admin-root">
      <AccountGate admin>
        <Suspense fallback={<p className="p-6 text-sm">Đang tải…</p>}>
          <Management />
        </Suspense>
      </AccountGate>
    </div>
  );
}
