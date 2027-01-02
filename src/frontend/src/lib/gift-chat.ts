import type { ProductSummaryResponse } from "@/types/catalog";

export type Suggestion = Pick<ProductSummaryResponse, "maHopQua" | "tenHopQua" | "duongDanSlug" | "anhDaiDienUrl"> & {
  soLuong: number;
  tongDuKien: number;
};

export type ChatAnswer = {
  maPhien: string | null;
  tieuChi: { intent: string };
  traLoi: string;
  goiY: Suggestion[];
};

export function wantsAffordableGifts(question: string, answer: ChatAnswer) {
  const text = question.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
  return answer.tieuChi.intent === "UNAVAILABLE" && !answer.maPhien && !/\d/.test(text)
    && /\b(qua|hop)\b/.test(text) && /\b(re|gia tot|tiet kiem|binh dan|gia thap|vua tui tien)\b/.test(text);
}

export function affordableGifts(items: ProductSummaryResponse[]): Suggestion[] {
  return items.filter(item => item.tonKho > 0 && item.giaCoBan > 0)
    .sort((a,b) => a.giaCoBan - b.giaCoBan).slice(0,3)
    .map(({maHopQua, tenHopQua, duongDanSlug, anhDaiDienUrl, giaCoBan}) => ({
      maHopQua, tenHopQua, duongDanSlug, anhDaiDienUrl, soLuong: 1, tongDuKien: giaCoBan,
    }));
}

export function chatMessage(answer: ChatAnswer, visible: number) {
  switch (answer.tieuChi.intent) {
    case "OUT_OF_SCOPE":
      return "Mình chưa hiểu rõ ý bạn lắm. Bạn có thể hỏi về gợi ý hộp quà, chiết khấu, giao nhiều địa chỉ hoặc cách làm thiệp QR nhé!";
    case "UNAVAILABLE":
      return "Mình chưa tìm được đúng ý bạn. Bạn thử chọn người nhận và mức giá trong mục Chọn quà nhé.";
    case "DESIGN":
      if (answer.traLoi === "Chọn hộp cho phép cá nhân hóa để thiết kế.") {
        return "Bạn mở mục Thiết kế thiệp, chọn mẫu rồi chạm vào chữ để viết lời chúc nhé.";
      }
      return answer.traLoi;
    case "GIFT":
      if (visible) return answer.traLoi;
      if (answer.goiY.length) return "Những mẫu mình tìm được hiện chưa mở bán. Bạn xem thêm các mẫu khác nhé.";
  }
  switch (answer.traLoi) {
    case "Quét VietQR của đơn để thanh toán.":
      return "Bạn mở Đơn hàng, chọn Thanh toán ngay rồi quét mã VietQR bằng ứng dụng ngân hàng nhé.";
    case "Phí giao tùy khoảng cách và số hộp.":
      return "Phí giao tùy vào số hộp và quãng đường. Bạn nhập địa chỉ ở bước thanh toán để xem phí trước khi đặt nhé.";
    case "Kiểm tra giỏ, nhập nơi giao và xác nhận.":
      return "Bạn chọn quà, thêm vào giỏ rồi nhập địa chỉ giao hàng. Nhớ kiểm tra tổng tiền trước khi đặt nhé.";
    case "Chưa có hộp quà phù hợp.":
      return "Mình chưa tìm được mẫu vừa ngân sách. Bạn muốn đổi số hộp hay mức giá?";
    default:
      return answer.traLoi;
  }
}

export function socialReply(question: string) {
  const text = question
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[đĐ]/g, "d")
    .toLowerCase()
    .replace(/[\p{P}\p{Extended_Pictographic}\p{Emoji_Modifier}\uFE0F]/gu, " ")
    .trim()
    .replace(/\s+/g, " ");
  if (/^(?:(?:xin chao|chao|hello|hi|helo|alo|hey)(?: (?:shop|ban|ad|anh|chi|em|ca nha))?|shop oi)(?: (?:oi|a|nha|nhe))?$/.test(text)) {
    return "Chào bạn! Mình giúp bạn chọn quà nhé. Bạn định tặng ai dịp này?";
  }
  if (/^(?:(?:minh|toi|em) )?(?:cam on|camon|thanks?|thank you)(?: (?:ban|shop|ad))?(?: (?:a|nha|nhe|nhieu))?$/.test(text)) {
    return "Rất vui được giúp bạn! Chúc bạn chọn được món quà ưng ý.";
  }
  if (/^(?:tam biet|bye|hen gap lai)(?: (?:shop|ban))?$/.test(text)) {
    return "Hẹn gặp lại bạn ở Quà Tặng Việt nhé!";
  }
  if (/(?:khong mua|ko mua|k mua|thoi khong|thoi ko|khong can nua|chua can|de sau|thoi nhe|thoi nha)/.test(text)) {
    return "Không sao đâu bạn nhé! Khi nào cần chọn quà hay làm thiệp, bạn cứ nhắn mình bất cứ lúc nào.";
  }
  if (/^(?:chi di|chi voi|huong dan di|noi di|tiep di|co|co chu|duoc|ok|oke|okay|uk|u|vang|da)(?: (?:ban|shop|nhe|nha|di|a))?$/.test(text)) {
    return "Dạ vâng! Bạn muốn mình gợi ý hộp quà theo ngân sách, hướng dẫn đặt nhiều địa chỉ hay cách thiết kế thiệp QR ạ?";
  }
  return null;
}
