"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Search, Handshake, BriefcaseBusiness, Users, Crown, HouseHeart, Coffee, Heart, GraduationCap, Gift } from "lucide-react";
import { apiRequest } from "@/lib/api-client";
import { formatOccasionLabel, formatVnd } from "@/lib/catalog-utils";
import { catalogService } from "@/services/catalog-service";
import { ProductCard } from "@/components/catalog/ProductCard";
import type { ProductSummaryResponse } from "@/types/catalog";

const recipients = [
  ["", "Tất cả", Gift, "#ffe5dd", "#b4293c"],
  ["DOI_TAC", "Đối tác", Handshake, "#deefec", "#196763"],
  ["KHACH_HANG", "Khách hàng", BriefcaseBusiness, "#ffeacb", "#9a5517"],
  ["NHAN_VIEN", "Nhân viên", Users, "#e1eafa", "#385397"],
  ["CAP_TREN", "Cấp trên", Crown, "#feefbd", "#905113"],
  ["GIA_DINH", "Gia đình", HouseHeart, "#f4e2f4", "#893b82"],
  ["BAN_BE", "Bạn bè", Coffee, "#e2efda", "#406840"],
  ["NGUOI_YEU", "Người yêu", Heart, "#ffdfec", "#b02357"],
  ["THAY_CO", "Thầy cô", GraduationCap, "#ebe6fc", "#6047a1"],
] as const;

type Suggestion = Pick<ProductSummaryResponse, "duongDanSlug"> & {
  tongDuKien: number;
  soLuong: number;
};

type Match = Suggestion & { product: ProductSummaryResponse };

export function GiftFinder() {
  const [occasions,setOccasions] = useState<string[]>([]);
  useEffect(()=>{
    void catalogService.getCategories().then(items=>setOccasions([...new Set(items.flatMap(c=>c.dipLe?[c.dipLe]:[]))])).catch(()=>undefined);
  },[]);
  const [matches, setMatches] = useState<Match[]>([]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function find(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const query = new URLSearchParams();
    new FormData(event.currentTarget).forEach((value, key) => {
      if (value) query.set(key, String(value));
    });
    setBusy(true);
    setMatches([]);
    setMessage("");
    try {
      const { data } = await apiRequest<Suggestion[]>("/products/recommendations?" + query);
      const results = await Promise.allSettled(data.map(async gift => {
        const { hopQua } = await catalogService.getProductBySlug(gift.duongDanSlug);
        return { ...gift, product: hopQua };
      }));
      const gifts = results.flatMap(result => result.status === "fulfilled" ? [result.value] : []);
      setMatches(gifts.slice(0, 4));
      if (!gifts.length) setMessage(data.length ? "Chưa có gợi ý đang bán." : "Thử tăng ngân sách hoặc giảm số hộp.");
    } catch {
      setMessage("Chưa tải được gợi ý. Vui lòng thử lại.");
    } finally {
      setBusy(false);
    }
  }

  return <section id="chon-qua" aria-label="Chọn quà nhanh" className="gift-finder">
    <form onSubmit={find} onChange={() => { setMatches([]); setMessage(""); }}>
      <fieldset className="recipient-strip" disabled={busy}>
        <legend className="shop-heading">Bạn muốn tặng ai?</legend>
        <div>{recipients.map(([key, name, Icon, bg, color]) =>
          <label key={key}>
            <input className="sr-only" type="radio" name="doiTuongNhan" value={key} defaultChecked={key === ""}/>
            <span style={{backgroundColor:bg, color}}><Icon size={30} strokeWidth={1.75} /></span>
            {name}
          </label>)}</div>
      </fieldset>
      <div className="finder-fields">
      <label>Số hộp
        <input name="soLuong" type="number" required min="1" defaultValue="1" disabled={busy}/>
      </label>
      <label>Tổng ngân sách
        <select name="nganSach" defaultValue="500000" disabled={busy}>
          {[300000,500000,1000000,2000000,5000000,10000000,20000000,50000000].map(price =>
            <option key={price} value={price}>{formatVnd(price)}</option>)}
        </select>
      </label>
      {occasions.length > 0 && (
        <label className="col-span-full">Dịp tặng
          <select name="dipLe" disabled={busy}>
            <option value="">Tất cả dịp lễ</option>
            {occasions.map(item=><option key={item} value={item}>{formatOccasionLabel(item)}</option>)}
          </select>
        </label>
      )}
      <button disabled={busy}><Search size={18}/>{busy ? "Đang tìm" : "Tìm quà"}</button>
      </div>
    </form>
    <div role="status">{message || (matches.length ? "Giá dự kiến chưa gồm phí giao hàng." : "")}</div>
    {matches.length > 0 && <div className="shop-grid p-5">
      {matches.map(gift => <div key={gift.duongDanSlug}>
        <ProductCard product={gift.product}/>
        <p className="mt-3 rounded-lg bg-page p-3 text-sm font-semibold">{gift.soLuong} hộp · {formatVnd(gift.tongDuKien)}</p>
      </div>)}
    </div>}
  </section>;
}
