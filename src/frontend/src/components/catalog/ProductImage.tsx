"use client";

import { useState } from "react";
import Image from "next/image";
import { Gift } from "lucide-react";
import { cn } from "@/lib/utils";

interface ProductImageProps {
  src: string | null | undefined;
  alt: string;
  aspectRatio?: "4/3" | "1/1";
  sizes?: string;
  priority?: boolean;
  occasionLabel?: string;
  className?: string;
}

function resolveDisplayImageUrl(raw: string | null | undefined): string | null {
  if (!raw) {
    return null;
  }
  const trimmed = raw.trim();
  if (trimmed.length === 0) {
    return null;
  }
  if (
    trimmed.startsWith("http://") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("/assets/")
  ) {
    return trimmed;
  }
  // URL tương đối không thuộc /assets/ sẽ fallback về placeholder thương hiệu
  return null;
}

export function ProductImage({
  src,
  alt,
  aspectRatio = "4/3",
  sizes = "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw",
  priority = false,
  occasionLabel,
  className,
}: ProductImageProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const resolvedSrc = resolveDisplayImageUrl(src);
  const canRenderImage = resolvedSrc !== null && failedSrc !== resolvedSrc;

  return (
    <div
      className={cn(
        "relative w-full overflow-hidden bg-page",
        aspectRatio === "1/1" ? "aspect-square" : "aspect-[4/3]",
        className
      )}
    >
      {canRenderImage ? (
        <Image
          src={resolvedSrc}
          alt={alt}
          fill
          sizes={sizes}
          priority={priority}
          onError={() => setFailedSrc(resolvedSrc)}
          className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
      ) : (
        <div
          aria-label={alt}
          className="flex h-full w-full flex-col items-center justify-center gap-2.5 p-5 text-center"
          style={{
            background:
              "linear-gradient(135deg, color-mix(in srgb, var(--primary) 12%, var(--bg-page)) 0%, var(--bg-page) 55%, color-mix(in srgb, var(--accent) 18%, var(--bg-page)) 100%)",
          }}
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-border bg-surface text-primary shadow-xs">
            <Gift className="h-6 w-6" aria-hidden="true" />
          </div>
          <div className="space-y-0.5">
            <p className="font-serif text-xs font-bold tracking-wider text-primary uppercase">
              Quà Tặng Việt
            </p>
            <p className="line-clamp-1 text-[11px] text-muted-foreground">
              {occasionLabel ?? "Hộp quà doanh nghiệp B2B"}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}