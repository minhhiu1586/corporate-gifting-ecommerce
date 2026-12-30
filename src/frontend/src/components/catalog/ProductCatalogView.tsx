"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  PackageOpen,
  RotateCcw,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { PaginationBar } from "@/components/catalog/PaginationBar";
import { ProductCard } from "@/components/catalog/ProductCard";
import { ProductCardSkeleton } from "@/components/catalog/ProductCardSkeleton";
import { ProductFilterPanel } from "@/components/catalog/ProductFilterPanel";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { getFriendlyErrorMessage } from "@/lib/api-client";
import { formatOccasionLabel, formatVnd } from "@/lib/catalog-utils";
import { catalogService } from "@/services/catalog-service";
import type {
  CategoryResponse,
  PaginationMeta,
  ProductSortOption,
  ProductSummaryResponse,
} from "@/types/catalog";

const DEFAULT_LIMIT = 12;

interface ParsedFilters {
  q: string;
  category: string;
  dipLe: string;
  minPrice?: number;
  maxPrice?: number;
  customizable: boolean;
  sort: ProductSortOption;
  page: number;
}

function parsePositiveInt(raw: string | null): number | undefined {
  if (!raw || raw.trim().length === 0) {
    return undefined;
  }
  const num = Number(raw);
  if (!Number.isFinite(num) || num < 0) {
    return undefined;
  }
  return Math.floor(num);
}

function parseSortOption(raw: string | null): ProductSortOption {
  if (raw === "price_asc" || raw === "price_desc" || raw === "newest") {
    return raw;
  }
  return "newest";
}

