"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { PaginationMeta } from "@/types/catalog";

interface PaginationBarProps {
  meta: PaginationMeta;
  onPageChange: (nextPage: number) => void;
}

function buildPageNumbers(current: number, totalPages: number): Array<number | "ellipsis"> {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }

  const pages: Array<number | "ellipsis"> = [1];

  if (current > 3) {
    pages.push("ellipsis");
  }

  const start = Math.max(2, current - 1);
  const end = Math.min(totalPages - 1, current + 1);
  for (let page = start; page <= end; page += 1) {
    pages.push(page);
  }

  if (current < totalPages - 2) {
    pages.push("ellipsis");
  }

  pages.push(totalPages);
  return pages;
}

export function PaginationBar({ meta, onPageChange }: PaginationBarProps) {
  if (meta.totalPages <= 1) {
    return null;
  }

  const pageNumbers = buildPageNumbers(meta.page, meta.totalPages);

  return (
    <nav
      aria-label="Phân trang sản phẩm"
      className="flex flex-wrap items-center justify-center gap-1.5 pt-4"
    >
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={meta.page <= 1}
        onClick={() => onPageChange(meta.page - 1)}
        className="border-border bg-surface text-ink"
      >
        <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        <span>Trước</span>
      </Button>

      {pageNumbers.map((entry, idx) =>
        entry === "ellipsis" ? (
          <span
            key={`ellipsis-${idx}`}
            className="px-2 text-sm text-muted-foreground"
            aria-hidden="true"
          >
            …
          </span>
        ) : (
          <button
            key={entry}
            type="button"
            onClick={() => onPageChange(entry)}
            aria-current={entry === meta.page ? "page" : undefined}
            className={cn(
              "inline-flex h-8 min-w-8 items-center justify-center rounded-lg border px-2.5 text-sm font-semibold transition",
              entry === meta.page
                ? "border-primary bg-primary text-white"
                : "border-border bg-surface text-ink hover:border-primary/50 hover:bg-page"
            )}
          >
            {entry}
          </button>
        )
      )}

      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={meta.page >= meta.totalPages}
        onClick={() => onPageChange(meta.page + 1)}
        className="border-border bg-surface text-ink"
      >
        <span>Sau</span>
        <ChevronRight className="h-4 w-4" aria-hidden="true" />
      </Button>
    </nav>
  );
}