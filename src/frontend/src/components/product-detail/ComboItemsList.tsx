import { CheckCircle2, Package } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { parseComboItems } from "@/lib/catalog-utils";

interface ComboItemsListProps {
  thanhPhanCombo: unknown;
}

export function ComboItemsList({ thanhPhanCombo }: ComboItemsListProps) {
  const items = parseComboItems(thanhPhanCombo);

  if (items.length === 0) {
    return null;
  }

  return (
    <Card className="border-border bg-surface shadow-xs">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base font-bold text-ink">
          <Package className="h-4 w-4 text-primary" aria-hidden="true" />
          <span>Thành phần trong hộp quà ({items.length} món)</span>
        </CardTitle>
      </CardHeader>

      <CardContent>
        <ol className="space-y-2.5">
          {items.map((item, index) => (
            <li
              key={`${item.name}-${index}`}
              className="flex items-start justify-between gap-3 rounded-xl border border-border bg-page/60 px-3.5 py-2.5 text-sm"
            >
              <span className="flex items-start gap-2.5 font-medium text-ink">
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 shrink-0 text-primary"
                  aria-hidden="true"
                />
                <span>{item.name}</span>
              </span>
              {item.detail ? (
                <span className="shrink-0 text-xs font-medium text-muted-foreground">
                  {item.detail}
                </span>
              ) : null}
            </li>
          ))}
        </ol>
      </CardContent>
    </Card>
  );
}