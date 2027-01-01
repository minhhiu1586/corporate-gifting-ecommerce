import { ChevronDown, MailOpen, MapPin, ReceiptText, Boxes } from "lucide-react";

const topics = [
  [Boxes, "Đặt nhiều hộp có được giảm giá?", "Chọn hộp quà để xem các mức giá theo số lượng. Khi bạn đổi số hộp, giỏ hàng sẽ tính lại ưu đãi nếu có."],
  [MapPin, "Gửi một đơn đến nhiều nơi được không?", "Ở bước thanh toán, thêm từng địa chỉ và chia số hộp cho từng người nhận. Bạn có thể xem phí giao hàng trước khi đặt."],
  [MailOpen, "Làm sao để gửi kèm lời chúc?", "Chọn hộp quà hỗ trợ thêm thiệp, viết lời chúc rồi thêm vào giỏ. Mã QR lời chúc được kích hoạt sau khi thanh toán."],
  [ReceiptText, "Tôi cần xuất hóa đơn cho công ty", "Chọn xuất hóa đơn VAT khi đặt hàng rồi điền tên công ty và mã số thuế."],
] as const;

export function ShoppingHelp() {
  return <section className="shop-help" id="huong-dan">
    <h2 className="shop-heading">Hướng dẫn đặt quà</h2>
    <div>{topics.map(([Icon, title, text]) => <details key={title}>
      <summary><Icon size={21}/>{title}<ChevronDown size={18}/></summary>
      <p>{text}</p>
    </details>)}</div>
  </section>;
}
