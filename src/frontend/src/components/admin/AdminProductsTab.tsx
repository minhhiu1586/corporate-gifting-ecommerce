"use client";

import { scheduleLoad } from "@/lib/schedule-load";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Filter,
  Gift,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
} from "lucide-react";
import { AdminProductFormModal } from "@/components/admin/AdminProductFormModal";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getFriendlyErrorMessage, resolveMediaUrl } from "@/lib/api-client";
import { formatVnd } from "@/lib/catalog-utils";
import { cn } from "@/lib/utils";
import { catalogService } from "@/services/catalog-service";
import type { AdminProductResponse } from "@/types/admin";
import type {
  CategoryResponse,
  PaginationMeta,
  ProductSummaryResponse,
} from "@/types/catalog";

interface AdminProductsTabProps {
  refreshKey: number;
}

interface AppliedProductFilters {
  q: string;
  category: string;
  page: number;
  nonce: number;
}

const PRODUCTS_PAGE_LIMIT = 12;

export function AdminProductsTab({ refreshKey }: AdminProductsTabProps) {
  const [categories, setCategories] = useState<CategoryResponse[]>([]);
  const [draftQuery, setDraftQuery] = useState<string>("");
  const [draftCategory, setDraftCategory] = useState<string>("");

  const [appliedFilters, setAppliedFilters] = useState<AppliedProductFilters>({
    q: "",
    category: "",
    page: 1,
    nonce: 0,
  });

  const [products, setProducts] = useState<ProductSummaryResponse[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState<boolean>(false);
  const [modalMode, setModalMode] = useState<"create" | "edit">("create");
  const [editingProduct, setEditingProduct] =
    useState<ProductSummaryResponse | null>(null);

  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);

  const loadCategories = useCallback(async () => {
    try {
      const list = await catalogService.getCategories();
      setCategories(list);
    } catch {
      // Giữ nguyên danh sách danh mục rỗng nếu chưa tải được
    }
  }, []);

  const loadProducts = useCallback(async (filters: AppliedProductFilters) => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const result = await catalogService.getProducts({
        q: filters.q || undefined,
        category: filters.category || undefined,
        page: filters.page,
        limit: PRODUCTS_PAGE_LIMIT,
      });
      setProducts(result.items);
      setMeta(result.meta);
    } catch (error: unknown) {
      setLoadError(getFriendlyErrorMessage(error));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    return scheduleLoad(() => loadCategories());
  }, [loadCategories, refreshKey]);

  useEffect(() => {
    return scheduleLoad(() => loadProducts(appliedFilters));
  }, [loadProducts, appliedFilters, refreshKey]);

  const handleApplyFilters = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFeedbackMessage(null);
    setAppliedFilters((prev) => ({
      q: draftQuery.trim(),
      category: draftCategory.trim(),
      page: 1,
      nonce: prev.nonce + 1,
    }));
  };

  const handleResetFilters = () => {
    setDraftQuery("");
    setDraftCategory("");
    setFeedbackMessage(null);
    setAppliedFilters((prev) => ({
      q: "",
      category: "",
      page: 1,
      nonce: prev.nonce + 1,
    }));
  };

  const handleOpenCreateModal = () => {
    setEditingProduct(null);
    setModalMode("create");
    setModalOpen(true);
  };

  const handleOpenEditModal = (product: ProductSummaryResponse) => {
    setEditingProduct(product);
    setModalMode("edit");
    setModalOpen(true);
  };

  const handleModalSaved = (
    saved: AdminProductResponse,
    savedMode: "create" | "edit"
  ) => {
    setFeedbackMessage(
      savedMode === "create"
        ? `Đã tạo hộp quà "${saved.tenHopQua}" (SKU: ${saved.maSku}) thành công.`
        : `Đã cập nhật hộp quà "${saved.tenHopQua}" (SKU: ${saved.maSku}) thành công.`
    );
    setAppliedFilters((prev) => ({ ...prev, nonce: prev.nonce + 1 }));
  };

  const currentPage = meta?.page ?? appliedFilters.page;
  const totalPages = meta?.totalPages ?? 1;
  const totalCount = meta?.total ?? products.length;

  return (
    <div className="space-y-5">
      {/* Thanh tìm kiếm, lọc & nút tạo mới */}
      <Card className="rounded-2xl border-border bg-surface shadow-xs">
        <CardContent className="space-y-4 p-4 sm:p-5">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div className="space-y-0.5">
              <h2 className="flex items-center gap-2 text-base font-bold text-ink sm:text-lg">
                <Gift className="h-5 w-5 text-primary" aria-hidden="true" />
                <span>Quản lý hộp quà &amp; tồn kho</span>
              </h2>
              <p className="text-xs text-muted-foreground">
                Theo dõi tồn kho, giá cơ bản, chiết khấu bậc B2B và trạng thái
                mở bán ({totalCount} hộp quà).
              </p>
            </div>

            <Button
              type="button"
              size="sm"
              onClick={handleOpenCreateModal}
              className="shrink-0 bg-primary font-semibold text-white hover:opacity-95"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Tạo hộp quà mới</span>
            </Button>
          </div>

          <form
            onSubmit={handleApplyFilters}
            className="grid grid-cols-1 items-end gap-3 sm:grid-cols-12"
            noValidate
          >
            <div className="space-y-1.5 sm:col-span-5">
              <Label htmlFor="admin-products-q" className="text-xs text-ink">
                Tìm kiếm hộp quà
              </Label>
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  id="admin-products-q"
                  type="text"
                  value={draftQuery}
                  onChange={(e) => setDraftQuery(e.target.value)}
                  placeholder="Tên hộp quà, SKU, từ khóa..."
                  className="pl-9"
                />
              </div>
            </div>

            <div className="space-y-1.5 sm:col-span-4">
              <Label
                htmlFor="admin-products-category"
                className="text-xs text-ink"
              >
                Danh mục
              </Label>
              <select
                id="admin-products-category"
                value={draftCategory}
                onChange={(e) => setDraftCategory(e.target.value)}
                className="h-9 w-full rounded-xl border border-border bg-surface px-3 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
              >
                <option value="">Tất cả danh mục</option>
                {categories.map((cat) => (
                  <option key={cat.maDanhMuc} value={cat.duongDanSlug}>
                    {cat.tenDanhMuc}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 sm:col-span-3">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isLoading}
                onClick={handleResetFilters}
                className="font-semibold"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Xóa lọc</span>
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={isLoading}
                className="bg-primary font-semibold text-white hover:opacity-95"
              >
                <Filter className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Lọc</span>
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {feedbackMessage ? (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-900"
        >
          <CheckCircle2
            className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600"
            aria-hidden="true"
          />
          <span>{feedbackMessage}</span>
        </div>
      ) : null}

      {/* Bảng danh sách hộp quà */}
      <Card className="rounded-2xl border-border bg-surface shadow-xs">
        <CardContent className="space-y-4 p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-semibold text-ink">
              Danh sách hộp quà{" "}
              <span className="font-normal text-muted-foreground">
                ({totalCount} sản phẩm)
              </span>
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isLoading}
              onClick={() => void loadProducts(appliedFilters)}
              className="font-semibold"
            >
              <RefreshCw
                className={cn("h-3.5 w-3.5", isLoading && "animate-spin")}
                aria-hidden="true"
              />
              <span>Tải lại</span>
            </Button>
          </div>

          {isLoading ? (
            <div className="space-y-2.5">
              <div className="h-16 animate-pulse rounded-xl bg-page" />
              <div className="h-16 animate-pulse rounded-xl bg-page" />
              <div className="h-16 animate-pulse rounded-xl bg-page" />
              <div className="h-16 animate-pulse rounded-xl bg-page" />
            </div>
          ) : loadError ? (
            <div className="flex flex-col items-center gap-3 rounded-xl border border-red-200 bg-red-50/70 px-5 py-10 text-center">
              <AlertCircle
                className="h-8 w-8 text-red-600"
                aria-hidden="true"
              />
              <p className="text-sm font-medium text-red-900">{loadError}</p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void loadProducts(appliedFilters)}
              >
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                <span>Thử lại</span>
              </Button>
            </div>
          ) : products.length === 0 ? (
            <div className="rounded-xl border border-border bg-page/60 px-5 py-12 text-center">
              <p className="text-sm font-semibold text-ink">
                Không tìm thấy hộp quà nào khớp bộ lọc
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Thử đổi từ khóa tìm kiếm hoặc bấm &quot;Tạo hộp quà mới&quot;.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-border">
              <table className="w-full min-w-[920px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-border bg-page/70 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    <th className="px-4 py-3">Hộp quà</th>
                    <th className="px-4 py-3">Danh mục</th>
                    <th className="px-4 py-3 text-right">Giá cơ bản</th>
                    <th className="px-4 py-3 text-center">Tồn kho</th>
                    <th className="px-4 py-3">Cá nhân hóa</th>
                    <th className="px-4 py-3">Trạng thái</th>
                    <th className="px-4 py-3 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border bg-surface">
                  {products.map((item) => {
                    const imageUrl = resolveMediaUrl(item.anhDaiDienUrl);
                    const isLowStock = item.tonKho <= 10;
                    const isActiveStatus =
                      item.trangThai.trim().toUpperCase() === "ACTIVE";

                    return (
                      <tr
                        key={item.maHopQua}
                        className="align-middle transition hover:bg-page/40"
                      >
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <div className="h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-border bg-page">
                              {imageUrl ? (
                                <img
                                  src={imageUrl}
                                  alt={item.tenHopQua}
                                  loading="lazy"
                                  className="h-full w-full object-cover"
                                />
                              ) : (
                                <div className="flex h-full w-full items-center justify-center text-muted-foreground">
                                  <Gift
                                    className="h-5 w-5"
                                    aria-hidden="true"
                                  />
                                </div>
                              )}
                            </div>

                            <div className="min-w-0">
                              <p className="truncate font-semibold text-ink">
                                {item.tenHopQua}
                              </p>
                              <p className="font-mono text-xs text-muted-foreground">
                                SKU: {item.maSku}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="px-4 py-3 text-xs text-muted-foreground">
                          {item.tenDanhMuc || "—"}
                        </td>

                        <td className="px-4 py-3 text-right">
                          <div className="font-mono text-xs font-semibold text-ink">
                            {formatVnd(item.giaCoBan)}
                          </div>
                          {item.giaNiemYet &&
                          item.giaNiemYet > item.giaCoBan ? (
                            <div className="font-mono text-[11px] text-muted-foreground line-through">
                              {formatVnd(item.giaNiemYet)}
                            </div>
                          ) : null}
                        </td>

                        <td className="px-4 py-3 text-center">
                          <Badge
                            variant="outline"
                            className={cn(
                              "font-mono text-xs font-semibold",
                              item.tonKho === 0
                                ? "border-red-300 bg-red-50 text-red-800"
                                : isLowStock
                                  ? "border-amber-300 bg-amber-50 text-amber-900"
                                  : "border-border bg-page text-ink"
                            )}
                          >
                            {item.tonKho}
                            {isLowStock ? " (Thấp)" : ""}
                          </Badge>
                        </td>

                        <td className="px-4 py-3">
                          <Badge
                            variant="outline"
                            className={cn(
                              "text-xs font-medium",
                              item.choPhepCaNhanHoa
                                ? "border-sky-200 bg-sky-50 text-sky-900"
                                : "border-border bg-page text-muted-foreground"
                            )}
                          >
                            {item.choPhepCaNhanHoa
                              ? "Có cá nhân hóa"
                              : "Không"}
                          </Badge>
                        </td>

                        <td className="px-4 py-3">
                          <Badge
                            variant="outline"
                            className={cn(
                              "text-xs font-semibold",
                              isActiveStatus
                                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                                : "border-border bg-page text-muted-foreground"
                            )}
                          >
                            {item.trangThai}
                          </Badge>
                        </td>

                        <td className="px-4 py-3 text-right">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => handleOpenEditModal(item)}
                            className="h-8 font-semibold"
                          >
                            <Pencil
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                            <span>Sửa</span>
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Phân trang */}
          {!isLoading && !loadError && totalCount > 0 ? (
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
              <p className="text-xs text-muted-foreground">
                Tổng{" "}
                <span className="font-semibold text-ink">{totalCount}</span> hộp
                quà · Trang{" "}
                <span className="font-semibold text-ink">{currentPage}</span> /{" "}
                <span className="font-semibold text-ink">
                  {Math.max(1, totalPages)}
                </span>
              </p>

              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={currentPage <= 1 || isLoading}
                  onClick={() =>
                    setAppliedFilters((prev) => ({
                      ...prev,
                      page: Math.max(1, prev.page - 1),
                    }))
                  }
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  <span>Trang trước</span>
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={currentPage >= totalPages || isLoading}
                  onClick={() =>
                    setAppliedFilters((prev) => ({
                      ...prev,
                      page: Math.min(totalPages, prev.page + 1),
                    }))
                  }
                >
                  <span>Trang sau</span>
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              </div>
            </div>
          ) : null}
        </CardContent>
      </Card>

      <AdminProductFormModal
        open={modalOpen}
        mode={modalMode}
        product={editingProduct}
        categories={categories}
        onClose={() => setModalOpen(false)}
        onSaved={handleModalSaved}
      />
    </div>
  );
}