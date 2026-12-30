package vn.quatangviet.backend.service.chatbot;

import java.util.regex.Pattern;

import static vn.quatangviet.backend.service.chatbot.ChatIntent.*;

enum ShopFaq {
    CANCELLATION(ORDER_GUIDE, "huy don|don hang .*huy", "Bạn được hủy trước khi shop chuẩn bị quà."),
    VAT(ORDER_GUIDE, "xuat hoa don|hoa don vat|lay hoa don|ma so thue",
            "Chọn xuất hóa đơn khi đặt hàng."),
    INVOICE(ORDER_GUIDE, "hoa don", "Bạn có thể tải hóa đơn sau thanh toán."),
    MULTIPLE(SHIPPING, "giao hang nhieu|giao nhieu noi|nhieu diem giao",
            "Bạn có thể chia quà cho nhiều nơi."),
    FEES(SHIPPING, "phi (giao hang|ship|van chuyen)|van chuyen co tinh",
            "Phí giao tùy khoảng cách và số hộp."),
    PAYMENT_ERROR(PAYMENT, "thanh toan (bi )?loi|thanh toan nhieu lan",
            "Kiểm tra trạng thái đơn trước khi thử lại."),
    QR(PAYMENT, "thanh toan (bang qr|online|qua ngan hang)|cach thanh toan",
            "Quét VietQR của đơn để thanh toán."),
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