export function ProductCatalogView() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const catalogTopRef = useRef<HTMLDivElement | null>(null);

  const filters = useMemo<ParsedFilters>(() => {
    const rawPage = parsePositiveInt(searchParams.get("page"));
    return {
      q: searchParams.get("q")?.trim() ?? "",
      category: searchParams.get("category")?.trim() ?? "",
      dipLe:
        searchParams.get("dipLe")?.trim() ??
        searchParams.get("occasion")?.trim() ??
        "",
      minPrice: parsePositiveInt(searchParams.get("minPrice")),
      maxPrice: parsePositiveInt(searchParams.get("maxPrice")),
      customizable: searchParams.get("customizable") === "true",
      sort: parseSortOption(searchParams.get("sort")),
      page: rawPage && rawPage >= 1 ? rawPage : 1,
    };
  }, [searchParams]);

  // Local input states đồng bộ với URL
  const [keywordInput, setKeywordInput] = useState<string>(filters.q);
  const [minPriceInput, setMinPriceInput] = useState<string>(
    filters.minPrice !== undefined ? String(filters.minPrice) : ""
  );
  const [maxPriceInput, setMaxPriceInput] = useState<string>(
    filters.maxPrice !== undefined ? String(filters.maxPrice) : ""
  );
  const [isMobileFilterOpen, setIsMobileFilterOpen] = useState<boolean>(false);

  const [categories, setCategories] = useState<CategoryResponse[]>([]);
  const [isLoadingCategories, setIsLoadingCategories] = useState<boolean>(true);

  const [products, setProducts] = useState<ProductSummaryResponse[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({
    page: 1,
    limit: DEFAULT_LIMIT,
    total: 0,
    totalPages: 1,
  });
  const [isLoadingProducts, setIsLoadingProducts] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [retryCounter, setRetryCounter] = useState<number>(0);

  // Đồng bộ ô input khi URL thay đổi (ví dụ bấm back trình duyệt hoặc search từ SiteHeader)
  useEffect(() => {
    setKeywordInput(filters.q);
  }, [filters.q]);

  useEffect(() => {
    setMinPriceInput(
      filters.minPrice !== undefined ? String(filters.minPrice) : ""
    );
    setMaxPriceInput(
      filters.maxPrice !== undefined ? String(filters.maxPrice) : ""
    );
  }, [filters.minPrice, filters.maxPrice]);

  const updateUrlParams = useCallback(
    (
      updates: Record<string, string | null>,
      options?: { resetPage?: boolean }
    ) => {
      const nextParams = new URLSearchParams(searchParams.toString());
      // Chuẩn hóa param cũ occasion sang dipLe nếu tồn tại
      nextParams.delete("occasion");

      for (const [key, value] of Object.entries(updates)) {
        if (value === null || value.trim().length === 0) {
          nextParams.delete(key);
        } else {
          nextParams.set(key, value.trim());
        }
      }

      if (options?.resetPage !== false) {
        nextParams.delete("page");
      }

      const queryString = nextParams.toString();
      router.push(queryString ? `${pathname}?${queryString}` : pathname, {
        scroll: false,
      });
    },
    [pathname, router, searchParams]
  );

  // Debounce nhẹ 400ms cho ô tìm kiếm từ khóa q
  useEffect(() => {
    const trimmed = keywordInput.trim();
    if (trimmed === filters.q) {
      return;
    }

    const timerId = window.setTimeout(() => {
      updateUrlParams({ q: trimmed || null }, { resetPage: true });
    }, 400);

    return () => {
      window.clearTimeout(timerId);
    };
  }, [keywordInput, filters.q, updateUrlParams]);

  // Nạp danh mục & dịp lễ động từ GET /api/v1/categories
  useEffect(() => {
    let isMounted = true;

    async function loadCategories(): Promise<void> {
      setIsLoadingCategories(true);
      try {
        const list = await catalogService.getCategories();
        if (isMounted) {
          setCategories(list);
        }
      } catch {
        if (isMounted) {
          setCategories([]);
        }
      } finally {
        if (isMounted) {
          setIsLoadingCategories(false);
        }
      }
    }

    void loadCategories();

    return () => {
      isMounted = false;
    };
  }, []);

  // Nạp sản phẩm theo bộ lọc trên URL
  useEffect(() => {
    let isMounted = true;

    async function loadProducts(): Promise<void> {
      setIsLoadingProducts(true);
      setErrorMessage(null);
      try {
        const result = await catalogService.getProducts({
          q: filters.q || undefined,
          category: filters.category || undefined,
          dipLe: filters.dipLe || undefined,
          minPrice: filters.minPrice,
          maxPrice: filters.maxPrice,
          customizable: filters.customizable ? true : undefined,
          sort: filters.sort,
          page: filters.page,
          limit: DEFAULT_LIMIT,
        });

        if (isMounted) {
          setProducts(result.items);
          setMeta(result.meta);
        }
      } catch (error: unknown) {
        if (isMounted) {
          setErrorMessage(getFriendlyErrorMessage(error));
          setProducts([]);
        }
      } finally {
        if (isMounted) {
          setIsLoadingProducts(false);
        }
      }
    }

    void loadProducts();

    return () => {
      isMounted = false;
    };
  }, [filters, retryCounter]);

  const occasions = useMemo<string[]>(() => {
    const result: string[] = [];
    for (const cat of categories) {
      if (cat.dipLe && cat.dipLe.trim().length > 0) {
        const val = cat.dipLe.trim();
        if (!result.includes(val)) {
          result.push(val);
        }
      }
    }
    return result;
  }, [categories]);

  const activeCategoryName = useMemo<string | null>(() => {
    if (!filters.category) {
      return null;
    }
    const found = categories.find(
      (cat) => cat.duongDanSlug === filters.category
    );
    return found ? found.tenDanhMuc : filters.category;
  }, [categories, filters.category]);

  const activeFilterChips = useMemo(() => {
    const chips: Array<{ key: string; label: string; onRemove: () => void }> =
      [];

    if (filters.q) {
      chips.push({
        key: "q",
        label: `Từ khóa: "${filters.q}"`,
        onRemove: () => {
          setKeywordInput("");
          updateUrlParams({ q: null });
        },
      });
    }

    if (filters.dipLe) {
      chips.push({
        key: "dipLe",
        label: `Dịp lễ: ${formatOccasionLabel(filters.dipLe)}`,
        onRemove: () => updateUrlParams({ dipLe: null }),
      });
    }

    if (filters.category) {
      chips.push({
        key: "category",
        label: `Danh mục: ${activeCategoryName ?? filters.category}`,
        onRemove: () => updateUrlParams({ category: null }),
      });
    }

    if (filters.minPrice !== undefined || filters.maxPrice !== undefined) {
      const rangeText =
        filters.minPrice !== undefined && filters.maxPrice !== undefined
          ? `${formatVnd(filters.minPrice)} – ${formatVnd(filters.maxPrice)}`
          : filters.minPrice !== undefined
            ? `Từ ${formatVnd(filters.minPrice)}`
            : `Đến ${formatVnd(filters.maxPrice ?? 0)}`;
      chips.push({
        key: "price",
        label: `Giá: ${rangeText}`,
        onRemove: () => {
          setMinPriceInput("");
          setMaxPriceInput("");
          updateUrlParams({ minPrice: null, maxPrice: null });
        },
      });
    }

    if (filters.customizable) {
      chips.push({
        key: "customizable",
        label: "Hỗ trợ cá nhân hóa",
        onRemove: () => updateUrlParams({ customizable: null }),
      });
    }

    return chips;
  }, [filters, activeCategoryName, updateUrlParams]);

  const hasActiveFilters = activeFilterChips.length > 0;

  const handleClearAll = useCallback(() => {
    setKeywordInput("");
    setMinPriceInput("");
    setMaxPriceInput("");
    setIsMobileFilterOpen(false);
    router.push(pathname, { scroll: false });
  }, [pathname, router]);

  const handleKeywordSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    updateUrlParams({ q: keywordInput.trim() || null }, { resetPage: true });
    setIsMobileFilterOpen(false);
  };

  const handleApplyPriceRange = (minRaw: string, maxRaw: string) => {
    setMinPriceInput(minRaw);
    setMaxPriceInput(maxRaw);
    updateUrlParams(
      {
        minPrice: minRaw.trim() || null,
        maxPrice: maxRaw.trim() || null,
      },
      { resetPage: true }
    );
    setIsMobileFilterOpen(false);
  };

  const handlePageChange = (nextPage: number) => {
    updateUrlParams(
      { page: nextPage <= 1 ? null : String(nextPage) },
      { resetPage: false }
    );
    catalogTopRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const filterPanelNode = (
    <ProductFilterPanel
      keywordInput={keywordInput}
      onKeywordChange={setKeywordInput}
      onKeywordSubmit={handleKeywordSubmit}
      occasions={occasions}
      selectedDipLe={filters.dipLe}
      onSelectDipLe={(dipLe) => {
        updateUrlParams({ dipLe: dipLe || null });
        setIsMobileFilterOpen(false);
      }}
      categories={categories}
      selectedCategory={filters.category}
      onSelectCategory={(slug) => {
        updateUrlParams({ category: slug || null });
        setIsMobileFilterOpen(false);
      }}
      isLoadingCategories={isLoadingCategories}
      minPriceInput={minPriceInput}
      maxPriceInput={maxPriceInput}
      onMinPriceChange={setMinPriceInput}
      onMaxPriceChange={setMaxPriceInput}
      onApplyPriceRange={handleApplyPriceRange}
      customizableOnly={filters.customizable}
      onToggleCustomizable={(checked) => {
        updateUrlParams({ customizable: checked ? "true" : null });
      }}
      hasActiveFilters={hasActiveFilters}
      onClearAll={handleClearAll}
    />
  );

  return (
    <div
      ref={catalogTopRef}
      className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8"
    >
      {/* Tiêu đề trang */}
      <div className="mb-6 space-y-1">
        <p className="text-xs font-bold tracking-wider text-primary uppercase">
          Danh mục hộp quà doanh nghiệp
        </p>
        <h1 className="font-serif text-2xl font-bold text-ink sm:text-3xl">
          Bộ sưu tập Quà Tặng Việt
        </h1>
        <p className="text-sm text-muted-foreground">
          Lọc nhanh theo dịp lễ, khoảng giá và tùy chọn cá nhân hóa thiệp Canvas
          Studio.
        </p>
      </div>

      <div className="flex flex-col gap-8 lg:flex-row lg:items-start">
        {/* Sidebar Desktop (w-72) */}
        <aside
          aria-label="Bộ lọc sản phẩm"
          className="hidden w-72 shrink-0 rounded-2xl border border-border bg-surface p-5 shadow-xs lg:sticky lg:top-20 lg:block"
        >
          {filterPanelNode}
        </aside>

        {/* Cột phải: Toolbar + Chips + Lưới sản phẩm + Phân trang */}
        <div className="min-w-0 flex-1 space-y-5">
          {/* Thanh điều khiển phía trên lưới */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-surface px-4 py-3 shadow-xs">
            <div className="flex items-center gap-3">
              {/* Nút mở Mobile Sheet (< 1024px) */}
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setIsMobileFilterOpen(true)}
                className="border-border bg-surface text-ink lg:hidden"
              >
                <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
                <span>Bộ lọc</span>
                {activeFilterChips.length > 0 ? (
                  <Badge className="ml-1 bg-primary px-1.5 py-0 text-[11px] text-white">
                    {activeFilterChips.length}
                  </Badge>
                ) : null}
              </Button>

              <p className="text-sm text-muted-foreground">
                {isLoadingProducts ? (
                  <span>Đang tải kết quả...</span>
                ) : (
                  <>
                    Tìm thấy{" "}
                    <strong className="font-bold text-ink">{meta.total}</strong>{" "}
                    hộp quà
                  </>
                )}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <label
                htmlFor="catalog-sort-select"
                className="text-xs font-medium text-muted-foreground"
              >
                Sắp xếp:
              </label>
              <select
                id="catalog-sort-select"
                value={filters.sort}
                onChange={(event) =>
                  updateUrlParams({
                    sort:
                      event.target.value === "newest"
                        ? null
                        : event.target.value,
                  })
                }
                className="rounded-lg border border-border bg-page px-3 py-1.5 text-sm font-medium text-ink focus:border-primary focus:outline-none"
              >
                <option value="newest">Mới nhất</option>
                <option value="price_asc">Giá tăng dần</option>
                <option value="price_desc">Giá giảm dần</option>
              </select>
            </div>
          </div>

          {/* Chip các bộ lọc đang áp dụng */}
          {hasActiveFilters ? (
            <div className="flex flex-wrap items-center gap-2">
              {activeFilterChips.map((chip) => (
                <span
                  key={chip.key}
                  className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-1 text-xs font-medium text-ink shadow-2xs"
                >
                  <span>{chip.label}</span>
                  <button
                    type="button"
                    onClick={chip.onRemove}
                    aria-label={`Bỏ bộ lọc ${chip.label}`}
                    className="rounded-full p-0.5 text-muted-foreground transition hover:bg-page hover:text-ink"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}

              <button
                type="button"
                onClick={handleClearAll}
                className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold text-primary underline-offset-4 hover:underline"
              >
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                <span>Xóa bộ lọc</span>
              </button>
            </div>
          ) : null}

          {/* 3 trạng thái: Loading / Error / Empty / Data */}
          {isLoadingProducts ? (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, index) => (
                <ProductCardSkeleton key={index} />
              ))}
            </div>
          ) : errorMessage ? (
            <div
              role="alert"
              className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-red-200 bg-red-50/70 p-10 text-center"
            >
              <AlertCircle className="h-8 w-8 text-red-600" aria-hidden="true" />
              <div className="space-y-1">
                <h2 className="text-base font-bold text-red-900">
                  Không thể tải danh sách hộp quà
                </h2>
                <p className="text-sm text-red-800">{errorMessage}</p>
              </div>
              <Button
                type="button"
                variant="outline"
                onClick={() => setRetryCounter((prev) => prev + 1)}
                className="border-red-300 bg-white text-red-900 hover:bg-red-50"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>Thử lại</span>
              </Button>
            </div>
          ) : products.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-border bg-surface p-12 text-center">
              <PackageOpen
                className="h-10 w-10 text-muted-foreground"
                aria-hidden="true"
              />
              <div className="space-y-1">
                <h2 className="text-base font-bold text-ink">
                  Không tìm thấy hộp quà phù hợp
                </h2>
                <p className="text-sm text-muted-foreground">
                  Hãy thử thay đổi từ khóa, mở rộng khoảng giá hoặc xóa bớt tiêu
                  chí lọc.
                </p>
              </div>
              {hasActiveFilters ? (
                <Button
                  type="button"
                  onClick={handleClearAll}
                  className="bg-primary text-white hover:opacity-95"
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  <span>Xóa bộ lọc</span>
                </Button>
              ) : null}
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {products.map((product) => (
                  <ProductCard key={product.maHopQua} product={product} />
                ))}
              </div>

              <PaginationBar meta={meta} onPageChange={handlePageChange} />
            </>
          )}
        </div>
      </div>

      {/* Mobile Drawer bằng shadcn Sheet */}
      <Sheet open={isMobileFilterOpen} onOpenChange={setIsMobileFilterOpen}>
        <SheetContent side="left" className="w-80 overflow-y-auto bg-surface p-6">
          <SheetHeader className="mb-4 px-0 text-left">
            <SheetTitle className="text-lg font-bold text-ink">
              Bộ lọc sản phẩm
            </SheetTitle>
            <SheetDescription className="text-xs text-muted-foreground">
              Chọn dịp lễ, danh mục và khoảng giá hộp quà phù hợp.
            </SheetDescription>
          </SheetHeader>
          {filterPanelNode}
        </SheetContent>
      </Sheet>
    </div>
  );
}