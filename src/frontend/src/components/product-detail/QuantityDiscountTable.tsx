import { BadgePercent } from "lucide-react";
import { calculateTierPricing, formatVnd } from "@/lib/catalog-utils";
import { cn } from "@/lib/utils";
import type { QuantityDiscountDto } from "@/types/catalog";

interface QuantityDiscountTableProps {
  basePrice: number;
  tiers: ReadonlyArray<QuantityDiscountDto>;
  activeMinQty: number | null;
}

export function QuantityDiscountTable({
  basePrice,
  tiers,
  activeMinQty,
}: QuantityDiscountTableProps) {
  const sortedTiers = tiers
    .filter((tier) => tier.minQty > 0 && tier.percent >= 0)
    .slice()
    .sort((a, b) => a.minQty - b.minQty);

  if (sortedTiers.length === 0) {
    return null;
  }

  return (
    <div className="space-y-2.5">
      <div className="flex items-center gap-2">
        <BadgePercent className="h-4 w-4 text-primary" aria-hidden="true" />
        <h2 className="text-sm font-bold text-ink">
          Bảng chiết khấu B2B theo số lượng
        </h2>
      </div>

      <div className="overflow-hidden rounded-xl border border-border bg-surface">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border bg-page text-xs font-semibold text-muted-foreground uppercase">
            <tr>
              <th className="px-3.5 py-2.5">Số lượng</th>
              <th className="px-3.5 py-2.5">Mức giảm</th>
              <th className="px-3.5 py-2.5 text-right">Đơn giá tham khảo</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {sortedTiers.map((tier, index) => {
              const nextTier = sortedTiers[index + 1];
              const rangeLabel = nextTier
                ? `${tier.minQty} – ${nextTier.minQty - 1} hộp`
                : `Từ ${tier.minQty} hộp trở lên`;
              const { unitPrice } = calculateTierPricing(basePrice, tier.minQty, [tier]);
              const isActive = activeMinQty === tier.minQty;

              return (
                <tr
                  key={tier.minQty}
                  className={cn(
                    "transition-colors",
                    isActive
                      ? "bg-primary/10 font-semibold text-ink"
                      : "text-ink"
                  )}
                >
                  <td className="px-3.5 py-2.5">
                    <span className="inline-flex items-center gap-2">
                      <span>{rangeLabel}</span>
                      {isActive ? (
                        <span className="rounded-full bg-primary px-2 py-0.5 text-[10px] font-bold text-white">
                          Đang áp dụng
                        </span>
                      ) : null}
                    </span>
                  </td>
                  <td className="px-3.5 py-2.5 font-semibold text-primary">
                    -{tier.percent}%
                  </td>
                  <td className="px-3.5 py-2.5 text-right font-mono font-bold text-ink">
                    {formatVnd(unitPrice)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}