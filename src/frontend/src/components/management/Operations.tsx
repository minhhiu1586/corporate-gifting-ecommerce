import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useResource } from "@/lib/use-resource";
import { apiRequest } from "@/lib/api-client";
import { formatVnd } from "@/lib/catalog-utils";
import { RequestState } from "@/components/store/RequestState";
import { ReviewText, type ManagedReview } from "@/components/store/Reviews";
import { Pager, useSave } from "./Controls";

type Order = {
  soDonHang:string;
  khachHang:string;
  emailKhachHang:string;
  tongThanhToan:number;
  trangThai:string;
  ngayTao:string;
  lyDoHuy?:string | null;
  huyTuDong?:boolean;
};

const labels:Record<string,string> = {
  pending:"Chờ thanh toán", paid:"Đã thanh toán", preparing:"Đang chuẩn bị quà",
  shipping:"Đang giao hàng", delivered:"Đã giao", cancelled:"Đã hủy"
};
const transitions:Record<string,string> = {paid:"preparing",preparing:"shipping",shipping:"delivered"};

export function OrderQueue() {
  const [page,setPage] = useState(1);
  const query = useSearchParams();
  const initial = new URLSearchParams();
  if (query.get("status")==="shipping") initial.set("status","shipping");
  if (query.get("q")) initial.set("q",query.get("q")!);
  const [filter,setFilter] = useState(initial.toString());
  const [reset,setReset] = useState(false);
  const [searchDraft,setSearchDraft] = useState(initial.get("q") ?? "");
  const [orderHints,setOrderHints] = useState<Order[]>([]);
  const [showOrderHints,setShowOrderHints] = useState(false);
  const state = useResource<{items:Order[]}>("/admin/orders?page="+page+"&limit=6&"+filter);
  const {busy,notice,save} = useSave();

  useEffect(() => {
    const trimmed = searchDraft.trim();
    if (!showOrderHints || trimmed.length < 2) {
      return;
    }
    let active = true;
    const timer = window.setTimeout(async () => {
      try {
        const res = await apiRequest<{items:Order[]}>(
          "/admin/orders?page=1&limit=5&q=" + encodeURIComponent(trimmed)
        );
        if (active) setOrderHints(res.data.items ?? []);
      } catch {
        if (active) setOrderHints([]);
      }
    }, 240);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [searchDraft, showOrderHints]);

  return <>
    <form className="panel order-search" onReset={()=>{setReset(true);setSearchDraft("");setOrderHints([]);setFilter("");setPage(1);}} onSubmit={e=>{
      e.preventDefault();
      setShowOrderHints(false);
      const params = new URLSearchParams();
      new FormData(e.currentTarget).forEach((v,k)=>{if(v) params.set(k,String(v).trim());});
      setPage(1);
      setFilter(params.toString());
    }}>
      <div className="fields">
        <div className="relative">
          <label>
            Tìm đơn hàng
            <input
              type="search"
              name="q"
              value={searchDraft}
              autoComplete="off"
              onFocus={() => setShowOrderHints(true)}
              onBlur={() => window.setTimeout(() => setShowOrderHints(false), 180)}
              onChange={(e) => {
                setOrderHints([]);
                setSearchDraft(e.target.value);
                setShowOrderHints(true);
              }}
              placeholder="Mã đơn hoặc khách hàng"
            />
          </label>
          {showOrderHints && orderHints.length > 0 ? (
            <div className="admin-suggest-menu">
              {orderHints.map((hint) => (
                <button
                  key={hint.soDonHang}
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    setSearchDraft(hint.soDonHang);
                    setShowOrderHints(false);
                    setPage(1);
                    setFilter("q=" + encodeURIComponent(hint.soDonHang));
                  }}
                >
                  <span className="min-w-0 truncate">
                    <strong className="font-mono text-ink">{hint.soDonHang}</strong>
                    <span className="ml-2 text-muted-foreground">{hint.khachHang}</span>
                  </span>
                  <span className="shrink-0 font-mono text-xs font-semibold text-primary">
                    {formatVnd(hint.tongThanhToan)}
                  </span>
                </button>
              ))}
            </div>
          ) : null}
        </div>
        <label>Trạng thái<select name="status" defaultValue={reset?"":initial.get("status")??""}><option value="">Tất cả</option>
          {Object.entries(labels).map(([value,label])=><option key={value} value={value}>{label}</option>)}
        </select></label>
        <label>Từ ngày<input type="date" name="from"/></label>
        <label>Đến ngày<input type="date" name="to"/></label>
      </div>
      <div className="actions"><button>Lọc đơn</button><button type="reset" className="minor">Xóa bộ lọc</button></div>
    </form>
    <p role="status">{notice}</p>
    <RequestState {...state}/>
    {state.data?.items.length===0 && <p>Chưa có đơn hàng phù hợp.</p>}
    {!!state.data?.items.length && <section className="order-list">
    <div className="order-caption">{state.total ?? state.data.items.length} đơn hàng</div>
    <div className="order-line order-heading" aria-hidden="true"><span>Mã đơn / Ngày đặt</span><span>Khách hàng</span><span>Tổng tiền</span><span>Trạng thái</span><span>Thao tác</span></div>
    {state.data.items.map(order=>{
      const status = order.trangThai.toLowerCase();
      const next = transitions[status];
      return <article key={order.soDonHang} className="order-line">
        <div><h3>{order.soDonHang}</h3><small>{new Date(order.ngayTao).toLocaleDateString("vi-VN")}</small></div>
        <div>{order.khachHang}<small>{order.emailKhachHang}</small></div>
        <b>{formatVnd(order.tongThanhToan)}</b>
        <div>
          <span className={"order-status "+status}>{labels[status] ?? status}</span>
          {status === "cancelled" && (order.lyDoHuy || order.huyTuDong) ? (
            <small className="mt-1 block text-xs text-muted-foreground">
              {order.lyDoHuy ? `Lý do: ${order.lyDoHuy}` : "Tự động hủy do quá hạn 15 phút"}
            </small>
          ) : null}
        </div>
        {next ? <button aria-label={"Chuyển "+order.soDonHang+" sang "+labels[next]} disabled={busy} onClick={()=>{
          if (confirm("Chuyển đơn "+order.soDonHang+" sang "+labels[next].toLowerCase()+"?")) void save(async()=>{
            await apiRequest("/admin/orders/"+encodeURIComponent(order.soDonHang)+"/status",{method:"PATCH",body:{trangThai:next}});
            if (page>1 && state.data?.items.length===1 && filter.includes("status=")) setPage(page-1);
            state.reload();
            return "Đã cập nhật đơn "+order.soDonHang;
          });
        }}>{{preparing:"Chuẩn bị",shipping:"Giao hàng",delivered:"Xác nhận giao"}[next]}</button> : <small className="no-action">—</small>}
      </article>;
    })}
    </section>}
    <Pager page={page} setPage={setPage} pages={state.pages}/>
  </>;
}

