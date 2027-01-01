import { useState } from "react";
import { ApiClientError, getFriendlyErrorMessage } from "@/lib/api-client";

export function useSave() {
  const [busy,setBusy] = useState(false);
  const [notice,setNotice] = useState("");
  async function save(task:()=>Promise<string>) {
    if (busy) return;
    setBusy(true);
    setNotice("");
    try { setNotice(await task()); }
    catch(e) { setNotice((e instanceof ApiClientError && e.fields && Object.values(e.fields).join(" ")) || getFriendlyErrorMessage(e)); }
    finally { setBusy(false); }
  }
  return {save,busy,notice};
}

export function values(form:HTMLFormElement) {
  const result:Record<string,string|number|boolean> = {};
  for(const [key,item] of new FormData(form)) {
    const value = String(item).trim();
    const input = form.elements.namedItem(key);
    if(value) result[key] = input instanceof HTMLInputElement && input.type==="number" ? Number(value) : value;
  }
  return result;
}

export function Pager({page,pages,setPage}:{page:number;pages?:number;setPage:(n:number)=>void}) {
  if (!pages || (pages===1 && page===1)) return null;
  const start = Math.max(1,Math.min(page-1,pages-2));
  const go = (n:number) => {
    setPage(n);
    document.querySelector(".qtv-admin main")?.scrollIntoView({block:"start"});
  };
  return <nav className="admin-pages" aria-label="Phân trang">
    <button disabled={page===1} onClick={()=>go(page-1)} aria-label="Trang trước">‹</button>
    {Array.from({length:Math.min(3,pages)},(_,i)=>i+start).map(n=>
      <button key={n} aria-current={n===page?"page":undefined} onClick={()=>go(n)}>{n}</button>)}
    <button disabled={page>=pages} onClick={()=>go(page+1)} aria-label="Trang sau">›</button>
    <span>{page}/{pages}</span>
  </nav>;
}
