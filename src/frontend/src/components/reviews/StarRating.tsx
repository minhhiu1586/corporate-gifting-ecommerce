"use client";

import { useState } from "react";
import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

interface StarRatingProps {
  value: number;
  size?: "sm" | "md" | "lg";
  interactive?: boolean;
  disabled?: boolean;
  onChange?: (rating: number) => void;
  className?: string;
  ariaLabel?: string;
}

const STAR_VALUES: ReadonlyArray<number> = [1, 2, 3, 4, 5];

const SIZE_CLASS_MAP: Record<NonNullable<StarRatingProps["size"]>, string> = {
  sm: "h-4 w-4",
  md: "h-5 w-5",
  lg: "h-6 w-6",
};

export function StarRating({
  value,
  size = "md",
  interactive = false,
  disabled = false,
  onChange,
  className,
  ariaLabel,
}: StarRatingProps) {
  const [hoveredStar, setHoveredStar] = useState<number | null>(null);

  const safeValue = Number.isFinite(value)
    ? Math.max(0, Math.min(5, value))
    : 0;
  const iconClass = SIZE_CLASS_MAP[size];

  if (interactive) {
    const activeRating = hoveredStar ?? Math.round(safeValue);

    return (
      <div
        role="radiogroup"
        aria-label={ariaLabel ?? "Chọn số sao đánh giá"}
        onMouseLeave={() => setHoveredStar(null)}
        className={cn("inline-flex items-center gap-1", className)}
      >
        {STAR_VALUES.map((star) => {
          const isFilled = star <= activeRating;
          const isSelected = star === Math.round(safeValue);

          return (
            <button
              key={star}
              type="button"
              role="radio"
              aria-checked={isSelected}
              aria-label={`${star} sao`}
              disabled={disabled}
              onMouseEnter={() => {
                if (!disabled) setHoveredStar(star);
              }}
              onFocus={() => {
                if (!disabled) setHoveredStar(star);
              }}
              onBlur={() => setHoveredStar(null)}
              onClick={() => {
                if (!disabled && onChange) {
                  onChange(star);
                }
              }}
              className={cn(
                "rounded-md p-0.5 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50",
                disabled
                  ? "cursor-not-allowed opacity-60"
                  : "cursor-pointer hover:scale-110"
              )}
            >
              <Star
                className={cn(
                  iconClass,
                  isFilled
                    ? "fill-amber-400 text-amber-500"
                    : "fill-transparent text-muted-foreground/50"
                )}
                aria-hidden="true"
              />
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div
      role="img"
      aria-label={ariaLabel ?? `Đánh giá ${safeValue.toFixed(1)} trên 5 sao`}
      className={cn("inline-flex items-center gap-0.5", className)}
    >
      {STAR_VALUES.map((star) => {
        const fillPercent = Math.round(
          Math.max(0, Math.min(1, safeValue - (star - 1))) * 100
        );

        return (
          <span
            key={star}
            className="relative inline-flex shrink-0"
            aria-hidden="true"
          >
            <Star
              className={cn(
                iconClass,
                "fill-transparent text-muted-foreground/40"
              )}
            />
            {fillPercent > 0 ? (
              <span
                className="pointer-events-none absolute inset-0 overflow-hidden"
                style={{ width: `${fillPercent}%` }}
              >
                <Star
                  className={cn(iconClass, "fill-amber-400 text-amber-500")}
                />
              </span>
            ) : null}
          </span>
        );
      })}
    </div>
  );
}