export function Moderation() {
  const [page,setPage] = useState(1);
  const [filter,setFilter] = useState("");
  const state = useResource<ManagedReview[]>("/admin/reviews?limit=4&page="+page+filter);
  const {busy,notice,save} = useSave();
  return <>
    <label>Hiển thị đánh giá<select value={filter} onChange={e=>{setFilter(e.target.value);setPage(1);}}>
      <option value="">Tất cả</option><option value="&biAn=true">Đã ẩn</option><option value="&biAn=false">Công khai</option>
    </select></label>
    <RequestState {...state}/>
    <p role="status">{notice}</p>
    {state.data?.length===0 && <p>Không có đánh giá phù hợp.</p>}
    <div className="admin-reviews">
    {state.data?.map(({danhGia,biAn,lyDoKiemDuyet})=><form key={danhGia.maDanhGia} className="panel" onSubmit={e=>{
      e.preventDefault();
      const lyDo = new FormData(e.currentTarget).get("lyDo");
      void save(async()=>{
        await apiRequest("/admin/reviews/"+danhGia.maDanhGia+"/visibility",{method:"PATCH",body:{biAn:!biAn,lyDo}});
        if(page>1 && state.data?.length===1 && filter) setPage(page-1);
        state.reload();
        return biAn?"Đã hiện lại đánh giá.":"Đã ẩn đánh giá này.";
      });
    }}>
      <div className="admin-title">
        <h3>Hộp quà #{danhGia.maHopQua}</h3>
        <span className={biAn ? "admin-review-badge hidden-review" : "admin-review-badge"}>
          {biAn ? "Đang ẩn" : "Công khai"}
        </span>
      </div>
      <ReviewText review={danhGia}/>
      {biAn && lyDoKiemDuyet && <p className="text-xs text-muted-foreground">Lý do ẩn: {lyDoKiemDuyet}</p>}
      <label>{biAn?"Lý do hiện lại":"Lý do ẩn"}<input name="lyDo" required pattern=".*\S.*" maxLength={300}/></label>
      <button disabled={busy}>{biAn?"Hiện lại":"Ẩn đánh giá"}</button>
    </form>)}
    </div>
    <Pager page={page} setPage={setPage} pages={state.pages}/>
  </>;
}
