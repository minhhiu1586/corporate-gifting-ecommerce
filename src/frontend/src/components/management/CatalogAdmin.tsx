import { useSearchParams } from "next/navigation";
import { formatVnd } from "@/lib/catalog-utils";
import { ProductImage } from "@/components/catalog/ProductImage";
import { useEffect, useRef, useState } from "react";
import { apiRequest, apiUpload, getFriendlyErrorMessage } from "@/lib/api-client";
import { useResource } from "@/lib/use-resource";
import { RequestState } from "@/components/store/RequestState";
import type { CategoryResponse, ProductListResponse, ProductDetailResponse, ProductSummaryResponse } from "@/types/catalog";
import { Pager, useSave, values } from "./Controls";

const labels = {DOI_TAC:"Đối tác",KHACH_HANG:"Khách hàng",NHAN_VIEN:"Nhân viên",CAP_TREN:"Cấp trên",GIA_DINH:"Gia đình",BAN_BE:"Bạn bè",NGUOI_YEU:"Người yêu",THAY_CO:"Thầy cô"};

type ProductFormProps = {detail?:ProductDetailResponse; done:(message:string)=>void};

function ProductForm({detail,done}:ProductFormProps) {
  const product = detail?.hopQua;
  const categories = useResource<CategoryResponse[]>("/categories");
  const {save,busy,notice} = useSave();
  const [discount,setDiscount] = useState("keep");
  const [tiers,setTiers] = useState(detail?.chietKhauSoLuong ?? []);
  const [changed,setChanged] = useState<Set<string>>(new Set());
  const [imageUrl,setImageUrl] = useState(product?.anhDaiDienUrl ?? "");
  const [uploadingImage,setUploadingImage] = useState(false);
  const [uploadNotice,setUploadNotice] = useState("");
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  function mark(key:string) { setChanged(previous=>new Set([...previous,key])); }

  async function handleImageUpload(file: File) {
    setUploadingImage(true);
    setUploadNotice("");
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await apiUpload<{ url: string }>("/uploads?type=preview", formData);
      setImageUrl(res.url);
      mark("anhDaiDienUrl");
      setUploadNotice("Đã tải ảnh lên thành công.");
    } catch (error: unknown) {
      setUploadNotice(getFriendlyErrorMessage(error));
    } finally {
      setUploadingImage(false);
    }
  }

  return <form className="panel" onChange={e=>{
    const el = e.target;
    if(el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement) mark(el.name);
  }} onSubmit={e=>{
    e.preventDefault();
    const form = e.currentTarget;
    const fields = new FormData(form);
    const raw = values(form);
    const body:Record<string,unknown> = {};
    for(const [key,value] of Object.entries(raw)) if(!product || changed.has(key)) body[key]=value;
    if(!product || changed.has("maDanhMuc")) body.maDanhMuc = Number(raw.maDanhMuc);
    if(!product || changed.has("choPhepCaNhanHoa")) body.choPhepCaNhanHoa = fields.has("choPhepCaNhanHoa");
    if(!product || changed.has("doiTuongNhan")) body.doiTuongNhan = fields.getAll("doiTuongNhan");
    if(changed.has("anhDaiDienUrl")) body.anhDaiDienUrl = String(fields.get("anhDaiDienUrl")??"").trim();
    if(discount!=="keep") body.chietKhauSoLuong = discount==="none"?[]:tiers;
    void save(async()=>{
      if(changed.has("thanhPhanCombo")) {
        const text = String(fields.get("thanhPhanCombo")??"").trim();
        try { body.thanhPhanCombo = text ? JSON.parse(text) : []; }
        catch { return "Danh sách thành phần chưa đúng định dạng."; }
      }
      if (!Object.keys(body).length) return "Bạn chưa thay đổi thông tin nào.";
      if(product && !confirm("Lưu thay đổi cho "+product.tenHopQua+"?")) return "";
      const {data} = await apiRequest<{maHopQua:number;tenHopQua:string}>("/admin/products"+(product?"/"+product.maHopQua:""),{method:product?"PATCH":"POST",body});
      done("Đã lưu "+data.tenHopQua+" (#"+data.maHopQua+").");
      return "";
    });
  }}>
    <h2>{product?"Cập nhật hộp quà #"+product.maHopQua:"Thêm hộp quà"}</h2>
    <RequestState {...categories}/>
    <div className="fields">
      <label>Danh mục<select key={categories.data?.length} name="maDanhMuc" defaultValue={product?.maDanhMuc??""} required>
        <option value="">Chọn danh mục</option>
        {categories.data?.map(item=><option value={item.maDanhMuc} key={item.maDanhMuc}>{item.tenDanhMuc}</option>)}
      </select></label>
      <label>Mã sản phẩm<input name="maSku" defaultValue={product?.maSku} required maxLength={40}/></label>
      <label>Tên hộp quà<input name="tenHopQua" defaultValue={product?.tenHopQua} required maxLength={150}/></label>
      <label>Đường dẫn ngắn<input name="duongDanSlug" defaultValue={product?.duongDanSlug} maxLength={160}/></label>
      <label>Giá bán (đ)<input type="number" name="giaCoBan" defaultValue={product?.giaCoBan} required min={1}/></label>
      <label>Giá niêm yết (đ)<input type="number" name="giaNiemYet" defaultValue={product?.giaNiemYet??""} min={1}/></label>
      <label>Tồn kho<input type="number" name="tonKho" required defaultValue={product?.tonKho} min={0}/></label>
      <label>Khối lượng (g)<input type="number" name="trongLuongGram" defaultValue={product?.trongLuongGram??""} min={0}/></label>
      <div className="space-y-1.5">
        <label>
          Ảnh hộp quà
          <input
            name="anhDaiDienUrl"
            maxLength={255}
            value={imageUrl}
            placeholder="Tải ảnh lên hoặc dán đường dẫn ảnh"
            onChange={(e) => {
              setImageUrl(e.target.value);
              mark("anhDaiDienUrl");
            }}
          />
        </label>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            className="minor"
            disabled={uploadingImage}
            onClick={() => fileInputRef.current?.click()}
          >
            {uploadingImage ? "Đang tải ảnh..." : "Tải ảnh từ máy"}
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (file) void handleImageUpload(file);
            }}
          />
          {imageUrl ? (
            <div className="h-10 w-10 overflow-hidden rounded-lg border border-border bg-page">
              <ProductImage productId={product?.maHopQua ?? 0} src={imageUrl} alt="Xem trước ảnh hộp quà" sizes="40px"/>
            </div>
          ) : null}
          {uploadNotice ? <small className="text-xs text-muted-foreground">{uploadNotice}</small> : null}
        </div>
      </div>
      <label><input type="checkbox" name="choPhepCaNhanHoa" defaultChecked={product?.choPhepCaNhanHoa}/>Cho phép thêm thiệp</label>
    </div>
    <label>Mô tả ngắn<textarea name="moTaNgan" maxLength={300} defaultValue={product?.moTaNgan??""}/></label>
    <label>Mô tả chi tiết<textarea name="moTaChiTiet" defaultValue={detail?.moTaChiTiet??""}/></label>
    <label>Thành phần hộp (JSON)<textarea name="thanhPhanCombo" placeholder='["Trà sen","Hạt điều"]' defaultValue={detail?.thanhPhanCombo?JSON.stringify(detail.thanhPhanCombo,null,2):""}/></label>
    <fieldset><legend>Người nhận</legend>
      <div className="actions">{Object.entries(labels).map(([value,label])=><label key={value}>
        <input name="doiTuongNhan" type="checkbox" value={value} defaultChecked={detail?.doiTuongNhan?.includes(value)}/>{label}
      </label>)}</div>
    </fieldset>
    <label>Chiết khấu số lượng<select value={discount} onChange={e=>setDiscount(e.target.value)}>
      <option value="keep">{product?"Giữ mức hiện tại":"Dùng mức mặc định"}</option>
      <option value="custom">Đặt mức riêng</option><option value="none">Tắt chiết khấu</option>
    </select></label>
    {discount==="custom" && <>
      {tiers.map((tier,index)=><div className="actions" key={index}>
        <label>Từ số hộp<input type="number" min={1} required value={tier.minQty||""} onChange={e=>setTiers(tiers.map((t,i)=>i===index?{...t,minQty:Number(e.target.value)}:t))}/></label>
        <label>Giảm (%)<input type="number" min={0.01} max={90} step={0.01} required value={tier.percent||""} onChange={e=>setTiers(tiers.map((t,i)=>i===index?{...t,percent:Number(e.target.value)}:t))}/></label>
        <button type="button" className="minor" onClick={()=>setTiers(tiers.filter((_,i)=>i!==index))}>Bỏ mức</button>
      </div>)}
      <button type="button" className="minor" onClick={()=>setTiers([...tiers,{minQty:0,percent:0}])}>Thêm mức</button>
    </>}
    <p role="status">{notice}</p>
    <button disabled={busy || !categories.data || (discount==="custom" && !tiers.length)}>Lưu hộp quà</button>
  </form>;
}

