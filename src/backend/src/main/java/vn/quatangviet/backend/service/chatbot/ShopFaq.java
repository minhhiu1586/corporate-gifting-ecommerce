package vn.quatangviet.backend.service.chatbot;

import java.util.regex.Pattern;

import static vn.quatangviet.backend.service.chatbot.ChatIntent.*;

enum ShopFaq {
    CANCELLATION(ORDER_GUIDE, "huy don|don hang .*huy", "Bạn được hủy trước khi shop chuẩn bị quà."),
    REFUND_RETURN(ORDER_GUIDE, "hoan hang|tra hang|doi tra|hoan tien|bao hanh|hang loi|be vo",
            "Bạn có thể hủy trước khi shop chuẩn bị quà. Nếu hàng lỗi khi nhận, liên hệ 1900 6868 để đổi trả hoặc hoàn tiền."),
    DISCOUNT(ORDER_GUIDE, "giam gia|khuyen mai|uu dai|voucher|ma giam|chiet khau|sale",
            "Shop giảm 5% từ 10 hộp, 10% từ 30 hộp và hỗ trợ áp mã giảm giá khi thanh toán."),
    VAT(ORDER_GUIDE, "xuat hoa don|hoa don vat|lay hoa don|ma so thue",
            "Chọn xuất hóa đơn khi đặt hàng."),
    INVOICE(ORDER_GUIDE, "hoa don", "Bạn có thể tải hóa đơn sau thanh toán."),
    CSV_BULK(SHIPPING, "csv|nhap file|tai file|nhieu dia chi",
            "Từ 2 hộp trở lên, bạn có thể tải mẫu CSV và nhập nhiều địa chỉ ngay ở trang thanh toán."),
    MULTIPLE(SHIPPING, "giao hang nhieu|giao nhieu noi|nhieu diem giao",
            "Bạn có thể chia quà cho nhiều nơi."),
    FEES(SHIPPING, "phi (giao hang|ship|van chuyen)|van chuyen co tinh",
            "Phí giao tùy khoảng cách và số hộp."),
    PAYMENT_ERROR(PAYMENT, "thanh toan (bi )?loi|thanh toan nhieu lan",
            "Kiểm tra trạng thái đơn trước khi thử lại."),
    QR(PAYMENT, "thanh toan (bang qr|online|qua ngan hang)|cach thanh toan",
            "Quét VietQR của đơn để thanh toán."),
    GREETING_CARD(DESIGN, "lam thiep|thiet ke thiep|thiep qr|chu ky|ca nhan hoa",
            "Bạn vào mục Thiết kế thiệp để chọn mẫu, thêm logo, chữ ký và lời chúc QR."),
    PREMIUM_PLAN(ORDER_GUIDE, "goi premium|nang cap premium|thanh vien premium",
            "Gói Premium giúp miễn phụ phí thiệp thiết kế, mở mẫu cao cấp và lưu thêm thiết kế yêu thích."),
    ACCOUNT(ORDER_GUIDE, "dat hang can tai khoan|dat hang can dang nhap",
            "Bạn cần đăng nhập để đặt hàng."),
    CHECKOUT(ORDER_GUIDE, "cach dat hang|quy trinh dat hang|lam sao (de )?dat hang|dat hang gom",
            "Kiểm tra giỏ, nhập nơi giao và xác nhận.");

    private final ChatIntent intent;
    private final Pattern pattern;
    private final String answer;

    ShopFaq(ChatIntent intent, String keywords, String answer) {
        this.intent = intent;
        this.pattern = Pattern.compile("\\b(?:" + keywords + ")\\b");
        this.answer = answer;
    }

    static ShopFaq find(String text) {
        for (ShopFaq faq : values()) {
            if (faq.pattern.matcher(text).find()) return faq;
        }
        return null;
    }

    ChatIntent intent() {
        return intent;
    }

    String answer() {
        return answer;
    }
}
