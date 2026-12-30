"use client";

import { CalendarHeart } from "lucide-react";
import { formatOccasionLabel } from "@/lib/catalog-utils";
import { cn } from "@/lib/utils";

interface OccasionFilterBarProps {
  occasions: ReadonlyArray<string>;
  selectedOccasion: string;
  isLoading: boolean;
  onSelectOccasion: (dipLe: string) => void;
}

export function OccasionFilterBar({
  occasions,
  selectedOccasion,
  isLoading,
  onSelectOccasion,
}: OccasionFilterBarProps) {
  return (
    <section aria-label="Lọc nhanh theo dịp lễ" className="space-y-3">
      <div className="flex items-center gap-2">
        <CalendarHeart className="h-4 w-4 text-primary" aria-hidden="true" />
        <h2 className="text-sm font-bold tracking-wide text-ink uppercase">
          Lọc nhanh theo dịp lễ
        </h2>
      </div>

      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => onSelectOccasion("")}
          aria-pressed={selectedOccasion === ""}
          className={cn(
            "shrink-0 rounded-full border px-4 py-2 text-sm font-semibold transition",
            selectedOccasion === ""
              ? "border-primary bg-primary text-white shadow-xs"
              : "border-border bg-surface text-ink hover:border-primary/50 hover:bg-page"
          )}
        >
          Tất cả
        </button>

        {isLoading
          ? Array.from({ length: 4 }).map((_, index) => (
              <div
                key={index}
                aria-hidden="true"
                className="h-9 w-28 shrink-0 animate-pulse rounded-full bg-muted"
              />
            ))
          : occasions.map((dipLe) => {
              const isSelected = selectedOccasion === dipLe;
              return (
                <button
                  key={dipLe}
                  type="button"
                  onClick={() => onSelectOccasion(dipLe)}
                  aria-pressed={isSelected}
                  className={cn(
                    "shrink-0 rounded-full border px-4 py-2 text-sm font-semibold transition",
                    isSelected
                      ? "border-primary bg-primary text-white shadow-xs"
                      : "border-border bg-surface text-ink hover:border-primary/50 hover:bg-page"
                  )}
                >
                  {formatOccasionLabel(dipLe)}
                </button>
              );
            })}
      </div>
    </section>
  );
}