import { useState } from "react";
import { apiRequest } from "@/lib/api-client";
import { useResource } from "@/lib/use-resource";
import { RequestState } from "@/components/store/RequestState";
import { Pager, useSave, values } from "./Controls";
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
  </>;
}

export function VoucherForm() {
  const state = useResource<Campaign[]>("/admin/campaigns");
  const {busy,notice,save} = useSave();
  const [percent,setPercent] = useState(false);
  return <form className="panel" onSubmit={e=>{
    e.preventDefault();
    const form = e.currentTarget;
    const input = values(form);
    void save(async()=>{
      const {data} = await apiRequest<{maCode:string}>("/admin/vouchers",{method:"POST",body:{...input,maChienDich:Number(input.maChienDich)||undefined}});
      form.reset();
      setPercent(false);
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
    <p role="status">{notice}</p>
  </form>;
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
