"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { ZoomIn, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { resolveMediaUrl } from "@/lib/api-client";

interface ProductImageProps {
  src: string | null | undefined;
  alt: string;
  aspectRatio?: "4/3" | "1/1";
  sizes?: string;
  priority?: boolean;
  occasionLabel?: string;
  className?: string;
  productId?: number;
  zoomable?: boolean;
}

function productPhoto(src?: string | null) {
  const value = src?.trim();
  if (!value || value.startsWith("/assets/auth/")) return null;
  if (value.startsWith("/api/v1/uploads/files/")) return resolveMediaUrl(value);
  if (/^(https?:\/\/|\/assets\/)/.test(value)) return value;
  return null;
}

export function ProductImage({
  src, alt, productId, className,
  aspectRatio = "4/3",
  sizes = "(max-width: 1023px) 48vw, (max-width: 1280px) 25vw, 300px",
  priority = false,
  zoomable = false,
}: ProductImageProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const url = productPhoto(src);
  const photo = url && failedSrc !== url ? url : null;
  const code = productId ?? Array.from(alt).reduce((sum, char) => sum + char.charCodeAt(0), 0);
  const base = "/assets/shop/box-" + (code % 12);
  const imageClass = "object-cover transition-transform duration-300 group-hover:scale-[1.03]";

  return (
    <div className={cn("relative w-full overflow-hidden bg-page",
      aspectRatio === "1/1" ? "aspect-square" : "aspect-[4/3]", className)}>
      {photo ? (
        <Image src={photo} alt={alt} fill sizes={sizes} priority={priority}
          unoptimized={photo.startsWith("http://") || photo.startsWith("/api/")}
          onError={() => setFailedSrc(photo)} className={imageClass}/>
      ) : (
        <picture className="absolute inset-0 block">
          <source type="image/webp" sizes={sizes}
            srcSet={base+"-640.webp 640w, "+base+"-1080.webp 1080w, "+base+".webp 1920w"}/>
          <Image src={base+"-640.webp"} alt={alt} fill unoptimized
            loading={priority ? "eager" : "lazy"} fetchPriority={priority ? "high" : "auto"} className={imageClass}/>
        </picture>
      )}
      {zoomable && <>
        <button type="button" className="product-zoom" aria-label={"Phóng to ảnh " + alt}
          onClick={() => { setExpanded(true); dialog.current?.showModal(); }}>
          <ZoomIn size={21} aria-hidden="true"/>
        </button>
        <dialog ref={dialog} className="product-lightbox" aria-label={alt} onClose={() => setExpanded(false)}
          onClick={event=>{ if (event.target === event.currentTarget) dialog.current?.close(); }}>
          {expanded && <Image src={photo ?? base+".webp"} alt={alt} width={1920} height={1440}
            loading="eager" unoptimized onError={()=>setFailedSrc(photo)}/>}
          <button type="button" className="product-zoom" aria-label="Đóng ảnh" onClick={()=>dialog.current?.close()}>
            <X size={22} aria-hidden="true"/>
          </button>
        </dialog>
      </>}
    </div>
  );
}
