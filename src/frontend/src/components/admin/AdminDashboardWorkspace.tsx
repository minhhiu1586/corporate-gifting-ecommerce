"use client";

import { useCallback, useState, type ComponentType } from "react";
import {
  ChartNoAxesCombined,
  Gift,
  LayoutDashboard,
  MessageSquare,
  RefreshCw,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  TicketPercent,
} from "lucide-react";
import { AdminCampaignsTab } from "@/components/admin/AdminCampaignsTab";
import { AdminGuard } from "@/components/admin/AdminGuard";
import { AdminOrdersTab } from "@/components/admin/AdminOrdersTab";
import {
  AdminOverviewTab,
  type OverviewTargetTab,
} from "@/components/admin/AdminOverviewTab";
import { AdminProductsTab } from "@/components/admin/AdminProductsTab";
import { AdminReviewsTab } from "@/components/admin/AdminReviewsTab";
import { AdminVouchersTab } from "@/components/admin/AdminVouchersTab";
import { DashboardClient } from "@/components/dashboard/DashboardClient";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { OrderStatusKey } from "@/lib/order-status";
import { cn } from "@/lib/utils";

export type AdminTabKey = OverviewTargetTab | "bi";

interface AdminTabDefinition {
  key: AdminTabKey;
  label: string;
  icon: ComponentType<{ className?: string }>;
}

const ADMIN_TABS: ReadonlyArray<AdminTabDefinition> = [
  { key: "overview", label: "Tổng quan & Nhắc lịch", icon: LayoutDashboard },
  { key: "bi", label: "Phân tích BI", icon: ChartNoAxesCombined },
  { key: "orders", label: "Đơn hàng", icon: ShoppingBag },
  { key: "reviews", label: "Kiểm duyệt đánh giá", icon: MessageSquare },
  { key: "campaigns", label: "Chiến dịch mùa vụ", icon: Sparkles },
  { key: "products", label: "Hộp quà & Tồn kho", icon: Gift },
  { key: "vouchers", label: "Mã giảm giá", icon: TicketPercent },
];

export function AdminDashboardWorkspace() {
  const [adminStatus, setAdminStatus] = useState<string>("ADMIN_OK");
  const [activeTab, setActiveTab] = useState<AdminTabKey>("overview");
  const [refreshVersion, setRefreshVersion] = useState<number>(0);

  const [ordersInitialStatus, setOrdersInitialStatus] = useState<
    "all" | OrderStatusKey
  >("all");
  const [ordersFilterRequestKey, setOrdersFilterRequestKey] =
    useState<number>(0);

  const handleVerified = useCallback((status: string) => {
    setAdminStatus(status);
  }, []);

  const handleRefreshAll = () => {
    setRefreshVersion((prev) => prev + 1);
  };

  const handleOpenOrdersWithStatus = useCallback(
    (status: "all" | OrderStatusKey) => {
      setOrdersInitialStatus(status);
      setOrdersFilterRequestKey((prev) => prev + 1);
      setActiveTab("orders");
    },
    []
  );

  const handleNavigateTab = useCallback((tab: AdminTabKey) => {
    setActiveTab(tab);
  }, []);

  const handleOrderStatusChanged = useCallback(() => {
    setRefreshVersion((prev) => prev + 1);
  }, []);

  const renderActiveTabContent = () => {
    switch (activeTab) {
      case "overview":
        return (
          <AdminOverviewTab
            refreshKey={refreshVersion}
            onOpenOrdersWithStatus={handleOpenOrdersWithStatus}
            onNavigateTab={handleNavigateTab}
          />
        );
      case "orders":
        return (
          <AdminOrdersTab
            refreshKey={refreshVersion}
            initialStatus={ordersInitialStatus}
            filterRequestKey={ordersFilterRequestKey}
            onOrderStatusChanged={handleOrderStatusChanged}
          />
        );
      case "bi":
        return <DashboardClient refreshKey={refreshVersion} />;
      case "reviews":
        return <AdminReviewsTab refreshKey={refreshVersion} />;
      case "campaigns":
        return <AdminCampaignsTab refreshKey={refreshVersion} />;
      case "products":
        return <AdminProductsTab refreshKey={refreshVersion} />;
      case "vouchers":
        return <AdminVouchersTab refreshKey={refreshVersion} />;
    }
  };

  return (
    <AdminGuard onVerified={handleVerified}>
      <section className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
        {/* Thanh tiêu đề quản trị */}
        <div className="flex flex-col justify-between gap-4 rounded-2xl border border-border bg-surface p-5 shadow-xs sm:flex-row sm:items-center">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl font-bold text-ink">
                Quản trị Quà Tặng Việt
              </h1>
              <Badge
                variant="outline"
                className="inline-flex items-center gap-1 border-emerald-300 bg-emerald-50 px-2.5 py-0.5 font-mono text-xs font-semibold text-emerald-900"
              >
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{adminStatus}</span>
              </Badge>
            </div>
            <p className="text-sm text-muted-foreground">
              Trung tâm điều hành đơn hàng, nhắc lịch tự động và vận hành cửa
              hàng doanh nghiệp B2B2C.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleRefreshAll}
              className="font-semibold"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              <span>Làm mới dữ liệu</span>
            </Button>
          </div>
        </div>

        {/* Bộ điều hướng quản trị, cuộn ngang trên mobile */}
        <div className="-mx-4 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
          <div
            role="tablist"
            aria-label="Khu vực quản trị Quà Tặng Việt"
            className="inline-flex min-w-full gap-1.5 rounded-2xl border border-border bg-surface p-1.5 shadow-xs sm:min-w-0"
          >
            {ADMIN_TABS.map((tab) => {
              const Icon = tab.icon;
              const isSelected = activeTab === tab.key;

              return (
                <button
                  key={tab.key}
                  id={`admin-tab-${tab.key}`}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  aria-controls={`admin-panel-${tab.key}`}
                  onClick={() => setActiveTab(tab.key)}
                  className={cn(
                    "inline-flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition sm:text-sm",
                    isSelected
                      ? "bg-primary text-white shadow-xs"
                      : "text-muted-foreground hover:bg-page hover:text-ink"
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Nội dung tab đang chọn */}
        <div
          id={`admin-panel-${activeTab}`}
          role="tabpanel"
          aria-labelledby={`admin-tab-${activeTab}`}
        >
          {renderActiveTabContent()}
        </div>
      </section>
    </AdminGuard>
  );
}
