"use client";

import { useEffect, useRef, useState } from "react";
import { CalendarClock, Check, Copy, TicketPercent } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { formatVnd } from "@/lib/catalog-utils";
import { formatIsoDateDdMmYyyy } from "@/lib/date-utils";
import type { CampaignVoucherSummary } from "@/types/campaign";

interface CampaignVoucherGridProps {
  vouchers: ReadonlyArray<CampaignVoucherSummary>;
}

function formatVoucherDiscount(loaiGiam: string, giaTriGiam: number): string {
  const normalizedType = loaiGiam.trim().toUpperCase();
  if (
    normalizedType.includes("PERCENT") ||
    normalizedType.includes("PHAN_TRAM")
  ) {
    return `Giảm ${giaTriGiam}%`;
  }
  return `Giảm ${formatVnd(giaTriGiam)}`;
}

async function copyTextWithFallback(text: string): Promise<boolean> {
  if (
    typeof navigator !== "undefined" &&
    navigator.clipboard &&
    typeof navigator.clipboard.writeText === "function"
  ) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Chuyển sang cơ chế fallback bên dưới nếu trình duyệt chặn clipboard API
    }
  }

  try {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    textarea.style.pointerEvents = "none";
    document.body.appendChild(textarea);
    textarea.select();
    const copied = document.execCommand("copy");
    document.body.removeChild(textarea);
    return copied;
  } catch {
    return false;
  }
}

export function CampaignVoucherGrid({ vouchers }: CampaignVoucherGridProps) {
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  if (vouchers.length === 0) {
    return null;
  }

  const handleCopyCode = async (maCode: string) => {
    const success = await copyTextWithFallback(maCode);
    if (!success) {
      return;
    }

    setCopiedCode(maCode);
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }
    timerRef.current = window.setTimeout(() => {
      setCopiedCode((current) => (current === maCode ? null : current));
    }, 2000);
  };

  return (
    <section aria-label="Mã giảm giá chiến dịch" className="space-y-4">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold tracking-wider text-primary uppercase">
            Ưu đãi độc quyền
          </p>
          <h2 className="mt-0.5 text-2xl font-bold text-ink">
            Mã giảm giá áp dụng trong chiến dịch
          </h2>
        </div>
        <p className="text-sm text-muted-foreground">
          Sao chép mã và nhập tại bước Thanh toán (/checkout)
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {vouchers.map((voucher) => {
          const isCopied = copiedCode === voucher.maCode;
          const expiryLabel = formatIsoDateDdMmYyyy(voucher.ngayHetHan);
          const discountLabel = formatVoucherDiscount(
            voucher.loaiGiam,
            voucher.giaTriGiam
          );

          return (
            <Card
              key={voucher.maVoucher || voucher.maCode}
              className="flex flex-col justify-between border-border bg-surface shadow-xs transition hover:border-primary/50"
            >
              <CardContent className="flex flex-1 flex-col gap-3 p-5">
                <div className="flex items-start justify-between gap-2">
                  <Badge className="bg-primary text-xs font-bold text-white">
                    <TicketPercent
                      className="mr-1 h-3.5 w-3.5"
                      aria-hidden="true"
                    />
                    {discountLabel}
                  </Badge>

                  <span className="rounded-lg border border-dashed border-primary/50 bg-page px-2.5 py-1 font-mono text-xs font-bold tracking-wider text-ink">
                    {voucher.maCode}
                  </span>
                </div>

                {voucher.moTa ? (
                  <p className="text-sm leading-relaxed text-ink">
                    {voucher.moTa}
                  </p>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    Áp dụng cho các hộp quà thuộc chiến dịch này.
                  </p>
                )}

                <ul className="mt-auto space-y-1 border-t border-border pt-3 text-xs text-muted-foreground">
                  {typeof voucher.giamToiDa === "number" &&
                  voucher.giamToiDa > 0 ? (
                    <li>
                      Giảm tối đa:{" "}
                      <strong className="font-semibold text-ink">
                        {formatVnd(voucher.giamToiDa)}
                      </strong>
                    </li>
                  ) : null}

                  {typeof voucher.donToiThieu === "number" &&
                  voucher.donToiThieu > 0 ? (
                    <li>
                      Đơn tối thiểu:{" "}
                      <strong className="font-semibold text-ink">
                        {formatVnd(voucher.donToiThieu)}
                      </strong>
                    </li>
                  ) : null}

                  {expiryLabel ? (
                    <li className="flex items-center gap-1.5">
                      <CalendarClock
                        className="h-3.5 w-3.5 shrink-0 text-primary"
                        aria-hidden="true"
                      />
                      <span>Hạn dùng: {expiryLabel}</span>
                    </li>
                  ) : null}
                </ul>

                <Button
                  type="button"
                  size="sm"
                  variant={isCopied ? "secondary" : "default"}
                  onClick={() => void handleCopyCode(voucher.maCode)}
                  className={
                    isCopied
                      ? "mt-2 w-full border border-emerald-300 bg-emerald-50 font-semibold text-emerald-900 hover:bg-emerald-100"
                      : "mt-2 w-full bg-primary font-semibold text-white hover:opacity-95"
                  }
                >
                  {isCopied ? (
                    <>
                      <Check className="h-4 w-4" aria-hidden="true" />
                      <span>Đã sao chép</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4" aria-hidden="true" />
                      <span>Sao chép mã</span>
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </section>
  );
}