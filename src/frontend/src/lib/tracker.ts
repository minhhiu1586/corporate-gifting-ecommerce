import { apiRequest } from "@/lib/api-client";

type Action = "page_view" | "product_view" | "open_editor" | "add_to_cart" | "begin_checkout" | "purchase";
const sessionKey = "qtv_activity";
const sourceKey = "qtv_utm_attribution";
const buyerKey = "qtv_buyer";
const lastKey = "qtv_activity_time";
const pendingKey = "qtv_waiting_orders";
const idleMs = 30 * 60 * 1000;
let queue = Promise.resolve();
let generation = 0;

export function resetTracking() {
  generation++;
  try {
    for(const key of [sessionKey,sourceKey,buyerKey,lastKey,pendingKey]) sessionStorage.removeItem(key);
  } catch {}
}

export function identifyBuyer(id?:number) {
  try {
    const previous = sessionStorage.getItem(buyerKey);
    if (previous && previous !== String(id)) resetTracking();
    if (id) sessionStorage.setItem(buyerKey,String(id));
  } catch {}
}

export function waitForPayment(id:number) {
  try {
    const orders:number[] = JSON.parse(sessionStorage.getItem(pendingKey) || "[]");
    sessionStorage.setItem(pendingKey,JSON.stringify([...new Set([...orders,id])].slice(-30)));
  } catch {}
}

function readUrlSource() {
  const params = new URLSearchParams(location.search);
  const read = (key: string, size: number) => {
    const value = params.get(key)?.trim();
    return value && value.length <= size && /^[\p{L}\p{N} ._-]+$/u.test(value) ? value : undefined;
  };
  const utmSource = read("utm_source", 50)?.toLowerCase();
  const utmMedium = read("utm_medium", 50)?.toLowerCase();
  const utmCampaign = read("utm_campaign", 80);
  if (!utmSource && !utmMedium && !utmCampaign) return null;
  return {
    utm_source: utmSource ?? "direct",
    utm_medium: utmMedium,
    utm_campaign: utmCampaign
  };
}

function initialSource() {
  return readUrlSource() ?? { utm_source: "direct" };
}

export function track(action: Action, id?: number) {
  try {
    const time = Date.now();
    const stale = time-Number(sessionStorage.getItem(lastKey))>idleMs;
    const urlSource = readUrlSource();
    const savedSource = JSON.parse(sessionStorage.getItem(sourceKey) || "{}");
    const campaignChanged =
      urlSource !== null &&
      (urlSource.utm_source !== savedSource.utm_source ||
        (urlSource.utm_campaign ?? "") !== (savedSource.utm_campaign ?? ""));
    if(stale || !sessionStorage.getItem(sessionKey) || campaignChanged) {
      sessionStorage.setItem(sessionKey,crypto.randomUUID());
      sessionStorage.setItem(sourceKey,JSON.stringify(initialSource()));
    }
    const maPhien = sessionStorage.getItem(sessionKey);
    const source = JSON.parse(sessionStorage.getItem(sourceKey) || "{}");
    const path = location.pathname.replace(/^\/(orders|greeting)\/[^/]+/, "/$1");
    const body = {
      maPhien, loaiSuKien: action, maDoiTuong: id, duongDanTrang: path.substring(0,255),
      utmSource: source.utm_source, utmMedium: source.utm_medium, utmCampaign: source.utm_campaign,
      loaiThietBi: innerWidth < 768 ? "mobile" : innerWidth < 1024 ? "tablet" : "desktop"
    };
    const current = generation;
    sessionStorage.setItem(lastKey,String(time));
    queue = queue.then(async()=>{
      if(current !== generation) return;
      const waiting = ():number[] => JSON.parse(sessionStorage.getItem(pendingKey) || "[]");
      if(action==="purchase" && (!id || !waiting().includes(id))) return;
      const {data} = await apiRequest<{tracked:boolean}>("/events/track",{method:"POST",body});
      if(action==="purchase" && data.tracked && current===generation) {
        sessionStorage.setItem(pendingKey,JSON.stringify(waiting().filter(order=>order!==id)));
      }
    }).catch(()=>undefined);
    return queue;
  } catch {}
}
