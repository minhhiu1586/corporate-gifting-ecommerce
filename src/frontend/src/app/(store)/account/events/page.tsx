"use client";

import { useState } from "react";
import { AccountGate } from "@/components/store/AccountGate";
import { RequestState } from "@/components/store/RequestState";
import { apiRequest, getFriendlyErrorMessage } from "@/lib/api-client";
import { useResource } from "@/lib/use-resource";

type Occasion = {maSuKien:number; tenSuKien:string; loaiSuKien:string|null; ngayDienRa:string; nhacTruocSoNgay:number; ghiChu:string|null; trangThai:boolean};

function Calendar() {
  const state = useResource<Occasion[]>("/saved-events");
  const [message,setMessage] = useState("");
  const [busy,setBusy] = useState(false);
  async function change(id?:number,form?:HTMLFormElement) {
    if (busy || (id && !confirm("Xóa lịch nhắc này?"))) return;
    setBusy(true);
    try {
      if (form) {
        const input = new FormData(form);
        await apiRequest("/saved-events",{method:"POST",body:{...Object.fromEntries(input),nhacTruocSoNgay:Number(input.get("nhacTruocSoNgay"))}});
        form.reset();
      } else await apiRequest("/saved-events/"+id,{method:"DELETE"});
      setMessage(id?"Đã xóa lịch nhắc tặng quà.":"Đã lưu lịch nhắc tặng quà.");
      state.reload();
    } catch(e) { setMessage(getFriendlyErrorMessage(e)); }
    finally { setBusy(false); }
  }
  return <div className="commerce">
    <h1>Lịch tặng quà</h1>
    <form className="panel" onSubmit={e=>{e.preventDefault();void change(undefined,e.currentTarget);}}>
      <div className="fields">
        <label>Tên sự kiện<input name="tenSuKien" required maxLength={150} placeholder="Sinh nhật mẹ"/></label>
        <label>Loại sự kiện<input name="loaiSuKien" maxLength={50}/></label>
        <label>Ngày diễn ra<input name="ngayDienRa" required type="date"/></label>
        <label>Nhắc trước bao nhiêu ngày?<input name="nhacTruocSoNgay" required type="number" min={1} max={90} defaultValue={7}/></label>
      </div>
      <label>Ghi chú<textarea name="ghiChu" maxLength={300}/></label>
      <button disabled={busy}>Lưu lịch nhắc hằng năm</button>
    </form>
    <p role="status">{message}</p>
    <RequestState {...state}/>
    {state.data?.length===0 && <p>Bạn chưa lưu dịp tặng quà nào.</p>}
    {state.data?.map(item=><article className="panel" key={item.maSuKien}>
      <h2>{item.tenSuKien}</h2>
      <p>{item.ngayDienRa.split("-").reverse().join("/")} · {item.trangThai?"Nhắc trước "+item.nhacTruocSoNgay+" ngày":"Đã tắt nhắc"}</p>
      <p>{item.loaiSuKien} {item.ghiChu}</p>
      <button className="minor" disabled={busy} onClick={()=>change(item.maSuKien)}>Xóa lịch</button>
    </article>)}
  </div>;
}

export default function EventsPage() {
  return <AccountGate><Calendar/></AccountGate>;
}
