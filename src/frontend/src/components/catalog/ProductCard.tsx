import Link from "next/link";
import { Flame } from "lucide-react";
import { ProductImage } from "@/components/catalog/ProductImage";
import { formatOccasionLabel, formatVnd } from "@/lib/catalog-utils";
import type { ProductSummaryResponse } from "@/types/catalog";

export function ProductCard({
  product,
  priority = false,
}: {
  product: ProductSummaryResponse;
  priority?: boolean;
}) {
  const list = product.giaNiemYet;
  const sale = typeof list === "number" && list > product.giaCoBan;
  const saving = sale ? Math.floor(((list - product.giaCoBan) * 100) / list) : 0;
  const savedAmount = sale ? list - product.giaCoBan : 0;
  const description = product.moTaNgan
    ?.replace(/^Combo [^:]+:\s*/i, "")
    .split(". Hộp kèm")[0];
  const occasion = product.dipLe ? formatOccasionLabel(product.dipLe) : null;
  const lowStock = product.tonKho > 0 && product.tonKho <= 15;

  return (
    <Link
      className={sale ? "shop-item shop-item-sale group" : "shop-item group"}
      href={"/products/" + encodeURIComponent(product.duongDanSlug)}
    >
      <div className="relative overflow-hidden">
        <ProductImage
          productId={product.maHopQua}
          src={product.anhDaiDienUrl}
          alt={product.tenHopQua}
          priority={priority}
        />
        {product.tonKho <= 0 ? (
          <span className="price-flag">Hết hàng</span>
        ) : (
          saving > 0 && (
            <span className="hot-sale-badge">
              <Flame className="hot-sale-flame" size={13} aria-hidden="true" />
              <span>{saving >= 10 ? `HOT -${saving}%` : `-${saving}%`}</span>
            </span>
          )
        )}
        {product.choPhepCaNhanHoa && product.tonKho > 0 && (
          <span className="card-tag">Kèm thiệp riêng</span>
        )}
      </div>
      <div className="item-copy">
        <div className="flex items-center justify-between gap-2">
          {occasion ? <span className="item-occasion">{occasion}</span> : <span />}
          {lowStock && (
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-orange-700">
              <span className="h-1.5 w-1.5 rounded-full bg-orange-500" />
              Sắp hết
            </span>
          )}
        </div>
        <h3>{product.tenHopQua}</h3>
        {description && <p className="line-clamp-2">{description}</p>}
        <div className="item-price">
          <div className="flex flex-col gap-0.5">
            <div className="flex flex-wrap items-baseline gap-2">
              <strong>{formatVnd(product.giaCoBan)}</strong>
              {sale && <del>{formatVnd(list)}</del>}
            </div>
            {savedAmount > 0 && (
              <span className="text-[11px] font-semibold text-orange-700">
                Tiết kiệm {formatVnd(savedAmount)}
              </span>
            )}
          </div>
          <span className="item-action">Xem hộp quà</span>
        </div>
      </div>
    </Link>
  );
}
