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
  ChevronDown,
  PackageOpen,
  RotateCcw,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { PaginationBar } from "@/components/catalog/PaginationBar";
import { ProductCard } from "@/components/catalog/ProductCard";
import { ProductCardSkeleton } from "@/components/catalog/ProductCardSkeleton";
import { getFriendlyErrorMessage } from "@/lib/api-client";
import { formatOccasionLabel, formatVnd } from "@/lib/catalog-utils";
import { cn } from "@/lib/utils";
import { catalogService } from "@/services/catalog-service";
import type {
  CategoryResponse,
  PaginationMeta,
  ProductSortOption,
  ProductSummaryResponse,
} from "@/types/catalog";

const DEFAULT_LIMIT = 12;

const PRICE_PRESETS = [
  { label: "Dưới 500k", minPrice: "", maxPrice: "500000" },
  { label: "500k – 1 triệu", minPrice: "500000", maxPrice: "1000000" },
  { label: "Trên 1 triệu", minPrice: "1000000", maxPrice: "" },
] as const;

type CatalogCollection =
  | ""
  | "best-sellers"
  | "for-you"
  | "recently-viewed"
  | "newest";

interface ParsedFilters {
  q: string;
  category: string;
  dipLe: string;
  minPrice?: number;
  maxPrice?: number;
  customizable: boolean;
  onSale: boolean;
  collection: CatalogCollection;
  sort: ProductSortOption;
  page: number;
}

