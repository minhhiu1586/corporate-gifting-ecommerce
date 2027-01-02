import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useResource } from "@/lib/use-resource";
import { apiRequest, getFriendlyErrorMessage } from "@/lib/api-client";
import { formatVnd } from "@/lib/catalog-utils";
import { RequestState } from "@/components/store/RequestState";
import { ReviewText, type ManagedReview } from "@/components/store/Reviews";
import type { OrderDetailResponse } from "@/types/order";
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
  const [selectedOrder,setSelectedOrder] = useState<Order | null>(null);
  const [orderDetail,setOrderDetail] = useState<OrderDetailResponse | null>(null);
  const [detailLoading,setDetailLoading] = useState(false);
  const [detailError,setDetailError] = useState<string | null>(null);
  const state = useResource<{items:Order[]}>("/admin/orders?page="+page+"&limit=6&"+filter);
  const {busy,notice,save} = useSave();

  const openOrderDetail = async (order: Order) => {
    setSelectedOrder(order);
    setOrderDetail(null);
    setDetailError(null);
    setDetailLoading(true);
    try {
      const res = await apiRequest<OrderDetailResponse>(
        "/admin/orders/" + encodeURIComponent(order.soDonHang)
      );
      setOrderDetail(res.data);
    } catch (error: unknown) {
      setDetailError(getFriendlyErrorMessage(error));
    } finally {
      setDetailLoading(false);
    }
  };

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

  const activeStatus = new URLSearchParams(filter).get("status") ?? "";

  const applyQuickStatus = (nextStatus: string) => {
    const params = new URLSearchParams(filter);
    if (nextStatus) params.set("status", nextStatus);
    else params.delete("status");
    setPage(1);
    setFilter(params.toString());
  };

  return <>
    <form className="admin-toolbar-card" onReset={()=>{setReset(true);setSearchDraft("");setOrderHints([]);setFilter("");setPage(1);}} onSubmit={e=>{
      e.preventDefault();
      setShowOrderHints(false);
      const params = new URLSearchParams();
      new FormData(e.currentTarget).forEach((v,k)=>{if(v) params.set(k,String(v).trim());});
      setPage(1);
      setFilter(params.toString());
    }}>
      <div className="admin-filter-row orders-grid">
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
              placeholder="Mã đơn hoặc tên khách..."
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
        <label>Trạng thái<select name="status" value={activeStatus} onChange={(e)=>applyQuickStatus(e.target.value)}><option value="">Tất cả</option>
          {Object.entries(labels).map(([value,label])=><option key={value} value={value}>{label}</option>)}
        </select></label>
        <label>Từ ngày<input type="date" name="from"/></label>
        <label>Đến ngày<input type="date" name="to"/></label>
        <div className="admin-filter-btns">
          <button type="submit">Lọc</button>
          <button type="reset" className="minor">Đặt lại</button>
        </div>
      </div>
      <div className="admin-status-pills" role="group" aria-label="Lọc nhanh theo trạng thái">
        <button type="button" aria-pressed={activeStatus === ""} onClick={() => applyQuickStatus("")}>Tất cả</button>
        {Object.entries(labels).map(([value, label]) => (
          <button
            key={value}
            type="button"
            aria-pressed={activeStatus === value}
            onClick={() => applyQuickStatus(value)}
          >
            {label}
          </button>
        ))}
      </div>
    </form>
    <p role="status">{notice}</p>
    <RequestState {...state}/>
    {state.data?.items.length===0 && <p>Chưa có đơn hàng phù hợp.</p>}
    {!!state.data?.items.length && <section className="order-list">
    <div className="order-caption">
      <span>{state.total ?? state.data.items.length} đơn hàng</span>
      <small>Trang {page}{state.pages ? ` / ${state.pages}` : ""}</small>
    </div>
    <div className="order-line order-heading" aria-hidden="true"><span>Mã đơn / Ngày đặt</span><span>Khách hàng</span><span>Tổng tiền</span><span>Trạng thái</span><span>Thao tác</span></div>
    {state.data.items.map(order=>{
      const status = order.trangThai.toLowerCase();
      const next = transitions[status];
      return <article key={order.soDonHang} className="order-line">
        <div>
          <h3>
            <button
              type="button"
              onClick={() => void openOrderDetail(order)}
              className="admin-code-link"
            >
              {order.soDonHang}
            </button>
          </h3>
          <small>{new Date(order.ngayTao).toLocaleDateString("vi-VN")}</small>
        </div>
        <div><strong className="font-semibold text-ink">{order.khachHang}</strong><small>{order.emailKhachHang}</small></div>
        <b className="text-ink">{formatVnd(order.tongThanhToan)}</b>
        <div>
          <span className={"order-status "+status}>{labels[status] ?? status}</span>
          {status === "cancelled" && (order.lyDoHuy || order.huyTuDong) ? (
            <small className="mt-1 block text-xs text-muted-foreground">
              {order.lyDoHuy ? `Lý do: ${order.lyDoHuy}` : "Tự động hủy do quá hạn 15 phút"}
            </small>
          ) : null}
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => void openOrderDetail(order)}
          >
            Chi tiết
          </button>
          {next ? <button className="btn-primary-sm" aria-label={"Chuyển "+order.soDonHang+" sang "+labels[next]} disabled={busy} onClick={()=>{
            if (confirm("Chuyển đơn "+order.soDonHang+" sang "+labels[next].toLowerCase()+"?")) void save(async()=>{
              await apiRequest("/admin/orders/"+encodeURIComponent(order.soDonHang)+"/status",{method:"PATCH",body:{trangThai:next}});
              if (page>1 && state.data?.items.length===1 && filter.includes("status=")) setPage(page-1);
              state.reload();
              return "Đã cập nhật đơn "+order.soDonHang;
            });
          }}>{{preparing:"Chuẩn bị",shipping:"Giao hàng",delivered:"Xác nhận giao"}[next]}</button> : null}
        </div>
      </article>;
    })}
    </section>}
    <Pager page={page} setPage={setPage} pages={state.pages}/>
    {selectedOrder ? (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
        role="dialog"
        aria-modal="true"
        aria-label={"Chi tiết đơn hàng " + selectedOrder.soDonHang}
        onClick={() => setSelectedOrder(null)}
      >
        <div
          className="max-h-[88vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-border bg-white p-5 shadow-2xl"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-3">
            <div>
              <h3 className="font-mono text-lg font-bold text-ink">
                {selectedOrder.soDonHang}
              </h3>
              <p className="text-xs text-muted-foreground">
                {selectedOrder.khachHang} · {selectedOrder.emailKhachHang} ·{" "}
                {new Date(selectedOrder.ngayTao).toLocaleString("vi-VN")}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className={"order-status " + selectedOrder.trangThai.toLowerCase()}>
                {labels[selectedOrder.trangThai.toLowerCase()] ?? selectedOrder.trangThai}
              </span>
              <button
                type="button"
                className="minor"
                onClick={() => setSelectedOrder(null)}
              >
                Đóng
              </button>
            </div>
          </div>

          {detailLoading ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              Đang tải chi tiết đơn hàng...
            </p>
          ) : detailError ? (
            <p role="alert" className="py-6 text-sm text-red-700">
              {detailError}
            </p>
          ) : orderDetail ? (
            <div className="mt-4 space-y-5 text-sm">
              {orderDetail.lyDoHuy ? (
                <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800">
                  <strong>Lý do hủy:</strong> {orderDetail.lyDoHuy}
                </div>
              ) : null}

              <div>
                <h4 className="mb-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Danh sách hộp quà ({orderDetail.items.length})
                </h4>
                <div className="divide-y divide-border rounded-xl border border-border">
                  {orderDetail.items.map((item) => (
                    <div
                      key={item.maDongDon}
                      className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-ink">
                          {item.tenHopQuaLucDat} × {item.soLuong}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Đơn giá: {formatVnd(item.donGia)}
                          {item.phanTramGiam > 0 ? ` · Giảm ${item.phanTramGiam}%` : ""}
                          {item.phuPhiPremium > 0 ? ` · Premium +${formatVnd(item.phuPhiPremium)}` : ""}
                          {item.maThietKe ? ` · Có thiệp #${item.maThietKe}` : ""}
                        </p>
                      </div>
                      <span className="font-mono font-bold text-ink">
                        {formatVnd(item.thanhTien)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h4 className="mb-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Địa chỉ giao hàng ({orderDetail.shipments.length})
                </h4>
                <div className="space-y-2">
                  {orderDetail.shipments.map((s, idx) => (
                    <div
                      key={s.maDiemGiao}
                      className="rounded-xl border border-border bg-[#faf6f3]/60 px-3.5 py-2.5 text-xs"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-semibold text-ink">
                          #{idx + 1} · {s.tenNguoiNhan} ({s.sdtNguoiNhan})
                        </span>
                        <span className="font-mono font-semibold text-primary">
                          {s.soHopGiao} hộp · Phí ship {formatVnd(s.phiVanChuyen)}
                        </span>
                      </div>
                      <p className="mt-1 text-muted-foreground">
                        {[s.diaChiChiTiet, s.phuongXa, s.quanHuyen, s.tinhThanh]
                          .filter(Boolean)
                          .join(", ")}
                        {s.khoangCachKm ? ` (${s.khoangCachKm} km)` : ""}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid gap-3 rounded-xl border border-border bg-[#faf6f3]/50 p-3.5 text-xs sm:grid-cols-2">
                <div className="space-y-1">
                  <p>
                    <span className="text-muted-foreground">Tạm tính:</span>{" "}
                    <strong className="font-mono">{formatVnd(orderDetail.tamTinh)}</strong>
                  </p>
                  {orderDetail.giamTheoSoLuong > 0 ? (
                    <p>
                      <span className="text-muted-foreground">Chiết khấu SL:</span>{" "}
                      <strong className="font-mono text-emerald-700">
                        -{formatVnd(orderDetail.giamTheoSoLuong)}
                      </strong>
                    </p>
                  ) : null}
                  {orderDetail.giamVoucher > 0 ? (
                    <p>
                      <span className="text-muted-foreground">Mã giảm giá:</span>{" "}
                      <strong className="font-mono text-emerald-700">
                        -{formatVnd(orderDetail.giamVoucher)}
                      </strong>
                    </p>
                  ) : null}
                </div>
                <div className="space-y-1">
                  <p>
                    <span className="text-muted-foreground">Phí giao hàng:</span>{" "}
                    <strong className="font-mono">{formatVnd(orderDetail.tongPhiShip)}</strong>
                  </p>
                  <p className="text-sm">
                    <span className="text-muted-foreground">Tổng thanh toán:</span>{" "}
                    <strong className="font-mono text-primary">
                      {formatVnd(orderDetail.tongThanhToan)}
                    </strong>
                  </p>
                  {orderDetail.xuatHoaDonVat ? (
                    <p className="text-muted-foreground">
                      VAT: {orderDetail.tenCongTyVat} (MST: {orderDetail.maSoThueVat})
                    </p>
                  ) : null}
                </div>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    ) : null}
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
