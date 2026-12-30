"use client";

import type { FormEvent } from "react";
import { RotateCcw, Search, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatOccasionLabel } from "@/lib/catalog-utils";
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
  keywordInput: string;
  onKeywordChange: (value: string) => void;
  onKeywordSubmit: (event: FormEvent<HTMLFormElement>) => void;
  occasions: ReadonlyArray<string>;
  selectedDipLe: string;
  onSelectDipLe: (dipLe: string) => void;
  categories: ReadonlyArray<CategoryResponse>;
  selectedCategory: string;
  onSelectCategory: (slug: string) => void;
  isLoadingCategories: boolean;
  minPriceInput: string;
  maxPriceInput: string;
  onMinPriceChange: (value: string) => void;
  onMaxPriceChange: (value: string) => void;
  onApplyPriceRange: (minPrice: string, maxPrice: string) => void;
  customizableOnly: boolean;
  onToggleCustomizable: (checked: boolean) => void;
  hasActiveFilters: boolean;
  onClearAll: () => void;
}

export function ProductFilterPanel({
  keywordInput,
  onKeywordChange,
  onKeywordSubmit,
  occasions,
  selectedDipLe,
  onSelectDipLe,
  categories,
  selectedCategory,
  onSelectCategory,
  isLoadingCategories,
  minPriceInput,
  maxPriceInput,
  onMinPriceChange,
  onMaxPriceChange,
  onApplyPriceRange,
  customizableOnly,
  onToggleCustomizable,
  hasActiveFilters,
  onClearAll,
}: ProductFilterPanelProps) {
  const handlePriceFormSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onApplyPriceRange(minPriceInput, maxPriceInput);
  };

  return (
    <div className="space-y-6">
      {/* Tìm kiếm từ khóa */}
      <form onSubmit={onKeywordSubmit} className="space-y-2">
        <Label htmlFor="catalog-search-q" className="text-xs font-bold uppercase text-ink">
          Tìm kiếm hộp quà
        </Label>
        <div className="relative">
          <Input
            id="catalog-search-q"
            type="search"
            value={keywordInput}
            onChange={(event) => onKeywordChange(event.target.value)}
            placeholder="Nhập tên hộp quà, SKU..."
            className="bg-surface pr-9 text-sm"
          />
          <button
            type="submit"
            aria-label="Tìm kiếm"
            className="absolute top-1/2 right-2.5 -translate-y-1/2 text-muted-foreground transition hover:text-primary"
          >
            <Search className="h-4 w-4" />
          </button>
        </div>
      </form>

      {/* Lọc theo Dịp lễ */}
      <div className="space-y-2.5 border-t border-border pt-5">
        <p className="text-xs font-bold tracking-wide text-ink uppercase">
          Dịp lễ
        </p>
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => onSelectDipLe("")}
            className={cn(
              "rounded-lg border px-3 py-1.5 text-xs font-semibold transition",
              selectedDipLe === ""
                ? "border-primary bg-primary text-white"
                : "border-border bg-surface text-ink hover:bg-page"
            )}
          >
            Tất cả
          </button>

          {isLoadingCategories
            ? Array.from({ length: 3 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-7 w-20 animate-pulse rounded-lg bg-muted"
                />
              ))
            : occasions.map((dipLe) => {
                const isSelected = selectedDipLe === dipLe;
                return (
                  <button
                    key={dipLe}
                    type="button"
                    onClick={() => onSelectDipLe(isSelected ? "" : dipLe)}
                    className={cn(
                      "rounded-lg border px-3 py-1.5 text-xs font-semibold transition",
                      isSelected
                        ? "border-primary bg-primary text-white"
                        : "border-border bg-surface text-ink hover:bg-page"
                    )}
                  >
                    {formatOccasionLabel(dipLe)}
                  </button>
                );
              })}
        </div>
      </div>

      {/* Lọc theo Danh mục */}
      <div className="space-y-2.5 border-t border-border pt-5">
        <p className="text-xs font-bold tracking-wide text-ink uppercase">
          Danh mục hộp quà
        </p>
        <div className="space-y-1">
          <button
            type="button"
            onClick={() => onSelectCategory("")}
            className={cn(
              "flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm transition",
              selectedCategory === ""
                ? "bg-primary font-semibold text-white"
                : "text-ink hover:bg-page"
            )}
          >
            <span>Tất cả danh mục</span>
          </button>

          {isLoadingCategories ? (
            <div className="space-y-1.5 pt-1">
              {Array.from({ length: 4 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-8 w-full animate-pulse rounded-lg bg-muted"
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
                    "flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm transition",
                    isSelected
                      ? "bg-primary font-semibold text-white"
                      : "text-ink hover:bg-page"
                  )}
                >
                  <span className="truncate">{cat.tenDanhMuc}</span>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Lọc Khoảng giá */}
      <form
        onSubmit={handlePriceFormSubmit}
        className="space-y-3 border-t border-border pt-5"
      >
        <p className="text-xs font-bold tracking-wide text-ink uppercase">
          Khoảng giá mỗi hộp (VNĐ)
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
                  "rounded-lg border px-2.5 py-1 text-xs font-medium transition",
                  isActive
                    ? "border-primary bg-primary text-white"
                    : "border-border bg-surface text-ink hover:bg-page"
                )}
              >
                {preset.label}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div className="space-y-1">
            <Label htmlFor="filter-min-price" className="text-xs text-muted-foreground">
              Từ giá
            </Label>
            <Input
              id="filter-min-price"
              type="number"
              min={0}
              step={50000}
              inputMode="numeric"
              value={minPriceInput}
              onChange={(event) => onMinPriceChange(event.target.value)}
              placeholder="0"
              className="bg-surface text-sm"
            />
          </div>

          <div className="space-y-1">
            <Label htmlFor="filter-max-price" className="text-xs text-muted-foreground">
              Đến giá
            </Label>
            <Input
              id="filter-max-price"
              type="number"
              min={0}
              step={50000}
              inputMode="numeric"
              value={maxPriceInput}
              onChange={(event) => onMaxPriceChange(event.target.value)}
              placeholder="2000000"
              className="bg-surface text-sm"
            />
          </div>
        </div>

        <Button
          type="submit"
          variant="outline"
          size="sm"
          className="w-full border-border bg-surface text-ink hover:border-primary hover:bg-page"
        >
          Áp dụng khoảng giá
        </Button>
      </form>

      {/* Cá nhân hóa */}
      <div className="border-t border-border pt-5">
        <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-border bg-page/70 p-3 transition hover:border-primary/40">
          <input
            type="checkbox"
            checked={customizableOnly}
            onChange={(event) => onToggleCustomizable(event.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-border accent-[var(--primary)]"
          />
          <span className="text-xs leading-relaxed text-ink">
            <span className="flex items-center gap-1 font-semibold">
              <Sparkles className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              Chỉ hiện hộp hỗ trợ cá nhân hóa
            </span>
            <span className="mt-0.5 block text-muted-foreground">
              Thiết kế thiệp, in logo &amp; QR trên Canvas Studio
            </span>
          </span>
        </label>
      </div>

      {/* Xóa bộ lọc */}
      {hasActiveFilters ? (
        <div className="border-t border-border pt-4">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onClearAll}
            className="w-full text-red-700 hover:bg-red-50 hover:text-red-800"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Xóa toàn bộ bộ lọc</span>
          </Button>
        </div>
      ) : null}
    </div>
  );
}