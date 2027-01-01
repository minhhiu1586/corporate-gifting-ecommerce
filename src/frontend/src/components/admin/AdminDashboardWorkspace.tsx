"use client";

import { useCallback, useState, type ComponentType } from "react";
import {
  Gift,
  LayoutDashboard,
  MessageSquare,
  RefreshCw,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  TicketPercent,
} from "lucide-react";
import { AdminGuard } from "@/components/admin/AdminGuard";
import { AdminOrdersTab } from "@/components/admin/AdminOrdersTab";
import {
  AdminOverviewTab,
  type OverviewTargetTab,
} from "@/components/admin/AdminOverviewTab";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type { OrderStatusKey } from "@/lib/order-status";
import { cn } from "@/lib/utils";

export type AdminTabKey = OverviewTargetTab;

interface AdminTabDefinition {
  key: AdminTabKey;
  label: string;
  icon: ComponentType<{ className?: string }>;
}

const ADMIN_TABS: ReadonlyArray<AdminTabDefinition> = [
  { key: "overview", label: "Tổng quan & Nhắc lịch", icon: LayoutDashboard },
  { key: "orders", label: "Đơn hàng", icon: ShoppingBag },
  { key: "reviews", label: "Kiểm duyệt đánh giá", icon: MessageSquare },
  { key: "campaigns", label: "Chiến dịch mùa vụ", icon: Sparkles },
  { key: "products", label: "Hộp quà & Tồn kho", icon: Gift },
  { key: "vouchers", label: "Mã giảm giá", icon: TicketPercent },
];

interface PendingTabSlotProps {
  title: string;
  description: string;
}

function PendingTabSlot({ title, description }: PendingTabSlotProps) {
  return (
    <Card className="rounded-2xl border-dashed border-border bg-surface shadow-xs">
      <CardContent className="flex flex-col items-center gap-2 px-6 py-12 text-center">
        <Badge variant="secondary" className="text-xs font-semibold">
          Sẵn sàng mở rộng ở Bước 5D
        </Badge>
        <h2 className="text-lg font-bold text-ink">{title}</h2>
        <p className="max-w-md text-sm text-muted-foreground">{description}</p>
      </CardContent>
    </Card>
  );
}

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
      case "reviews":
        return (
          <PendingTabSlot
            title="Kiểm duyệt đánh giá khách hàng"
            description="Phân khu duyệt, ẩn/hiện đánh giá và ghi nhận lý do kiểm duyệt sẽ được gắn trực tiếp vào slot này ở Bước 5D."
          />
        );
      case "campaigns":
        return (
          <PendingTabSlot
            title="Quản lý chiến dịch mùa vụ"
            description="Phân khu tạo mới, xem danh sách và kích hoạt giao diện mùa vụ (Tết, Noel, 8/3, Trung thu, 20/11) sẽ được gắn vào slot này ở Bước 5D."
          />
        );
      case "products":
        return (
          <PendingTabSlot
            title="Quản lý hộp quà & tồn kho"
            description="Phân khu thêm mới, chỉnh sửa hộp quà, chiết khấu số lượng B2B và cập nhật tồn kho sẽ được gắn vào slot này ở Bước 5D."
          />
        );
      case "vouchers":
        return (
          <PendingTabSlot
            title="Quản lý mã giảm giá (Voucher)"
            description="Phân khu phát hành voucher phần trăm/số tiền cố định theo chiến dịch và giới hạn lượt dùng sẽ được gắn vào slot này ở Bước 5D."
          />
        );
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

        {/* Bộ điều hướng 6 tab responsive cuộn ngang trên mobile */}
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