function EditProduct({slug,done}:{slug:string;done:ProductFormProps["done"]}) {
  const state = useResource<ProductDetailResponse>("/products/"+encodeURIComponent(slug));
  return state.data?<ProductForm detail={state.data} done={done}/>:<RequestState {...state}/>;
}

export function CatalogAdmin() {
  const [page,setPage] = useState(1);
  const [query,setQuery] = useState("");
  const [searchDraft,setSearchDraft] = useState("");
  const [suggestions,setSuggestions] = useState<ProductSummaryResponse[]>([]);
  const [showSuggest,setShowSuggest] = useState(false);
  const search = useSearchParams();
  const [mode,setMode] = useState<string|null>(search.get("new")==="1"?"":null);
  const [msg,setMsg] = useState("");
  const state = useResource<ProductListResponse>("/products?page="+page+"&limit=6&q="+encodeURIComponent(query));
  const status = useSave();

  useEffect(() => {
    const trimmed = searchDraft.trim();
    if (!showSuggest || trimmed.length === 0) {
      return;
    }
    let active = true;
    const timer = window.setTimeout(async () => {
      try {
        const res = await apiRequest<ProductListResponse>(
          "/products?page=1&limit=5&q=" + encodeURIComponent(trimmed)
        );
        if (active) setSuggestions(res.data.items ?? []);
      } catch {
        if (active) setSuggestions([]);
      }
    }, 220);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [searchDraft, showSuggest]);

  const [showQuickStatus,setShowQuickStatus] = useState(false);

  function done(message:string) {setMode(null);setMsg(message);state.reload();}
  if(mode!==null) return <>
    <button className="minor" onClick={()=>setMode(null)}>Về danh sách</button>
    {mode?<EditProduct slug={mode} done={done}/>:<ProductForm done={done}/>}
  </>;
  return <>
    <div className="admin-toolbar-card">
      <form className="admin-filter-row catalog-grid" onSubmit={e=>{
        e.preventDefault();
        setShowSuggest(false);
        setQuery(searchDraft.trim());
        setPage(1);
      }}>
        <div className="relative">
          <input
            type="search"
            name="q"
            aria-label="Tìm hộp quà theo tên"
            value={searchDraft}
            autoComplete="off"
            placeholder="Tìm hộp quà theo tên hoặc mã..."
            onFocus={() => setShowSuggest(true)}
            onBlur={() => window.setTimeout(() => setShowSuggest(false), 180)}
            onChange={(e) => {
              setSuggestions([]);
              setSearchDraft(e.target.value);
              setShowSuggest(true);
            }}
          />
          {showSuggest && suggestions.length > 0 ? (
            <div className="admin-suggest-menu">
              {suggestions.map((item) => (
                <button
                  key={item.maHopQua}
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    setSearchDraft(item.tenHopQua);
                    setQuery(item.tenHopQua);
                    setPage(1);
                    setShowSuggest(false);
                  }}
                >
                  <span className="truncate">{item.tenHopQua}</span>
                  <span className="shrink-0 font-mono text-xs font-semibold text-primary">
                    {formatVnd(item.giaCoBan)}
                  </span>
                </button>
              ))}
            </div>
          ) : null}
        </div>
        <button type="submit" className="minor">Tìm kiếm</button>
        <button type="button" className="minor" onClick={() => setShowQuickStatus(v => !v)}>
          {showQuickStatus ? "Đóng đổi trạng thái" : "Ẩn / mở theo mã"}
        </button>
        <button type="button" onClick={()=>setMode("")}>+ Thêm hộp quà</button>
      </form>

      {showQuickStatus ? (
        <form className="admin-quick-toggle-bar" onSubmit={e=>{
          e.preventDefault();
          const input = values(e.currentTarget);
          if(confirm("Đổi trạng thái bán của hộp #"+input.id+"?")) void status.save(async()=>{
            await apiRequest("/admin/products/"+input.id,{method:"PATCH",body:{trangThai:input.trangThai}});
            state.reload();
            return "Đã cập nhật trạng thái bán.";
          });
        }}>
          <label>Mã hộp<input name="id" type="number" required min={1} placeholder="VD: 10019"/></label>
          <label>Trạng thái<select name="trangThai"><option value="ACTIVE">Mở bán</option><option value="INACTIVE">Ẩn</option></select></label>
          <button disabled={status.busy}>Xác nhận</button>
          <p role="status">{status.notice}</p>
        </form>
      ) : null}
    </div>
    <p role="status">{msg}</p>
    <RequestState {...state}/>
    {state.data?.items.length===0 && <p>Không tìm thấy hộp quà đang bán.</p>}
    {!!state.data?.items.length && (
      <section className="order-list" aria-label="Danh sách hộp quà">
        <div className="order-caption">
          <span>{state.total ?? state.data.items.length} hộp quà</span>
          <small>Trang {page}{state.pages ? ` / ${state.pages}` : ""}</small>
        </div>
        <div className="order-line catalog-row order-heading" aria-hidden="true">
          <span>Hộp quà</span>
          <span>Tồn kho</span>
          <span>Giá bán</span>
          <span>Cá nhân hóa</span>
          <span>Thao tác</span>
        </div>
        {state.data.items.map(p => {
          const stockClass = p.tonKho <= 0 ? "stock-out" : p.tonKho < 20 ? "stock-low" : "";
          return (
            <article className="order-line catalog-row" key={p.maHopQua}>
              <div className="admin-product-cell">
                <div className="admin-picture">
                  <ProductImage productId={p.maHopQua} src={p.anhDaiDienUrl} alt={p.tenHopQua} sizes="52px"/>
                </div>
                <div className="min-w-0">
                  <b>{p.tenHopQua}</b>
                  <small>Mã #{p.maHopQua}{p.maSku ? ` · ${p.maSku}` : ""}</small>
                </div>
              </div>
              <div>
                <span className={`admin-stock-badge ${stockClass}`}>
                  {p.tonKho > 0 ? `Còn ${p.tonKho} hộp` : "Hết hàng"}
                </span>
              </div>
              <div>
                <strong className="font-mono font-bold text-primary">{formatVnd(p.giaCoBan)}</strong>
                {p.giaNiemYet && p.giaNiemYet > p.giaCoBan ? (
                  <small className="line-through">{formatVnd(p.giaNiemYet)}</small>
                ) : null}
              </div>
              <div>
                <span className={"order-status " + (p.choPhepCaNhanHoa ? "paid" : "cancelled")}>
                  {p.choPhepCaNhanHoa ? "Có thiệp" : "Cơ bản"}
                </span>
              </div>
              <div>
                <button type="button" onClick={()=>setMode(p.duongDanSlug)}>Chỉnh sửa</button>
              </div>
            </article>
          );
        })}
      </section>
    )}
    <Pager page={page} setPage={setPage} pages={state.pages}/>
  </>;
}
