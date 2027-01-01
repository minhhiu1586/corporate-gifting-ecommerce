import test from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";

registerHooks({
  resolve(id, context, resolve) {
    if (id.startsWith("@/")) {
      return resolve(new URL("../src/"+id.slice(2)+".ts",import.meta.url).href,context);
    }
    return resolve(id,context);
  }
});

const {apiRequest,apiUpload} = await import("../src/lib/api-client.ts");
const {track,identifyBuyer,waitForPayment,resetTracking} = await import("../src/lib/tracker.ts");

test("Chỉ nhận phản hồi thiếu data khi xóa địa chỉ và bản nháp",async t=>{
  t.mock.method(globalThis,"fetch",async()=>Response.json({success:true,message:"Đã xóa"}));
  for (const path of ["/addresses/12","/checkout/draft?phienBan=abc"]) {
    assert.equal((await apiRequest(path,{method:"DELETE"})).data,null);
  }
  await assert.rejects(apiRequest("/addresses/12"),e=>e.code==="INVALID_RESPONSE_FORMAT");
  await assert.rejects(apiRequest("/cart/items/1",{method:"DELETE"}));
});

test("Thay ảnh dùng PUT, giữ định dạng multipart",async t=>{
  const file = new FormData();
  file.append("file",new Blob(["test"]),"test.png");
  t.mock.method(globalThis,"fetch",async (url,options)=>{
    assert.equal(options.method,"PUT");
    assert.equal(options.body,file);
    assert.equal(options.headers["Content-Type"],undefined);
    return Response.json({success:true,data:{maAnh:2}});
  });
  assert.equal((await apiUpload("/orders/TEST/reviews/1/photos/1",file,"PUT")).maAnh,2);
});

test("Giữ nguồn đầu phiên, gửi theo thứ tự và chỉ ghi nhận đơn vừa mua",async t=>{
  const memory = new Map();
  globalThis.sessionStorage = {
    getItem:k=>memory.get(k)??null,setItem:(k,v)=>memory.set(k,v),removeItem:k=>memory.delete(k)
  };
  globalThis.location = {search:"?utm_source=Email&utm_campaign=thu",pathname:"/products/test"};
  globalThis.innerWidth=400;
  const sent = [];
  t.mock.method(globalThis,"fetch",async(url,options)=>{
    assert.ok(url.endsWith("/events/track"));
    sent.push(JSON.parse(options.body));
    return Response.json({success:true,data:{tracked:true}});
  });
  track("page_view");
  identifyBuyer(10);
  location.search="?utm_source=facebook";
  await track("product_view",1);
  assert.deepEqual(sent.map(e=>e.loaiSuKien),["page_view","product_view"]);
  assert.equal(sent[1].utmSource,"email");
  assert.equal(sent[0].maPhien,sent[1].maPhien);
  assert.equal(sent[1].loaiThietBi,"mobile");
  location.pathname="/orders/test-code";
  await track("purchase",2);
  waitForPayment(3);
  await Promise.all([track("purchase",3),track("purchase",3)]);
  assert.equal(sent.length,3);
  assert.equal(sent[2].duongDanTrang,"/orders");
  assert.equal(sent[2].maDoiTuong,3);
  memory.set("qtv_activity_time",String(Date.now()-1801000));
  await track("page_view");
  assert.notEqual(sent[3].maPhien,sent[0].maPhien);
  assert.equal(sent[3].utmSource,"facebook");
  identifyBuyer(11);
  await track("page_view");
  assert.notEqual(sent[4].maPhien,sent[3].maPhien);
  resetTracking();
  assert.equal(memory.size,0);
});
