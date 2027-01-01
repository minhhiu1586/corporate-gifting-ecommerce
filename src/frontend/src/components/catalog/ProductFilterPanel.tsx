"use client";

import type { FormEvent } from "react";
import { RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";
import type { CategoryResponse } from "@/types/catalog";

export interface PricePreset {
  label: string;
  minPrice: string;
  maxPrice: string;
}

const PRICE_PRESETS: ReadonlyArray<PricePreset> = [
  { label: "Dưới 500k", minPrice: "", maxPrice: "500000" },
  { label: "500k – 1 triệu", minPrice: "500000", maxPrice: "1000000" },
  { label: "Trên 1 triệu", minPrice: "1000000", maxPrice: "" },
];

interface ProductFilterPanelProps {
  categories: ReadonlyArray<CategoryResponse>;
  selectedCategory: string;
  onSelectCategory: (slug: string) => void;
  isLoadingCategories: boolean;
  minPriceInput: string;
  maxPriceInput: string;
  onMinPriceChange: (value: string) => void;
  onMaxPriceChange: (value: string) => void;
  onApplyPriceRange: (minPrice: string, maxPrice: string) => void;
  hasActiveFilters: boolean;
  onClearAll: () => void;
}

export function ProductFilterPanel({
  categories,
  selectedCategory,
  onSelectCategory,
  isLoadingCategories,
  minPriceInput,
  maxPriceInput,
  onMinPriceChange,
  onMaxPriceChange,
  onApplyPriceRange,
  hasActiveFilters,
  onClearAll,
}: ProductFilterPanelProps) {
  const handlePriceFormSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onApplyPriceRange(minPriceInput, maxPriceInput);
  };

  return (
    <div className="space-y-6">
      <div className="space-y-2.5">
        <p className="text-xs font-bold tracking-wider text-muted-foreground uppercase">
          Danh mục
        </p>
        <div className="space-y-1">
          <button
            type="button"
            onClick={() => onSelectCategory("")}
            className={cn(
              "flex w-full items-center justify-between rounded-[8px] px-3 py-2 text-left text-sm transition",
              selectedCategory === ""
                ? "bg-primary font-semibold text-white"
                : "text-ink hover:bg-[#faf6f3]"
            )}
          >
            <span>Tất cả hộp quà</span>
          </button>

          {isLoadingCategories ? (
            <div className="space-y-1.5 pt-1">
              {Array.from({ length: 5 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-9 w-full animate-pulse rounded-[8px] bg-[#f5efe9]"
                />
              ))}
            </div>
          ) : (
            categories.map((cat) => {
              const isSelected = selectedCategory === cat.duongDanSlug;
              return (
                <button
                  key={cat.maDanhMuc}
                  type="button"
                  onClick={() =>
                    onSelectCategory(isSelected ? "" : cat.duongDanSlug)
                  }
                  className={cn(
                    "flex w-full items-center justify-between rounded-[8px] px-3 py-2 text-left text-sm transition",
                    isSelected
                      ? "bg-primary font-semibold text-white"
                      : "text-ink hover:bg-[#faf6f3]"
                  )}
                >
                  <span className="truncate">{cat.tenDanhMuc}</span>
                </button>
              );
            })
          )}
        </div>
      </div>

      <form
        onSubmit={handlePriceFormSubmit}
        className="space-y-3 border-t border-border pt-5"
      >
        <p className="text-xs font-bold tracking-wider text-muted-foreground uppercase">
          Khoảng giá mỗi hộp
        </p>

        <div className="flex flex-wrap gap-1.5">
          {PRICE_PRESETS.map((preset) => {
            const isActive =
              minPriceInput === preset.minPrice &&
              maxPriceInput === preset.maxPrice;
            return (
              <button
                key={preset.label}
                type="button"
                onClick={() =>
                  onApplyPriceRange(preset.minPrice, preset.maxPrice)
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
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div className="space-y-1">
            <label
              htmlFor="filter-min-price"
              className="block text-xs text-muted-foreground"
            >
              Từ giá
            </label>
            <input
              id="filter-min-price"
              type="number"
              min={0}
              step={50000}
              inputMode="numeric"
              value={minPriceInput}
              onChange={(event) => onMinPriceChange(event.target.value)}
              placeholder="0"
              className="h-9 w-full rounded-[8px] border border-border bg-white px-2.5 text-sm text-ink focus:border-primary focus:outline-none"
            />
          </div>

          <div className="space-y-1">
            <label
              htmlFor="filter-max-price"
              className="block text-xs text-muted-foreground"
            >
              Đến giá
            </label>
            <input
              id="filter-max-price"
              type="number"
              min={0}
              step={50000}
              inputMode="numeric"
              value={maxPriceInput}
              onChange={(event) => onMaxPriceChange(event.target.value)}
              placeholder="2.000.000"
              className="h-9 w-full rounded-[8px] border border-border bg-white px-2.5 text-sm text-ink focus:border-primary focus:outline-none"
            />
          </div>
        </div>

        <button
          type="submit"
          className="h-9 w-full rounded-[8px] border border-ink/20 bg-[#faf6f3] text-xs font-semibold text-ink transition hover:border-ink hover:bg-ink hover:text-white"
        >
          Áp dụng
        </button>
      </form>

      {hasActiveFilters ? (
        <div className="border-t border-border pt-4">
          <button
            type="button"
            onClick={onClearAll}
            className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-[8px] text-xs font-semibold text-red-700 transition hover:bg-red-50"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Xóa bộ lọc</span>
          </button>
        </div>
      ) : null}
    </div>
  );
}
