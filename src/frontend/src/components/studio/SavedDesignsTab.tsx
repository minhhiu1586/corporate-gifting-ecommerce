"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Crown,
  Heart,
  ImageIcon,
  Loader2,
  RefreshCw,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  ApiClientError,
  getFriendlyErrorMessage,
  resolveMediaUrl,
} from "@/lib/api-client";
import { formatVnd } from "@/lib/catalog-utils";
import { cn } from "@/lib/utils";
import { getMyDesigns } from "@/services/design-service";
import {
  addFavoriteDesign,
  removeFavoriteDesign,
} from "@/services/premium-service";
import type { CardTemplateResponse, DesignSummaryResponse } from "@/types/design";
import type { PremiumStatus } from "@/types/premium";

export interface SavedDesignsTabProps {
  templates: CardTemplateResponse[];
  onUseTemplate: (template: CardTemplateResponse) => void;
  isAuthenticated: boolean;
  refreshKey: number;
  premiumStatus: PremiumStatus | null;
  onPremiumStatusUpdated: (next: PremiumStatus) => void;
  onRequestPremiumUpgrade: () => void;
}

const ISO_DATETIME_REGEX =
  /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2}))?/;

function formatUpdatedAtPure(iso: string | null): string {
  if (!iso) {
    return "Chưa rõ thời gian";
  }
  const match = iso.trim().match(ISO_DATETIME_REGEX);
  if (!match) {
    return "Chưa rõ thời gian";
  }
  const [, year, month, day, hour, minute] = match;
  if (hour && minute) {
    return `${day}/${month}/${year} ${hour}:${minute}`;
  }
  return `${day}/${month}/${year}`;
}

