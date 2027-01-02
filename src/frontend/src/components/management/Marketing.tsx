import { useState } from "react";
import { apiRequest } from "@/lib/api-client";
import { formatVnd } from "@/lib/catalog-utils";
import { useResource } from "@/lib/use-resource";
import { RequestState } from "@/components/store/RequestState";
import { Pager, useSave, values } from "./Controls";
import { CampaignLinkBuilder } from "./CampaignLinkBuilder";
import styles from "./CampaignList.module.css";

function campaignName(name: string) {
  return name.replace(/Tri ân và Onboarding/gi, "Tri ân").replace(/\s*— Mô phỏng$/, "");
}

function campaignDate(date: string) {
  return date.split("-").reverse().join("/");
}

type Campaign = { maChienDich:number; khoaGiaoDien:string; tenChienDich:string; ngayBatDau:string; ngayKetThuc:string; duongDanSlug:string };
const themes = { default:"Ngày thường",tet:"Tết",mid_autumn:"Trung thu",noel:"Giáng sinh",teachers_day:"Ngày nhà giáo",womens_day:"Ngày phụ nữ" };

export function Campaigns() {
  const today = new Intl.DateTimeFormat("sv-SE", {timeZone:"Asia/Ho_Chi_Minh"}).format(new Date());
  const state = useResource<Campaign[]>("/admin/campaigns");
  const active = useResource<Campaign>("/campaigns/active");
  const {busy,save,notice} = useSave();
  const [page,setPage] = useState(1);
  const [creating,setCreating] = useState(false);
  const rows = [...(state.data ?? [])].sort((a,b)=>b.ngayKetThuc.localeCompare(a.ngayKetThuc));
  async function activate(id:number) {
    await apiRequest("/admin/campaigns/"+id+"/activate",{method:"PATCH"});
    sessionStorage.removeItem("qtv_admin_preview");
    window.dispatchEvent(new Event("qtv:campaign"));
    refresh();
    const {data} = await apiRequest<Campaign>("/campaigns/active");
    if (data.maChienDich !== id) throw new Error("Chưa thể xác nhận chiến dịch mới.");
    return "Đã áp dụng cho toàn cửa hàng.";
  }
  function normalTheme() {
    if (!confirm("Áp dụng giao diện ngày thường cho mọi khách và thay chiến dịch hiện tại?")) return;
    void save(async()=>{
      const normal = rows.find(c=>c.khoaGiaoDien==="default" && c.ngayBatDau<=today && c.ngayKetThuc>=today);
      if (normal) return activate(normal.maChienDich);
      const {data} = await apiRequest<Campaign>("/admin/campaigns",{method:"POST",body:{
        tenChienDich:"Ngày thường",duongDanSlug:"ngay-thuong-"+today,dipLe:"default",khoaGiaoDien:"default",
        hieuUngDong:"none",ngayBatDau:today,ngayKetThuc:"2099-12-31"
      }});
      refresh();
      return activate(data.maChienDich);
    });
  }
  function refresh() {
    state.reload();
    active.reload();
  }
  return <>
    <div className="admin-live">
      <span>Đang hiển thị cho khách</span>
      <h2>{campaignName(active.data?.tenChienDich || "Ngày thường")}</h2>
      <div className="actions">
        <button disabled={busy || !state.data || !active.data || active.data.khoaGiaoDien==="default"} onClick={normalTheme}>Dùng giao diện ngày thường</button>
        <button onClick={()=>setCreating(!creating)}>{creating?"Đóng biểu mẫu":"Tạo chiến dịch"}</button>
        <a href="#tao-lien-ket-tiep-thi">Tạo liên kết tiếp thị</a>
      </div>
    </div>
    <RequestState {...active}/>
    {creating && <form className="panel" onSubmit={e=>{
      e.preventDefault();
      const form = e.currentTarget;
      const data = values(form);
      void save(async()=>{
        await apiRequest("/admin/campaigns",{method:"POST",body:data});
        form.reset();
        refresh();
        setCreating(false);setPage(1);
        return "Đã tạo chiến dịch mới.";
      });
    }}>
      <h2>Tạo chiến dịch</h2>
      <div className="fields">
        <label>Tên chiến dịch<input name="tenChienDich" required maxLength={120}/></label>
        <label>Đường dẫn ngắn<input name="duongDanSlug" maxLength={140} placeholder="tu-dong-neu-de-trong"/></label>
        <label>Dịp tặng quà<select name="dipLe">{Object.entries(themes).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
        <label>Giao diện<select name="khoaGiaoDien">{Object.entries(themes).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
        <label>Hiệu ứng<select name="hieuUngDong">
          <option value="none">Không dùng</option><option value="blossom">Hoa rơi</option><option value="snow">Tuyết</option>
          <option value="lantern">Đèn lồng</option><option value="confetti">Pháo giấy</option>
        </select></label>
        <label>Màu chính<input name="mauChuDao" type="color" defaultValue="#b11c40"/></label>
        <label>Ảnh máy tính<input name="bannerDesktopUrl" type="url" maxLength={255}/></label>
        <label>Ảnh điện thoại<input name="bannerMobileUrl" type="url" maxLength={255}/></label>
        <label>Ngày bắt đầu<input type="date" required name="ngayBatDau"/></label>
        <label>Ngày kết thúc<input type="date" required name="ngayKetThuc"/></label>
      </div>
      <button disabled={busy}>Tạo chiến dịch</button>
    </form>}
    <p role="status">{notice}</p>
    <RequestState {...state}/>
    {!!rows.length && <section className={styles.list} aria-label="Danh sách chiến dịch">
    <div className={styles.heading}><span>Chiến dịch</span><span>Thời gian áp dụng</span><span>Trạng thái</span></div>
    {rows.slice((page-1)*5,page*5).map(c=><article key={c.maChienDich} className={styles.row}>
      <h3>{campaignName(c.tenChienDich)}</h3>
      <p>{c.duongDanSlug.startsWith("ngay-thuong-") && c.ngayKetThuc==="2099-12-31" ? "Giao diện mặc định" : campaignDate(c.ngayBatDau)+" đến "+campaignDate(c.ngayKetThuc)}</p>
      <div className={styles.action}>
      {active.data?.maChienDich===c.maChienDich?<b>Đang hiển thị</b>:
        c.ngayKetThuc < today ? <span>Đã kết thúc</span> :
        <button disabled={busy} onClick={()=>{
          if(confirm("Kích hoạt "+campaignName(c.tenChienDich)+" và thay chiến dịch hiện tại?")) void save(async()=>{
            return activate(c.maChienDich);
          });
        }}>Kích hoạt</button>}
      </div>
    </article>)}
    </section>}
    <Pager page={page} pages={Math.ceil(rows.length/5)} setPage={setPage}/>
    <CampaignLinkBuilder campaigns={rows}/>
  </>;
}

type AdminVoucher = {
  maVoucher: number;
  maCode: string;
  moTa: string | null;
  loaiGiam: string;
  giaTriGiam: number;
  giamToiDa: number | null;
  donToiThieu: number;
  soLuotDaDung: number;
  soLuotToiDa: number;
  ngayBatDau: string;
  ngayHetHan: string;
  trangThai: boolean;
  tenChienDich: string | null;
};

function voucherStatusInfo(v: AdminVoucher): { label: string; tone: string } {
  const now = Date.now();
  const start = new Date(v.ngayBatDau).getTime();
  const end = new Date(v.ngayHetHan).getTime();
  if (!v.trangThai) return { label: "Đã tắt", tone: "cancelled" };
  if (v.soLuotDaDung >= v.soLuotToiDa) return { label: "Hết lượt", tone: "cancelled" };
  if (Number.isFinite(end) && now >= end) return { label: "Hết hạn", tone: "cancelled" };
  if (Number.isFinite(start) && now < start) return { label: "Chưa bắt đầu", tone: "pending" };
  return { label: "Đang chạy", tone: "delivered" };
}

export function VoucherForm() {
  const state = useResource<Campaign[]>("/admin/campaigns");
  const vouchers = useResource<AdminVoucher[]>("/admin/vouchers");
  const {busy,notice,save} = useSave();
  const [percent,setPercent] = useState(false);
  const [creating,setCreating] = useState(false);
  const [filterStatus,setFilterStatus] = useState<"all" | "active" | "inactive">("all");
  const [search,setSearch] = useState("");
  const [page,setPage] = useState(1);

  const allRows = vouchers.data ?? [];
  const filteredRows = allRows.filter((v) => {
    const info = voucherStatusInfo(v);
    if (filterStatus === "active" && info.label !== "Đang chạy") return false;
    if (filterStatus === "inactive" && info.label === "Đang chạy") return false;
    if (search.trim()) {
      const needle = search.trim().toLowerCase();
      return (
        v.maCode.toLowerCase().includes(needle) ||
        (v.moTa ?? "").toLowerCase().includes(needle)
      );
    }
    return true;
  });
  const totalPages = Math.max(1, Math.ceil(filteredRows.length / 8));
  const safePage = Math.min(page, totalPages);
  const pageRows = filteredRows.slice((safePage - 1) * 8, safePage * 8);

  return <div className="space-y-4">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <input
          type="search"
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          placeholder="Tìm theo mã hoặc mô tả..."
          className="h-9 rounded-lg border border-border bg-white px-3 text-sm"
        />
        <select
          value={filterStatus}
          onChange={(e) => { setFilterStatus(e.target.value as "all" | "active" | "inactive"); setPage(1); }}
          className="h-9 rounded-lg border border-border bg-white px-3 text-sm"
        >
          <option value="all">Tất cả ({allRows.length})</option>
          <option value="active">Đang chạy</option>
          <option value="inactive">Đã tắt / Hết hạn</option>
        </select>
      </div>
      <button type="button" onClick={() => setCreating(!creating)}>
        {creating ? "Đóng biểu mẫu" : "Tạo mã giảm giá"}
      </button>
    </div>

    {creating && <form className="panel" onSubmit={e=>{
      e.preventDefault();
      const form = e.currentTarget;
      const input = values(form);
      void save(async()=>{
        const {data} = await apiRequest<{maCode:string}>("/admin/vouchers",{method:"POST",body:{...input,maChienDich:Number(input.maChienDich)||undefined}});
        form.reset();
        setPercent(false);
        setCreating(false);
        vouchers.reload();
        return "Đã tạo mã "+data.maCode;
      });
    }}>
      <h2>Tạo mã giảm giá</h2>
      <RequestState {...state}/>
      <div className="fields">
        <label>Mã giảm giá<input name="maCode" required maxLength={30}/></label>
        <label>Chiến dịch<select name="maChienDich"><option value="">Không giới hạn</option>
          {state.data?.map(c=><option key={c.maChienDich} value={c.maChienDich}>{campaignName(c.tenChienDich)}</option>)}
        </select></label>
        <label>Hình thức<select name="loaiGiam" value={percent?"PERCENT":"FIXED"} onChange={e=>setPercent(e.target.value==="PERCENT")}>
          <option value="FIXED">Giảm tiền</option><option value="PERCENT">Giảm theo phần trăm</option>
        </select></label>
        <label>{percent?"Tỷ lệ giảm (%)":"Số tiền giảm (đ)"}<input type="number" min={1} max={percent?100:undefined} required name="giaTriGiam"/></label>
        {percent && <label>Giảm tối đa (đ)<input type="number" min={1} name="giamToiDa"/></label>}
        <label>Đơn tối thiểu (đ)<input type="number" min={0} required name="donToiThieu" defaultValue={0}/></label>
        <label>Số lượt tối đa<input type="number" min={1} required name="soLuotToiDa"/></label>
        <label>Bắt đầu<input type="datetime-local" name="ngayBatDau"/></label>
        <label>Hết hạn<input type="datetime-local" name="ngayHetHan" required/></label>
      </div>
      <label>Mô tả<input maxLength={255} name="moTa"/></label>
      <button disabled={busy}>Tạo mã giảm giá</button>
    </form>}

    <p role="status">{notice}</p>
    <RequestState {...vouchers}/>

    {!vouchers.loading && pageRows.length === 0 ? (
      <p className="text-sm text-muted-foreground">Chưa có mã giảm giá nào phù hợp.</p>
    ) : null}

    {pageRows.length > 0 ? (
      <section className="order-list" aria-label="Danh sách mã giảm giá">
        <div className="order-caption">{filteredRows.length} mã giảm giá</div>
        <div className="order-line order-heading" aria-hidden="true">
          <span>Mã / Mô tả</span>
          <span>Mức giảm & Điều kiện</span>
          <span>Lượt dùng</span>
          <span>Trạng thái</span>
          <span>Thao tác</span>
        </div>
        {pageRows.map((v) => {
          const info = voucherStatusInfo(v);
          const discountText =
            v.loaiGiam.toUpperCase() === "PERCENT"
              ? `Giảm ${v.giaTriGiam}%${v.giamToiDa ? ` (tối đa ${formatVnd(v.giamToiDa)})` : ""}`
              : `Giảm ${formatVnd(v.giaTriGiam)}`;
          return (
            <article key={v.maVoucher} className="order-line">
              <div>
                <h3 className="font-mono">{v.maCode}</h3>
                <small>{v.moTa || v.tenChienDich || "Áp dụng toàn cửa hàng"}</small>
              </div>
              <div>
                <b>{discountText}</b>
                <small>
                  Đơn từ {formatVnd(v.donToiThieu)} · Hạn{" "}
                  {new Date(v.ngayHetHan).toLocaleDateString("vi-VN")}
                </small>
              </div>
              <b className="font-mono">
                {v.soLuotDaDung} / {v.soLuotToiDa}
              </b>
              <div>
                <span className={"order-status " + info.tone}>{info.label}</span>
              </div>
              <div>
                <button
                  type="button"
                  className={v.trangThai ? "minor" : ""}
                  disabled={busy}
                  onClick={() => {
                    const nextState = !v.trangThai;
                    const msg = nextState
                      ? `Mở lại mã giảm giá ${v.maCode}?`
                      : `Tắt mã giảm giá ${v.maCode}? Khách sẽ không thể áp dụng mã này nữa.`;
                    if (confirm(msg)) {
                      void save(async () => {
                        await apiRequest(`/admin/vouchers/${v.maVoucher}/status`, {
                          method: "PATCH",
                          body: { trangThai: nextState },
                        });
                        vouchers.reload();
                        return nextState
                          ? `Đã mở lại mã ${v.maCode}.`
                          : `Đã tắt mã ${v.maCode}.`;
                      });
                    }
                  }}
                >
                  {v.trangThai ? "Tắt mã" : "Mở lại"}
                </button>
              </div>
            </article>
          );
        })}
      </section>
    ) : null}

    <Pager page={safePage} pages={totalPages} setPage={setPage}/>
  </div>;
}

export function Reminders() {
  const {busy,save,notice} = useSave();
  return <section className="panel">
    <h2>Nhắc lịch và giỏ hàng</h2>
    <p>Hệ thống đã chạy tự động theo lịch mỗi ngày và gửi về email đăng ký tài khoản của khách:</p>
    <ul className="my-2 list-disc space-y-1 pl-5 text-sm text-muted-foreground">
      <li>08:00 hằng ngày: gửi nhắc các sự kiện khách đã lưu khi đến số ngày nhắc trước.</li>
      <li>Mỗi đầu giờ: gửi nhắc các giỏ hàng bỏ quên quá 24 giờ.</li>
      <li>09:00 hằng ngày: gửi nhắc gia hạn gói Premium trước 3 ngày hết hạn.</li>
    </ul>
    <button disabled={busy} onClick={()=>{
      if(confirm("Chạy quét và gửi thư nhắc cho các khách đã đến hạn ngay bây giờ?")) void save(async()=>{
        const {data} = await apiRequest<{eventEmailsSent:number;cartEmailsSent:number}>("/admin/reminders/run",{method:"POST"});
        return "Đã gửi "+data.eventEmailsSent+" thư nhắc lịch và "+data.cartEmailsSent+" thư nhắc giỏ hàng.";
      });
    }}>Chạy gửi nhắc ngay</button>
    <p role="status">{notice}</p>
  </section>;
}