function formatCategoryLabel(rawName: string): string {
  return rawName
    .replace(/\bvà\s+Onboarding\b/gi, "& Nhân viên mới")
    .replace(/\bOnboarding\b/gi, "Nhân viên mới")
    .trim();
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

function parseCollection(raw: string | null): CatalogCollection {
  if (
    raw === "best-sellers" ||
    raw === "for-you" ||
    raw === "recently-viewed" ||
    raw === "newest"
  ) {
    return raw;
  }
  return "";
}

const COLLECTION_ENDPOINTS: Record<
  Exclude<CatalogCollection, "" | "newest">,
  string
> = {
  "best-sellers": "/products/recommendations/best-sellers",
  "for-you": "/me/recommendations",
  "recently-viewed": "/me/recently-viewed",
};

const COLLECTION_LABELS: Record<Exclude<CatalogCollection, "">, string> = {
  "best-sellers": "Hộp quà bán chạy",
  "for-you": "Hộp quà dành cho bạn",
  "recently-viewed": "Hộp quà vừa xem",
  newest: "Hộp quà mới về",
};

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
      onSale: searchParams.get("onSale") === "true",
      collection: parseCollection(searchParams.get("collection")),
      sort: parseSortOption(searchParams.get("sort")),
      page: rawPage && rawPage >= 1 ? rawPage : 1,
    };
  }, [searchParams]);

  const [minPriceInput, setMinPriceInput] = useState<string>(
    filters.minPrice !== undefined ? String(filters.minPrice) : ""
  );
  const [maxPriceInput, setMaxPriceInput] = useState<string>(
    filters.maxPrice !== undefined ? String(filters.maxPrice) : ""
  );
  const [showCustomPrice, setShowCustomPrice] = useState<boolean>(false);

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

  const [previousFilters, setPreviousFilters] = useState(filters);
  if (previousFilters !== filters) {
    setPreviousFilters(filters);
    if (previousFilters.minPrice !== filters.minPrice) {
      setMinPriceInput(String(filters.minPrice ?? ""));
    }
    if (previousFilters.maxPrice !== filters.maxPrice) {
      setMaxPriceInput(String(filters.maxPrice ?? ""));
    }
  }

  const updateUrlParams = useCallback(
    (
      updates: Record<string, string | null>,
      options?: { resetPage?: boolean }
    ) => {
      const nextParams = new URLSearchParams(searchParams.toString());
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

  useEffect(() => {
    let isMounted = true;

    async function loadProducts(): Promise<void> {
      setIsLoadingProducts(true);
      setErrorMessage(null);
      try {
        const discoveryEndpoint =
          filters.collection && filters.collection !== "newest"
            ? COLLECTION_ENDPOINTS[filters.collection]
            : null;

        if (discoveryEndpoint) {
          const discovered = await catalogService.discover(discoveryEndpoint);
          let list = discovered.items ?? [];
          if (filters.q) {
            const needle = filters.q.toLowerCase();
            list = list.filter(
              (item) =>
                item.tenHopQua.toLowerCase().includes(needle) ||
                (item.moTaNgan ?? "").toLowerCase().includes(needle) ||
                item.maSku.toLowerCase().includes(needle)
            );
          }
          if (filters.category) {
            list = list.filter((item) => item.danhMucSlug === filters.category);
          }
          if (filters.dipLe) {
            list = list.filter(
              (item) =>
                (item.dipLe ?? "").toLowerCase() === filters.dipLe.toLowerCase()
            );
          }
          if (filters.minPrice !== undefined) {
            list = list.filter((item) => item.giaCoBan >= filters.minPrice!);
          }
          if (filters.maxPrice !== undefined) {
            list = list.filter((item) => item.giaCoBan <= filters.maxPrice!);
          }
          if (filters.customizable) {
            list = list.filter((item) => item.choPhepCaNhanHoa);
          }
          if (filters.onSale) {
            list = list.filter(
              (item) =>
                typeof item.giaNiemYet === "number" &&
                item.giaNiemYet > item.giaCoBan
            );
          }
          if (filters.sort === "price_asc") {
            list = [...list].sort((a, b) => a.giaCoBan - b.giaCoBan);
          } else if (filters.sort === "price_desc") {
            list = [...list].sort((a, b) => b.giaCoBan - a.giaCoBan);
          }

          const total = list.length;
          const totalPages = Math.max(1, Math.ceil(total / DEFAULT_LIMIT));
          const safePage = Math.min(filters.page, totalPages);
          const start = (safePage - 1) * DEFAULT_LIMIT;
          if (isMounted) {
            setProducts(list.slice(start, start + DEFAULT_LIMIT));
            setMeta({
              page: safePage,
              limit: DEFAULT_LIMIT,
              total,
              totalPages,
            });
          }
        } else {
          const result = await catalogService.getProducts({
            q: filters.q || undefined,
            category: filters.category || undefined,
            dipLe: filters.dipLe || undefined,
            minPrice: filters.minPrice,
            maxPrice: filters.maxPrice,
            customizable: filters.customizable ? true : undefined,
            onSale: filters.onSale ? true : undefined,
            sort: filters.sort,
            page: filters.page,
            limit: DEFAULT_LIMIT,
          });

          if (isMounted) {
            setProducts(result.items);
            setMeta(result.meta);
          }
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

  const activeCategoryName = useMemo<string | null>(() => {
    if (!filters.category) {
      return null;
    }
    const found = categories.find(
      (cat) => cat.duongDanSlug === filters.category
    );
    return found ? formatCategoryLabel(found.tenDanhMuc) : filters.category;
  }, [categories, filters.category]);

  const activeFilterChips = useMemo(() => {
    const chips: Array<{ key: string; label: string; onRemove: () => void }> =
      [];

    if (filters.q) {
      chips.push({
        key: "q",
        label: `Từ khóa: "${filters.q}"`,
        onRemove: () => updateUrlParams({ q: null }),
      });
    }

    if (filters.dipLe) {
      chips.push({
        key: "dipLe",
        label: `Dịp lễ: ${formatOccasionLabel(filters.dipLe)}`,
        onRemove: () => updateUrlParams({ dipLe: null }),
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
        label: "Hỗ trợ in thiệp",
        onRemove: () => updateUrlParams({ customizable: null }),
      });
    }

    if (filters.onSale) {
      chips.push({
        key: "onSale",
        label: "Đang giảm giá",
        onRemove: () => updateUrlParams({ onSale: null }),
      });
    }

    if (filters.collection) {
      chips.push({
        key: "collection",
        label: COLLECTION_LABELS[filters.collection],
        onRemove: () => updateUrlParams({ collection: null }),
      });
    }

    return chips;
  }, [filters, updateUrlParams]);

  const hasActiveFilters =
    activeFilterChips.length > 0 || filters.category.length > 0;

  const handleClearAll = useCallback(() => {
    setMinPriceInput("");
    setMaxPriceInput("");
    setShowCustomPrice(false);
    router.push(pathname, { scroll: false });
  }, [pathname, router]);

  const handleApplyPriceRange = (minRaw: string, maxRaw: string) => {
    setMinPriceInput(minRaw);
    setMaxPriceInput(maxRaw);
    setShowCustomPrice(false);
    updateUrlParams(
      {
        minPrice: minRaw.trim() || null,
        maxPrice: maxRaw.trim() || null,
      },
      { resetPage: true }
    );
  };

  const handleCustomPriceSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    handleApplyPriceRange(minPriceInput, maxPriceInput);
  };

  const handlePageChange = (nextPage: number) => {
    updateUrlParams(
      { page: nextPage <= 1 ? null : String(nextPage) },
      { resetPage: false }
    );
    catalogTopRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div
      ref={catalogTopRef}
      className="shop-catalog mx-auto max-w-7xl space-y-5 px-4 py-7 sm:px-6 lg:px-8"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h1 className="shop-heading">
          {filters.q
            ? `Kết quả cho “${filters.q}”`
            : filters.onSale
              ? "Hộp quà đang giảm giá"
              : filters.collection
                ? COLLECTION_LABELS[filters.collection]
                : activeCategoryName ?? "Tất cả hộp quà"}
        </h1>
        <p className="text-sm text-muted-foreground">
          {isLoadingProducts ? (
            <span>Đang tải...</span>
          ) : (
            <>
              <strong className="font-bold text-ink">{meta.total}</strong> hộp
              quà
            </>
          )}
        </p>
      </div>

      <div className="space-y-3 rounded-[12px] border border-border bg-white p-3.5 shadow-[0_2px_12px_rgba(50,32,43,0.03)] sm:p-4">
        <div
          role="tablist"
          aria-label="Danh mục hộp quà"
          className="flex items-center gap-2 overflow-x-auto pb-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={filters.category === ""}
            onClick={() => updateUrlParams({ category: null, dipLe: null })}
            className={cn(
              "shrink-0 rounded-[8px] px-3.5 py-2 text-xs font-semibold transition sm:text-sm",
              filters.category === ""
                ? "bg-primary text-white"
                : "bg-[#faf6f3] text-ink hover:bg-[#f2e8e2]"
            )}
          >
            Tất cả
          </button>

          {isLoadingCategories
            ? Array.from({ length: 5 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-9 w-24 shrink-0 animate-pulse rounded-[8px] bg-[#f5efe9]"
                />
              ))
            : categories.map((cat) => {
                const isSelected = filters.category === cat.duongDanSlug;
                return (
                  <button
                    key={cat.maDanhMuc}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() =>
                      updateUrlParams({
                        category: isSelected ? null : cat.duongDanSlug,
                        dipLe: null,
                      })
                    }
                    className={cn(
                      "shrink-0 rounded-[8px] px-3.5 py-2 text-xs font-semibold transition sm:text-sm",
                      isSelected
                        ? "bg-primary text-white"
                        : "bg-[#faf6f3] text-ink hover:bg-[#f2e8e2]"
                    )}
                  >
                    {formatCategoryLabel(cat.tenDanhMuc)}
                  </button>
                );
              })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/80 pt-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-xs font-semibold text-muted-foreground">
              Mức giá:
            </span>
            {PRICE_PRESETS.map((preset) => {
              const isActive =
                minPriceInput === preset.minPrice &&
                maxPriceInput === preset.maxPrice &&
                (filters.minPrice !== undefined ||
                  filters.maxPrice !== undefined);
              return (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() =>
                    isActive
                      ? handleApplyPriceRange("", "")
                      : handleApplyPriceRange(preset.minPrice, preset.maxPrice)
                  }
                  className={cn(
                    "rounded-[7px] border px-2.5 py-1.5 text-xs font-medium transition",
                    isActive
                      ? "border-primary bg-primary text-white"
                      : "border-border bg-white text-ink hover:border-primary/40 hover:bg-[#faf6f3]"
                  )}
                >
                  {preset.label}
                </button>
              );
            })}

            <button
              type="button"
              onClick={() =>
                updateUrlParams({ onSale: filters.onSale ? null : "true" })
              }
              className={cn(
                "rounded-[7px] border px-2.5 py-1.5 text-xs font-medium transition",
                filters.onSale
                  ? "border-primary bg-primary text-white"
                  : "border-border bg-white text-ink hover:bg-[#faf6f3]"
              )}
            >
              Đang giảm giá
            </button>

            <button
              type="button"
              onClick={() => setShowCustomPrice((prev) => !prev)}
              className={cn(
                "inline-flex items-center gap-1 rounded-[7px] border px-2.5 py-1.5 text-xs font-medium transition",
                showCustomPrice
                  ? "border-primary/50 bg-[#faf6f3] text-primary"
                  : "border-border bg-white text-muted-foreground hover:text-ink"
              )}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Tự chọn</span>
              <ChevronDown
                className={cn(
                  "h-3.5 w-3.5 transition-transform",
                  showCustomPrice && "rotate-180"
                )}
              />
            </button>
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
                    event.target.value === "newest" ? null : event.target.value,
                })
              }
              className="h-9 rounded-[8px] border border-border bg-[#faf6f3] px-3 text-xs font-semibold text-ink focus:border-primary focus:outline-none sm:text-sm"
            >
              <option value="newest">Mới nhất</option>
              <option value="price_asc">Giá tăng dần</option>
              <option value="price_desc">Giá giảm dần</option>
            </select>
          </div>
        </div>

        {showCustomPrice ? (
          <form
            onSubmit={handleCustomPriceSubmit}
            className="flex flex-wrap items-end gap-2.5 border-t border-border/70 pt-3"
          >
            <div className="w-36 space-y-1">
              <label
                htmlFor="filter-min-price"
                className="block text-[11px] font-medium text-muted-foreground"
              >
                Từ giá (đ)
              </label>
              <input
                id="filter-min-price"
                type="number"
                min={0}
                step={50000}
                inputMode="numeric"
                value={minPriceInput}
                onChange={(event) => setMinPriceInput(event.target.value)}
                placeholder="0"
                className="h-9 w-full rounded-[8px] border border-border bg-white px-2.5 text-sm text-ink focus:border-primary focus:outline-none"
              />
            </div>

            <div className="w-36 space-y-1">
              <label
                htmlFor="filter-max-price"
                className="block text-[11px] font-medium text-muted-foreground"
              >
                Đến giá (đ)
              </label>
              <input
                id="filter-max-price"
                type="number"
                min={0}
                step={50000}
                inputMode="numeric"
                value={maxPriceInput}
                onChange={(event) => setMaxPriceInput(event.target.value)}
                placeholder="2000000"
                className="h-9 w-full rounded-[8px] border border-border bg-white px-2.5 text-sm text-ink focus:border-primary focus:outline-none"
              />
            </div>

            <button
              type="submit"
              className="h-9 rounded-[8px] bg-primary px-4 text-xs font-semibold text-white transition hover:opacity-95"
            >
              Áp dụng
            </button>
          </form>
        ) : null}
      </div>

      {activeFilterChips.length > 0 ? (
        <div className="flex flex-wrap items-center gap-2">
          {activeFilterChips.map((chip) => (
            <span
              key={chip.key}
              className="inline-flex items-center gap-1.5 rounded-[8px] border border-border bg-white px-3 py-1 text-xs font-medium text-ink"
            >
              <span>{chip.label}</span>
              <button
                type="button"
                onClick={chip.onRemove}
                aria-label={`Bỏ bộ lọc ${chip.label}`}
                className="rounded-full p-0.5 text-muted-foreground transition hover:bg-[#faf6f3] hover:text-ink"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}

          {hasActiveFilters ? (
            <button
              type="button"
              onClick={handleClearAll}
              className="inline-flex items-center gap-1 px-2 py-1 text-xs font-semibold text-primary underline-offset-4 hover:underline"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              <span>Xóa bộ lọc</span>
            </button>
          ) : null}
        </div>
      ) : null}

      {isLoadingProducts ? (
        <div className="shop-grid">
          {Array.from({ length: 8 }).map((_, index) => (
            <ProductCardSkeleton key={index} />
          ))}
        </div>
      ) : errorMessage ? (
        <div
          role="alert"
          className="flex flex-col items-center justify-center gap-3 rounded-[12px] border border-red-200 bg-red-50/70 p-10 text-center"
        >
          <AlertCircle className="h-8 w-8 text-red-600" aria-hidden="true" />
          <div className="space-y-1">
            <h2 className="text-base font-bold text-red-900">
              Không thể tải danh sách hộp quà
            </h2>
            <p className="text-sm text-red-800">{errorMessage}</p>
          </div>
          <button
            type="button"
            onClick={() => setRetryCounter((prev) => prev + 1)}
            className="inline-flex h-9 items-center gap-1.5 rounded-[8px] border border-red-300 bg-white px-4 text-xs font-semibold text-red-900 hover:bg-red-50"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Thử lại</span>
          </button>
        </div>
      ) : products.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-[12px] border border-border bg-white p-12 text-center">
          <PackageOpen
            className="h-10 w-10 text-muted-foreground"
            aria-hidden="true"
          />
          <div className="space-y-1">
            <h2 className="text-base font-bold text-ink">
              Không có hộp quà phù hợp
            </h2>
            <p className="text-sm text-muted-foreground">
              Thử đổi mức giá hoặc xem tất cả hộp quà.
            </p>
          </div>
          {hasActiveFilters ? (
            <button
              type="button"
              onClick={handleClearAll}
              className="mt-1 inline-flex h-10 items-center gap-1.5 rounded-[8px] bg-primary px-4 text-sm font-semibold text-white transition hover:opacity-95"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Xem tất cả hộp quà</span>
            </button>
          ) : null}
        </div>
      ) : (
        <>
          <div className="shop-grid">
            {products.map((product, index) => (
              <ProductCard
                priority={index < 4}
                key={product.maHopQua}
                product={product}
              />
            ))}
          </div>

          <PaginationBar meta={meta} onPageChange={handlePageChange} />
        </>
      )}
    </div>
  );
}
