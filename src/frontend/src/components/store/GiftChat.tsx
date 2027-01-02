"use client";

import Link from "next/link";
import { ChevronRight, Gift, MessageCircle, RotateCcw, Send, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { apiRequest, getFriendlyErrorMessage } from "@/lib/api-client";
import { catalogService } from "@/services/catalog-service";
import { formatVnd } from "@/lib/catalog-utils";
import { socialReply, affordableGifts, chatMessage, wantsAffordableGifts, type ChatAnswer, type Suggestion } from "@/lib/gift-chat";
import { ProductImage } from "@/components/catalog/ProductImage";

type Turn = {
  question: string;
  message: string;
  gifts: Suggestion[];
  session: string | null;
  social?: boolean;
  link?: [string, string];
};

async function availableGifts(items: Suggestion[]) {
  const results = await Promise.allSettled(items.map(async item => {
    const {hopQua} = await catalogService.getProductBySlug(item.duongDanSlug);
    return hopQua.tonKho >= item.soLuong ? item : null;
  }));
  return results.flatMap(result => result.status === "fulfilled" && result.value ? [result.value] : []);
}

async function answerQuestion(question: string, previous?: Turn): Promise<Turn> {
  const message = socialReply(question);
  if (message) {
    return {question, message, gifts: [], social: true, session: previous?.session ?? null};
  }
  const {data} = await apiRequest<ChatAnswer>("/chatbot", {
    method: "POST", body: { cauHoi: question, maPhien: previous?.session ?? undefined },
  });
  const intent = data.tieuChi.intent;
  const reply: Turn = { question, session: data.maPhien, gifts: [], message: chatMessage(data, 0) };
  if (intent === "OUT_OF_SCOPE") return reply;
  if (wantsAffordableGifts(question, data)) {
    reply.link = ["/products?sort=price_asc", "Xem thêm theo giá"];
    try {
      const {items} = await catalogService.getProducts({sort: "price_asc", limit: 50});
      reply.gifts = affordableGifts(items);
      reply.message = reply.gifts.length
        ? "Bạn xem thử những mẫu giá tốt này nhé. Giá chưa gồm phí giao hàng."
        : "Mình chưa thấy mẫu nào còn hàng trong nhóm giá thấp.";
    } catch {
      reply.message = "Mình chưa tải được giá. Bạn xem danh sách quà theo giá nhé.";
    }
    return reply;
  }
  if (intent === "UNAVAILABLE") reply.link = ["/#chon-qua", "Chọn quà theo ngân sách"];
  if (intent === "DESIGN") reply.link = ["/studio", "Thiết kế thiệp"];
  if (intent === "PAYMENT") reply.link = ["/orders", "Xem đơn hàng"];
  if (intent === "GIFT" && data.goiY.length) {
    reply.gifts = await availableGifts(data.goiY);
    reply.message = chatMessage(data, reply.gifts.length);
    if (!reply.gifts.length) reply.link = ["/products", "Xem các hộp quà"];
  }
  return reply;
}

const prompts = [
  ["Quà giá tốt", "Mình muốn tìm hộp quà giá rẻ"],
  ["Phí giao hàng", "Phí giao hàng tính thế nào?"],
  ["Cách đặt hàng", "Cách đặt hàng thế nào?"],
];

function Chat({limit}:{limit:number}) {
  const [open,setOpen] = useState(false);
  const [turns,setTurns] = useState<Turn[]>([]);
  const [text,setText] = useState("");
  const [pending,setPending] = useState("");
  const [error,setError] = useState("");
  const history = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (history.current) history.current.scrollTop = history.current.scrollHeight;
  }, [open, pending, turns, error]);

  useEffect(() => {
    if (open) input.current?.focus({preventScroll:true});
  }, [open]);

  useEffect(() => {
    const el = input.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 112)}px`;
  }, [text, open]);

  function close() {
    setOpen(false);
    trigger.current?.focus({preventScroll:true});
  }

  async function send(value: string) {
    const question = value.trim();
    if (!question || pending) return;
    setPending(question);
    setError("");
    setText("");
    try {
      const turn = await answerQuestion(question, turns.at(-1));
      setTurns(previous => [...previous.slice(-19),turn]);
    } catch(e) {
      setText(question);
      setError(getFriendlyErrorMessage(e));
    } finally {
      setPending("");
    }
  }

  return <div className="gift-chat" onKeyDown={event => { if(open && event.key === "Escape") close(); }}>
    <button className="chat-trigger" aria-label="Tư vấn quà" aria-expanded={open} ref={trigger}
      onClick={() => open ? close() : setOpen(true)}><MessageCircle/></button>
    {open && <section className="gift-conversation" aria-label="Tư vấn chọn quà">
      <header>
        <span className="chat-brand"><Gift size={20}/></span>
        <div>
          <h2>Tư vấn chọn quà</h2>
          <small className="chat-status"><span aria-hidden="true" />Quà Tặng Việt · Sẵn sàng</small>
        </div>
        {Boolean(turns.length || error) && <button disabled={!!pending} title="Hỏi lại từ đầu"
          aria-label="Hỏi lại từ đầu" onClick={() => {
            setTurns([]); setError(""); setText(""); input.current?.focus();
          }}><RotateCcw size={17}/></button>}
        <button aria-label="Đóng tư vấn" onClick={close}><X size={20}/></button>
      </header>
      <div ref={history} role="log" aria-label="Cuộc trò chuyện" className="chat-log">
        <p className="chat-reply">Mình có thể giúp bạn chọn quà theo dịp, người nhận và ngân sách.</p>
        {turns.map(({question,message,gifts,link},i) => <div key={i}>
          <p className="chat-question">{question}</p>
          <p className="chat-reply">{message}</p>
          {gifts.map(item => <Link className="chat-gift" key={item.duongDanSlug}
            href={"/products/"+encodeURIComponent(item.duongDanSlug)} onClick={close}>
            <ProductImage productId={item.maHopQua} src={item.anhDaiDienUrl} alt={item.tenHopQua} sizes="60px"/>
            <span>{item.tenHopQua}<strong>{formatVnd(item.tongDuKien)} · {item.soLuong} hộp</strong></span>
            <ChevronRight size={16}/>
          </Link>)}
          {link && <Link className="chat-more" href={link[0]} onClick={close}>{link[1]}<ChevronRight size={16}/></Link>}
        </div>)}
        {pending && <>
          <p className="chat-question">{pending}</p>
          <div className="chat-reply chat-typing" aria-label="Đang trả lời">
            <span /><span /><span />
          </div>
        </>}
        {error && <p role="alert">{error}</p>}
        {!pending && (!turns.length || turns.at(-1)?.social) && !error && <div className="chat-prompts">
          {prompts.map(([label,question]) => <button key={label} onClick={() => void send(question)}>{label}</button>)}
        </div>}
      </div>
      <form onSubmit={event => {event.preventDefault(); void send(text);}}>
        <div className="chat-composer">
          <textarea
            ref={input}
            rows={1}
            aria-label="Câu hỏi"
            placeholder="Nhập câu hỏi về hộp quà, ngân sách..."
            value={text}
            onChange={e => setText(e.target.value)}
            onKeyDown={event => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                void send(text);
              }
            }}
            maxLength={limit}
            readOnly={!!pending}
          />
          <button type="submit" aria-label="Gửi" disabled={!!pending || !text.trim()}><Send size={17}/></button>
        </div>
      </form>
    </section>}
  </div>;
}

export function GiftChat() {
  const {user} = useAuth();
  const path = usePathname();
  const isCatalog = path === "/products" || path.startsWith("/products/");
  if (path !== "/" && !isCatalog && !path.startsWith("/campaigns/")) return null;
  return <Chat limit={user?1000:500} key={user?.maNguoiDung ?? "guest"}/>;
}