export function SavedDesignsTab({
  templates,
  onUseTemplate,
  isAuthenticated,
  refreshKey,
  premiumStatus,
  onPremiumStatusUpdated,
  onRequestPremiumUpgrade,
}: SavedDesignsTabProps) {
  const [designs, setDesigns] = useState<DesignSummaryResponse[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [pendingFavId, setPendingFavId] = useState<number | null>(null);
  const [favError, setFavError] = useState<{
    message: string;
    showUpgradeCta: boolean;
  } | null>(null);
  const [brokenImages, setBrokenImages] = useState<Record<number, boolean>>({});

  const favoriteSet = useMemo(
    () => new Set<number>(premiumStatus?.maThietKeYeuThich ?? []),
    [premiumStatus?.maThietKeYeuThich]
  );

  const favoriteCount = favoriteSet.size;
  const favoriteLimit = premiumStatus?.gioiHanYeuThich ?? 5;
  const isPremiumActive = premiumStatus?.conHieuLuc === true;

  const fetchMyDesigns = useCallback(async () => {
    if (!isAuthenticated) {
      setDesigns([]);
      setLoadError(null);
      return;
    }

    setIsLoading(true);
    setLoadError(null);
    try {
      const list = await getMyDesigns();
      setDesigns(Array.isArray(list) ? list : []);
    } catch (error: unknown) {
      setLoadError(getFriendlyErrorMessage(error));
    } finally {
      setIsLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    const timer = window.setTimeout(() => void fetchMyDesigns(), 0);
    return () => window.clearTimeout(timer);
  }, [fetchMyDesigns, refreshKey]);

  const handleToggleFavorite = useCallback(
    async (designId: number) => {
      if (pendingFavId !== null) {
        return;
      }

      setFavError(null);
      setPendingFavId(designId);

      const currentlyFavorite = favoriteSet.has(designId);

      try {
        const updatedStatus = currentlyFavorite
          ? await removeFavoriteDesign(designId)
          : await addFavoriteDesign(designId);
        onPremiumStatusUpdated(updatedStatus);
      } catch (error: unknown) {
        if (error instanceof ApiClientError && error.status === 409) {
          setFavError({
            message:
              error.message ||
              `Danh sách yêu thích đã đạt giới hạn tối đa (${favoriteLimit} thiết kế).`,
            showUpgradeCta: !isPremiumActive,
          });
        } else {
          setFavError({
            message: getFriendlyErrorMessage(error),
            showUpgradeCta: false,
          });
        }
      } finally {
        setPendingFavId(null);
      }
    },
    [
      favoriteLimit,
      favoriteSet,
      isPremiumActive,
      onPremiumStatusUpdated,
      pendingFavId,
    ]
  );

  if (!isAuthenticated) {
    return (
      <div className="rounded-lg border border-dashed border-border bg-muted/20 p-4 text-center">
        <p className="text-sm font-medium text-foreground">
          Quản lý thiết kế đã lưu
        </p>
        <p className="mt-1 text-xs text-muted-foreground">
          Đăng nhập để xem lại các mẫu thiệp đã thiết kế và đánh dấu thiết kế
          yêu thích của bạn.
        </p>
        <div className="mt-3">
          <Link href="/login?next=/studio" className={buttonVariants({ size: "sm" })}>
            Đăng nhập ngay
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2 rounded-lg border border-border bg-muted/30 px-2.5 py-2 text-xs">
        <div className="flex items-center gap-1.5 font-medium text-foreground">
          <Heart className="h-3.5 w-3.5 fill-rose-500 text-rose-500" />
          <span>
            Yêu thích: {favoriteCount}/{favoriteLimit}
          </span>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-7 px-2 text-xs"
          disabled={isLoading}
          onClick={() => void fetchMyDesigns()}
        >
          <RefreshCw
            className={cn("mr-1 h-3.5 w-3.5", isLoading && "animate-spin")}
          />
          Làm mới
        </Button>
      </div>

      {favError && (
        <div
          role="alert"
          className="space-y-2 rounded-lg border border-destructive/40 bg-destructive/10 p-2.5 text-xs text-destructive"
        >
          <p>{favError.message}</p>
          {favError.showUpgradeCta && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="h-7 border-amber-500/60 bg-background text-xs text-amber-700 hover:bg-amber-500/10 dark:text-amber-300"
              onClick={onRequestPremiumUpgrade}
            >
              <Crown className="mr-1 h-3.5 w-3.5" />
              Nâng cấp Premium để tăng giới hạn
            </Button>
          )}
        </div>
      )}

      {loadError && (
        <div
          role="alert"
          className="space-y-2 rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-xs text-destructive"
        >
          <p>{loadError}</p>
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="h-7 text-xs"
            onClick={() => void fetchMyDesigns()}
          >
            Thử tải lại
          </Button>
        </div>
      )}

      {isLoading && designs.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-2 py-8 text-xs text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin text-primary" />
          <span>Đang tải danh sách thiết kế...</span>
        </div>
      ) : designs.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border p-4 text-center text-xs text-muted-foreground">
          Bạn chưa lưu thiệp nào.
        </div>
      ) : (
        <div className="max-h-[480px] space-y-2.5 overflow-y-auto pr-1">
          <p className="text-xs text-muted-foreground">Mẫu gốc chỉ có bố cục, không kèm lời chúc đã lưu.</p>
          {designs.map((design) => {
            const template = templates.find(item => item.maMauThiep === design.maMauThiep);
            const previewUrl = resolveMediaUrl(design.anhXemTruocUrl);
            const isBroken = brokenImages[design.maThietKe] === true;
            const isFavorite = favoriteSet.has(design.maThietKe);
            const isToggling = pendingFavId === design.maThietKe;
            const displayName =
              design.tenThietKe && design.tenThietKe.trim().length > 0
                ? design.tenThietKe.trim()
                : `Thiết kế #${design.maThietKe}`;

            return (
              <div
                key={design.maThietKe}
                className="rounded-lg border border-border bg-card p-2.5 transition-colors hover:border-primary/40"
              >
                <div className="relative aspect-[16/10] w-full overflow-hidden rounded-md bg-muted">
                  {previewUrl && !isBroken ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={previewUrl}
                      alt={displayName}
                      className="h-full w-full object-cover"
                      onError={() =>
                        setBrokenImages((prev) => ({
                          ...prev,
                          [design.maThietKe]: true,
                        }))
                      }
                    />
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center gap-1 text-xs text-muted-foreground">
                      <ImageIcon className="h-5 w-5 opacity-60" />
                      <span>Thiết kế #{design.maThietKe}</span>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => void handleToggleFavorite(design.maThietKe)}
                    disabled={pendingFavId !== null}
                    aria-label={
                      isFavorite
                        ? `Bỏ yêu thích ${displayName}`
                        : `Thêm ${displayName} vào yêu thích`
                    }
                    title={isFavorite ? "Bỏ yêu thích" : "Thêm vào yêu thích"}
                    className={cn(
                      "absolute top-1.5 right-1.5 flex h-7 w-7 items-center justify-center rounded-full border bg-background/90 shadow-xs transition-colors",
                      isFavorite
                        ? "border-rose-500/40 text-rose-500"
                        : "border-border text-muted-foreground hover:text-rose-500"
                    )}
                  >
                    {isToggling ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Heart
                        className={cn(
                          "h-3.5 w-3.5",
                          isFavorite && "fill-rose-500"
                        )}
                      />
                    )}
                  </button>

                  {design.dungGoiPremium && (
                    <Badge className="absolute top-1.5 left-1.5 gap-1 bg-amber-500 text-[10px] text-white hover:bg-amber-600">
                      <Crown className="h-3 w-3" />
                      Premium
                    </Badge>
                  )}
                </div>

                <div className="mt-2 space-y-1">
                  <p className="line-clamp-1 text-sm font-medium text-foreground">
                    {displayName}
                  </p>
                  <p className="line-clamp-1 text-xs text-muted-foreground">
                    {design.tenHopQua}
                  </p>
                  {template && (
                    <button type="button" onClick={() => onUseTemplate(template)}
                      className="min-h-11 w-full rounded-lg border border-border text-sm font-semibold text-primary hover:bg-muted">
                      Dùng mẫu gốc
                    </button>
                  )}
                  <div className="flex items-center justify-between gap-2 pt-0.5 text-[11px]">
                    <span className="text-muted-foreground">
                      {formatUpdatedAtPure(design.ngayCapNhat)}
                    </span>
                    {design.dungGoiPremium ? (
                      <span className="font-semibold text-amber-600">
                        +{formatVnd(design.phuPhiPremium)}
                      </span>
                    ) : (
                      <span className="font-medium text-emerald-600">
                        Miễn phí
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}