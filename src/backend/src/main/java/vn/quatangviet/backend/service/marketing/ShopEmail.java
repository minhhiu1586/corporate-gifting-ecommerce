package vn.quatangviet.backend.service.marketing;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import org.springframework.web.util.HtmlUtils;

public final class ShopEmail {
    private static final String SHOP = "https://quatangviet.tech";

    private ShopEmail() {}

    public static String event(String name, String occasion, LocalDate date, long days) {
        String when = days == 0 ? "Hôm nay" : days == 1 ? "Ngày mai" : "Còn " + days + " ngày";
        String day = date.format(DateTimeFormatter.ofPattern("dd/MM/yyyy"));
        String note = days == 0
                ? "Nếu bạn chưa kịp chuẩn bị quà, một lời chúc viết riêng cũng có thể làm người nhận vui cả ngày."
                : "Bạn đã nghĩ ra món quà nào chưa? Bạn có thể chọn một hộp quà rồi viết thêm vài dòng trên thiệp.";
        return frame(when + " · " + day, occasion, hello(name) + note,
                reminder("/products", "event_reminder", "Chọn hộp quà"),
                "<a style='color:#804038' href='" + SHOP + "/account/events'>Quản lý lịch nhắc</a>");
    }

    public static String cart(String name, int count) {
        return frame("Giỏ hàng", "Bạn đã chọn " + count + " hộp quà",
                hello(name) + "Bạn có thể xem lại từng món, thay đổi số lượng và chọn nơi giao trước khi đặt hàng.",
                reminder("/cart", "abandoned_cart", "Xem lại giỏ hàng"), "");
    }

    public static String premium(String name, String date) {
        return frame("Quà Tặng Việt Premium", "Gói Premium sắp hết hạn",
                hello(name) + "Bạn có thể dùng Premium đến <strong>" + escape(date)
                        + "</strong> (giờ Việt Nam). Gói không tự động gia hạn.",
                reminder("/account/premium", "premium_renewal", "Xem gói Premium"), "");
    }

    public static String invoice(String name, String code) {
        return frame("Đã nhận thanh toán", "Hóa đơn " + code,
                hello(name) + "Cảm ơn bạn đã đặt quà tại Quà Tặng Việt. Hóa đơn PDF của bạn được đính kèm trong thư này.",
                "", "");
    }

    public static String greeting(Iterable<String> links) {
        var buttons = new StringBuilder();
        for (String link : links) buttons.append(button(link, "Mở thiệp"));
        return frame("Thiệp điện tử", "Bạn có lời chúc mới",
                "Có người đã viết vài dòng dành riêng cho bạn. Mở thiệp để đọc nhé!",
                buttons.toString(), "");
    }

    private static String hello(String name) {
        return "Chào " + (name == null || name.isBlank() ? "bạn" : escape(name)) + ",<br>";
    }

    private static String escape(String value) {
        return HtmlUtils.htmlEscape(value, "UTF-8");
    }

    private static String reminder(String path, String campaign, String label) {
        return button(SHOP + path + "?utm_source=email&utm_medium=reminder&utm_campaign=" + campaign, label);
    }

    private static String button(String url, String label) {
        return "<table role='presentation' cellspacing='0' cellpadding='0' style='margin-top:20px'><tr>"
                + "<td bgcolor='#ae2228' style='border-radius:10px;padding:14px 24px'>"
                + "<a href='" + escape(url) + "' style='display:block;color:#ffffff;font:bold 16px Arial,sans-serif;text-decoration:none'>"
                + label + "</a></td></tr></table>";
    }

    private static String frame(String badge, String title, String body, String actions, String settings) {
        return """
                <!doctype html><html lang="vi"><head><meta charset="UTF-8">
                <meta name="viewport" content="width=device-width,initial-scale=1"></head>
                <body style="margin:0;background:#faf4ed">
                <table role="presentation" width="100%%" cellspacing="0" cellpadding="0" bgcolor="#faf4ed">
                <tr><td align="center" style="padding:24px 10px">
                <table role="presentation" width="100%%" cellspacing="0" cellpadding="0" bgcolor="#ffffff"
                    style="max-width:560px;border-radius:18px;font-family:Arial,sans-serif;color:#342324">
                <tr><td bgcolor="#971e28" style="padding:22px 26px;border-radius:18px 18px 0 0;color:white;font:bold 25px Arial,sans-serif">
                Quà Tặng Việt</td></tr>
                <tr><td style="padding:26px">
                <table role="presentation" width="100%%" cellspacing="0" cellpadding="0" bgcolor="#fff3e5" style="border-radius:12px">
                <tr><td style="padding:18px 8px 18px 16px;overflow-wrap:anywhere">
                <div style="color:#983028;font:bold 14px Arial,sans-serif">%s</div>
                <h1 style="margin:9px 0 0;font:bold 24px/1.3 Arial,sans-serif;color:#471923">%s</h1></td>
                <td width="30%%" align="right" style="padding:10px">
                <img src="https://quatangviet.tech/assets/shop/box-0-640.webp" width="126" alt="Hộp quà"
                    style="display:block;width:100%%;max-width:126px;height:auto;border-radius:10px"></td></tr></table>
                <p style="font:16px/1.65 Arial,sans-serif;margin:22px 0 0">%s</p>%s
                </td></tr><tr><td style="border-top:1px solid #f1e5dc;padding:18px 26px;font:14px/1.6 Arial,sans-serif">
                <a href="https://quatangviet.tech" style="color:#971e28;text-decoration:none;font-weight:bold">quatangviet.tech</a>
                &nbsp; %s</td></tr></table></td></tr></table></body></html>
                """.formatted(escape(badge), escape(title), body, actions, settings);
    }
}
